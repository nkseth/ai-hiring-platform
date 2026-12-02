/**
 * is_direct_match from the model is unreliable: on production data 129 of 480 analyses flag EVERY skill as a
 * direct match (React/Node flagged for a "Calling Sales Executive"), and ~half of flagged skills share nothing
 * with the job. A skill is a direct match here when it overlaps the job's title or required skills.
 */
const tokens = (text) => String(text || '').toLowerCase().split(/[^a-z0-9+#.]+/).filter((w) => w.length > 2);

function overlaps(skillName, jobTokens) {
  return tokens(skillName).some((w) => jobTokens.some((j) => j === w || (w.length >= 4 && j.length >= 4 && (j.includes(w) || w.includes(j)))));
}

export function markDirectSkillMatches(resumeData = {}, jobDetails = {}) {
  const required = Array.isArray(jobDetails?.skills) ? jobDetails.skills : (jobDetails?.skills?.skills || []);
  const jobTokens = tokens([jobDetails?.title, ...required].join(' '));
  if (!jobTokens.length || !Array.isArray(resumeData.skills)) return resumeData;
  return {
    ...resumeData,
    skills: resumeData.skills.map((skill) => ({ ...skill, is_direct_match: overlaps(skill?.name, jobTokens) })),
  };
}
