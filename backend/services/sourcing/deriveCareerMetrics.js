/**
 * Deterministic career metrics for the sourcing report.
 *
 * The AI parses a resume reliably into dated roles but is poor at arithmetic over them: on production
 * data ~half of resumes reported total experience that disagreed with their own role dates (typically
 * ignoring the current role, which has no end date, so 1 year was reported for a 5-year career), and
 * riskStatus simply tracked job-fit (67% "HIGH") instead of stability. These helpers compute both from
 * the structured fields the AI already extracted.
 */
const MS_PER_YEAR = 365.25 * 24 * 3600 * 1000;
const MS_PER_MONTH = MS_PER_YEAR / 12;

function toTime(value, fallback = null) {
  if (!value || typeof value !== 'string' || !/\d/.test(value)) return fallback;
  const t = Date.parse(value);
  return Number.isFinite(t) ? t : fallback;
}

/** Merge overlapping [start, end] intervals so concurrent roles are not double-counted. */
function mergeIntervals(intervals) {
  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [s, e] of sorted) {
    const last = merged[merged.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else merged.push([s, e]);
  }
  return merged;
}

/**
 * Total years of experience and employment-gap months from dated roles.
 * An empty end_date means the role is current. Roles without a parseable start date are ignored.
 * Returns null when no role has usable dates, so callers keep the AI's own figure.
 */
export function computeCareerFromExperiences(experiences = [], now = Date.now()) {
  const intervals = [];
  for (const exp of experiences || []) {
    const start = toTime(exp?.start_date);
    if (start === null) continue;
    const end = toTime(exp?.end_date, now);
    if (end > start && start <= now) intervals.push([start, Math.min(end, now)]);
  }
  if (intervals.length === 0) return null;

  const merged = mergeIntervals(intervals);
  const workMs = merged.reduce((sum, [s, e]) => sum + (e - s), 0);
  // Resumes list months, and the AI dates an end of "Dec 2021" as 2021-12-01, so back-to-back roles
  // appear one month apart. Forgive one month per transition before counting a gap.
  let gapMonths = 0;
  for (let i = 1; i < merged.length; i++) {
    gapMonths += Math.max(0, Math.round((merged[i][0] - merged[i - 1][1]) / MS_PER_MONTH) - 1);
  }

  return {
    totalYears: Math.round((workMs / MS_PER_YEAR) * 10) / 10,
    gapMonths,
  };
}

/**
 * Risk from objective stability signals (not from job fit). Returns the level and the reasons so the
 * report can show why a candidate is flagged.
 */
export function deriveRisk(resumeData = {}) {
  const cs = resumeData.career_summary || {};
  const stability = Number(resumeData.job_fit_scores?.work_stability);
  const gapMonths = Number(cs.total_employment_gap_months) || 0;
  const changes = Number(cs.number_of_job_changes_last_5_years) || 0;
  const hasExperience = (resumeData.experiences || []).length > 0;

  if (!hasExperience) return { level: 'UNKNOWN', reasons: [] };

  const high = [];
  const medium = [];
  if (gapMonths >= 12) high.push(`Employment gaps total ${gapMonths} months`);
  else if (gapMonths >= 6 || cs.has_unexplained_gaps) medium.push(`Employment gaps of ${gapMonths || 'several'} months`);
  if (changes >= 4) high.push(`${changes} job changes in the last 5 years`);
  else if (changes >= 3) medium.push(`${changes} job changes in the last 5 years`);
  if (Number.isFinite(stability)) {
    if (stability < 35) high.push(`Low work-stability score (${stability})`);
    else if (stability < 55) medium.push(`Moderate work-stability score (${stability})`);
  }

  if (high.length) return { level: 'HIGH', reasons: [...high, ...medium] };
  if (medium.length) return { level: 'MEDIUM', reasons: medium };
  return { level: 'LOW', reasons: [] };
}

/**
 * True when the resume itself states this many years ("8+ years of experience"). Checked on real resumes:
 * when a total is stated the model copies it exactly (6 of 6) while a calendar estimate drifts by ~0.7 years,
 * so a quoted figure must not be overwritten. The model is only wrong when it had to compute the total itself.
 */
export function resumeStatesYears(resumeText = '', years) {
  const n = Math.round(Number(years));
  if (!resumeText || !Number.isFinite(n) || n <= 0) return false;
  return new RegExp(`(?:^|[^\\d.])${n}(?:\\.\\d)?\\s*\\+?\\s*(?:years?|yrs?)\\b`, 'i').test(resumeText);
}

/**
 * Override the AI's arithmetic fields with the deterministic ones, keeping the AI value as a fallback
 * and whenever the resume states its own total.
 */
export function applyDerivedCareerMetrics(resumeData = {}, now = Date.now(), resumeText = '') {
  const next = { ...resumeData };
  const computed = computeCareerFromExperiences(resumeData.experiences, now);
  if (computed) {
    const aiYears = resumeData.career_summary?.total_work_experience_years;
    next.career_summary = {
      ...(resumeData.career_summary || {}),
      total_work_experience_years: resumeStatesYears(resumeText, aiYears) ? aiYears : computed.totalYears,
      total_employment_gap_months: computed.gapMonths,
    };
  }
  const risk = deriveRisk(next);
  next.riskStatus = risk.level;
  next.risk_reasons = risk.reasons;
  return next;
}
