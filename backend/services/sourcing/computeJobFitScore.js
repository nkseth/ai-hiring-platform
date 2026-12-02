/** Job-fit components shown in sourcing. Overall = arithmetic mean of these. */
export const JOB_FIT_SCORE_KEYS = [
  'skills_relevance',
  'experience_relevance',
  'education_relevance',
  'achievements_impact',
  'career_progression',
  'work_stability',
  'cultural_fit',
];

function toScore(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(100, Math.max(0, n));
}

/**
 * Average of the job-fit component scores (0-100).
 * Ignores missing/non-numeric components so a partial payload still produces a score.
 */
export function averageJobFitComponents(jobFitScores = {}, { skip = [] } = {}) {
  const scores = JOB_FIT_SCORE_KEYS
    .filter((key) => !skip.includes(key))
    .map((key) => toScore(jobFitScores[key]))
    .filter((n) => n !== null);

  if (scores.length === 0) return 0;
  return Math.round(scores.reduce((sum, n) => sum + n, 0) / scores.length);
}

/**
 * Overwrite AI overall/jobFitScore with the mean of the component scores.
 */
export function applyComputedJobFitScore(resumeData = {}) {
  const jobFitScores = { ...(resumeData.job_fit_scores || {}) };
  // A resume with no achievements listed gets achievements_impact = 0 from the model. That is "nothing to
  // score", not "zero impact": left in the mean it cost 70% of candidates ~7 points (38 of 506 on production
  // data dropped below 60 because of it), so it is left out of the average in that case.
  const noAchievementsListed = Array.isArray(resumeData.achievements)
    && resumeData.achievements.length === 0
    && Number(jobFitScores.achievements_impact) === 0;
  // Likewise a fresher with no work history: work_stability and career_progression are "not applicable",
  // not 0 (they were 0 for every candidate with no experience, dragging students to ~35 regardless of fit).
  const noWorkHistory = Array.isArray(resumeData.experiences) && resumeData.experiences.length === 0;
  const skip = [
    ...(noAchievementsListed ? ['achievements_impact'] : []),
    ...(noWorkHistory ? ['work_stability', 'career_progression'] : []),
  ];
  const overall = averageJobFitComponents(jobFitScores, { skip });

  jobFitScores.overall_score = overall;

  return {
    ...resumeData,
    job_fit_scores: jobFitScores,
    jobFitScore: overall,
  };
}
