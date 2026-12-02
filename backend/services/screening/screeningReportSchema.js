import { z } from 'zod';

// Model output is untrusted: an out-of-range score is clamped into 0-100 and anything
// non-numeric falls back, instead of failing the whole report (which would burn retries).
const clampPercent = (fallback) => ({ input }) =>
  (typeof input === 'number' && Number.isFinite(input)) ? Math.min(100, Math.max(0, input)) : fallback;

/**
 * AI-Enhanced Telephonic Interview Report Schema (Optimized - Unrestricted)
 * Comprehensive screening analysis optimized for OpenAI parameter limits while maintaining all key features
 * All fields are optional with sensible defaults; invalid values (unknown enum, wrong type)
 * fall back to the default via .catch() so one bad field cannot fail the whole report
 */

/**
 * Shared enum vocabularies.
 *
 * These are exported so `screeningPrompt.js` can interpolate the exact values the
 * schema accepts. Previously the prompt hand-wrote its own lists and drifted from
 * the schema — the prompt advertised `move_to_next_round` while the schema only
 * accepted `proceed_to_next_stage`. Because `structuredOutputs` is disabled there is
 * no constrained decoding, so the model followed the prompt and zod rejected the
 * entire object with "No object generated". Never hardcode these lists elsewhere.
 */
export const RECOMMENDATION_VALUES = ['proceed_to_next_stage', 'hold_for_review', 'reject', 'candidate_disinterested', 'candidate_withdrawn'];
export const CALL_TERMINATION_VALUES = ['completed_naturally', 'candidate_ended', 'technical_issue', 'no_response', 'rescheduled', 'disinterested', 'unknown'];
export const DATA_SUFFICIENCY_VALUES = ['sufficient', 'partial', 'insufficient'];
export const RESCHEDULE_REASON_VALUES = ['technical_interruption', 'candidate_requested', 'call_quality_issues', 'candidate_unavailable', 'no_reschedule_needed', 'candidate_not_interested'];
export const DISINTEREST_REASON_VALUES = ['already_joined_elsewhere', 'found_better_opportunity', 'not_interested_role', 'not_interested_company', 'salary_mismatch', 'location_issue', 'personal_reasons', 'career_change', 'none', 'other'];
export const CANDIDATE_STATUS_VALUES = ['actively_looking', 'passively_looking', 'already_employed_elsewhere', 'not_looking', 'unknown'];
export const CONFIDENCE_VALUES = ['low', 'medium', 'high'];
export const CONSISTENCY_VALUES = ['consistent', 'partially_consistent', 'inconsistent'];
export const TONE_VALUES = ['positive', 'neutral', 'negative'];
export const ROLE_LEVEL_VALUES = ['junior', 'mid_level', 'senior', 'executive'];
export const RISK_LEVEL_VALUES = ['low', 'medium', 'high'];
export const LEVEL_VALUES = ['poor', 'fair', 'good', 'excellent'];
export const YES_NO_MAYBE_VALUES = ['yes', 'no', 'maybe'];

// Helper schemas for reusable components with defaults
const ScoreSchema = z.number().min(0).max(100).default(0).catch(clampPercent(0));
const LevelSchema = z.enum(LEVEL_VALUES).default('fair').catch('fair');
const YesNoMaybeSchema = z.enum(YES_NO_MAYBE_VALUES).default('maybe').catch('maybe');

export const AIEnhancedScreeningReportOptimized = z.object({
  // Basic metadata
  interviewDate: z.string().default("").catch("").describe("Interview date. If not present, use empty string."),
  callDuration: z.number().default(0).catch(0).describe("Call duration in minutes. If not present, use 0."),
  nextAvailableDate: z.string().default("").catch("").describe("ISO date string for next available date for follow-up. If not present, use empty string. Use ISO format when schedule is requested."),
  scheduleRequested: z.boolean().default(false).catch(false).describe("Was a follow-up interview requested?"),
  completionConfirmed: z.boolean().default(false).catch(false).describe("Did candidate explicitly confirm submission for analysis or natural completion?"),
  callTerminationReason: z.enum(CALL_TERMINATION_VALUES).default('unknown').catch('unknown').describe("How did the call end? Assess based on conversation flow."),
  interviewerName: z.string().default("").catch("").describe("Name of the interviewer. If not present, use empty string."),
  
  // === DATA SUFFICIENCY ASSESSMENT (CRITICAL) ===
  assessmentDataSufficiency: z.enum(DATA_SUFFICIENCY_VALUES).default('insufficient').catch('insufficient').describe("CRITICAL - determines if stage completes. 'sufficient' = candidate ACTUALLY discussed experience/skills/qualifications in detail (not just expressed interest); 'partial' = some info gathered but key areas missing; 'insufficient' = call interrupted before substantive discussion OR only intro/greetings OR candidate only expressed interest without discussing background."),
  dataSufficiencyReason: z.string().default("").catch("").describe("Explain specifically what info was/wasn't gathered. E.g., 'Only discussed interest, no experience mentioned', 'Candidate described 5 years of marketing experience', 'Call cut after intro'."),
  substantiveExchangeOccurred: z.boolean().default(false).catch(false).describe("Did candidate ACTUALLY discuss their experience, skills, or qualifications? FALSE if only expressed interest or confirmed availability. TRUE only if candidate described their work history, skills, projects, or answered screening questions about their background."),
  
  // === RESCHEDULE RECOMMENDATION (AI DECIDES) ===
  shouldReschedule: z.boolean().default(false).catch(false).describe("Should this call be rescheduled? TRUE only if: (1) candidate showed interest in the position AND (2) call was cut/interrupted for technical reasons OR candidate explicitly requested reschedule. FALSE if: candidate showed no interest, candidate rejected the opportunity, or there's no reason to believe a follow-up call would be productive."),
  rescheduleReason: z.enum(RESCHEDULE_REASON_VALUES).default('no_reschedule_needed').catch('no_reschedule_needed').describe("Why should/shouldn't we reschedule? 'technical_interruption' = call was cut due to technical issues; 'candidate_requested' = candidate asked to reschedule; 'call_quality_issues' = audio/connection problems; 'candidate_unavailable' = candidate couldn't talk at that time; 'no_reschedule_needed' = assessment complete or no point rescheduling; 'candidate_not_interested' = candidate showed no interest."),
  candidateShowedInterest: z.boolean().default(false).catch(false).describe("Did the candidate express or imply interest in the job opportunity during the call? Look for positive signals like asking questions about the role, expressing enthusiasm, confirming availability, etc."),
  
  // === DISINTEREST DETECTION ===
  disinterestDetected: z.boolean().default(false).catch(false).describe("Has the candidate expressed disinterest in the role or company?"),
  disinterestReason: z.enum(DISINTEREST_REASON_VALUES).default('none').catch('none').describe("Primary reason for disinterest if detected."),
  disinterestIndicators: z.array(z.string()).default([]).catch([]).describe("Specific phrases or indicators showing disinterest. Examples: 'I already joined another company', 'I'm no longer looking', 'This role doesn't suit me'. If none, use empty array."),
  disinterestConfidenceLevel: z.enum(CONFIDENCE_VALUES).default('low').catch('low').describe("Confidence level of disinterest detection based on explicit vs implicit signals."),
  candidateCurrentStatus: z.enum(CANDIDATE_STATUS_VALUES).default('unknown').catch('unknown').describe("Current job search status of candidate based on conversation."),
  withdrawalExplicit: z.boolean().default(false).catch(false).describe("Did candidate explicitly withdraw from the process or ask to be removed?"),
  jobFitScore: ScoreSchema.describe("Overall job fit score (0-100)."),
  jobFitReason: z.string().default("").catch("").describe("Reasoning for job fit assessment.the metrics according to the info provided how much candidate suitable for the job If not present, use empty string."),
  // === 1. COMMUNICATION & LANGUAGE PROFICIENCY ===
  verbalFluencyScore: ScoreSchema.describe("Verbal fluency score (0-100): clarity, pace and flow in the candidate's dominant spoken language. Mixing languages mid-sentence is a normal fluent register and must not reduce this score."),
  grammarVocabularyRating: LevelSchema.describe("Grammar and vocabulary level, assessed in the candidate's dominant spoken language — not in English unless English is what they spoke."),
  fillerWordPercentage: z.number().min(0).max(100).default(0).catch(clampPercent(0)).describe("Percentage of filler words, judged in the language the candidate actually spoke (every language has its own fillers). Use 0 if not calculable. Do NOT look only for English fillers."),
  pronunciationRating: LevelSchema.describe("Clarity of articulation in the language the candidate actually spoke. Judge intelligibility only. Accent is NOT a defect and must never lower this rating."),
  listeningResponsiveness: YesNoMaybeSchema.describe("Does candidate demonstrate good listening and responsiveness?"),
  overallTone: z.enum(TONE_VALUES).default('neutral').catch('neutral').describe("AI-detected overall tone of candidate."),
  communicationNotes: z.string().default("").catch("").describe("Additional communication observations. If not present, use empty string."),

  // === 2. ROLE & INTENT UNDERSTANDING ===
  jobRoleUnderstanding: LevelSchema.describe("AI analysis of candidate's job role understanding."),
  experienceStorytellingClarity: LevelSchema.describe("AI judgment on how clearly candidate explains experience."),
  motivationLevel: LevelSchema.describe("AI assessment of motivation and career intent."),
  mentionedTechnologies: z.array(z.string()).default([]).catch([]).describe("Auto-extracted tools/technologies mentioned. If none, use empty array."),
  salaryExpectationMentioned: z.boolean().default(false).catch(false).describe("Was salary expectation discussed?"),
  salaryRange: z.string().default("").catch("").describe("Mentioned salary range if discussed. If not present, use empty string."),
  jobSwitchReason: z.string().default("").catch("").describe("Main reason for job switch. If not present, use empty string."),
  roleUnderstandingNotes: z.string().default("").catch("").describe("Additional role understanding notes. If not present, use empty string."),

  // === 3. EXPERIENCE VALIDATION & CONSISTENCY ===
  resumeCallConsistency: z.enum(CONSISTENCY_VALUES).default('partially_consistent').catch('partially_consistent').describe("AI score comparing resume to call."),
  employmentGapsDiscussed: z.boolean().default(false).catch(false).describe("Were employment gaps discussed?"),
  leadershipExamples: z.array(z.string()).default([]).catch([]).describe("Evidence of leadership experience. If none, use empty array."),
  projectComplexity: LevelSchema.describe("Complexity of projects discussed."),
  inflatedClaimsDetected: YesNoMaybeSchema.describe("Interviewer judgment on claim inflation."),
  experienceRelevanceScore: ScoreSchema.describe("AI score for experience relevance to role (0-100)."),
  consistencyNotes: z.string().default("").catch("").describe("Notes on experience validation. If not present, use empty string."),

  // === 4. FINAL EVALUATION & RECOMMENDATION ===
  aiConfidenceScore: ScoreSchema.describe("AI confidence score (0-100) for overall fit."),
  aiSummaryBullets: z.array(z.string()).default(["No data available", "Assessment incomplete", "Unable to evaluate"]).catch(["No data available", "Assessment incomplete", "Unable to evaluate"]).describe("Auto-generated 3-5 bullet point summary. Must have at least 3 points."),
  recommendation: z.enum(RECOMMENDATION_VALUES).default('hold_for_review').catch('hold_for_review').describe("Primary recommendation based on performance and interest level."),
  cultureFit: YesNoMaybeSchema.describe("Cultural fit assessment."),
  topStrengths: z.array(z.string()).default([]).catch([]).describe("Top 3-5 candidate strengths. If none, use empty array."),
  areasOfConcern: z.array(z.string()).default([]).catch([]).describe("Areas of concern identified. If none, use empty array."),
  recommendationReasoning: z.string().default("").catch("").describe("Reasoning behind recommendation. If not present, use empty string."),

  // === SCORING & WEIGHTAGE ===
  communicationScore: ScoreSchema.describe("Communication proficiency score (0-100)."),
  roleUnderstandingScore: ScoreSchema.describe("Role understanding score (0-100)."),
  experienceScore: ScoreSchema.describe("Experience validation score (0-100)."),
  overallScore: ScoreSchema.describe("Overall weighted score (0-100)."),
  
  // === ROLE-SPECIFIC ADJUSTMENTS ===
  roleLevel: z.enum(ROLE_LEVEL_VALUES).default('mid_level').catch('mid_level').describe("Role level for scoring adjustments."),
  passingThreshold: z.number().min(0).max(100).default(50).catch(clampPercent(50)).describe("Minimum score to pass for this role level."),
  roleSpecificFitScore: ScoreSchema.describe("Role-specific fit score adjusted for level."),

  // === TECHNICAL ASSESSMENT ===
  criticalSkillsMet: z.array(z.string()).default([]).catch([]).describe("Critical job requirements met. If none, use empty array."),
  criticalSkillsMissing: z.array(z.string()).default([]).catch([]).describe("Critical job requirements missing. If none, use empty array."),
  technicalProficiencyLevel: LevelSchema.describe("Overall technical proficiency assessment."),
  
  // === BEHAVIORAL INDICATORS ===
  enthusiasm: LevelSchema.describe("Level of enthusiasm displayed."),
  preparedness: LevelSchema.describe("How well prepared candidate was."),
  questionsAskedQuality: LevelSchema.describe("Quality of questions asked by candidate."),
  availability: z.string().default("").catch("").describe("Candidate availability. If not discussed, use empty string."),
  noticePeriod: z.string().default("").catch("").describe("Current notice period. If not discussed, use empty string."),

  // === FOLLOW-UP RECOMMENDATIONS ===
  nextSteps: z.string().default("").catch("").describe("Recommended next steps. If not present, use empty string."),
  focusAreasNextInterview: z.array(z.string()).default([]).catch([]).describe("Areas to focus on in next interview. If none, use empty array."),
  followUpQuestionsNeeded: z.array(z.string()).default([]).catch([]).describe("Specific follow-up questions needed. If none, use empty array."),
  
  // === RED FLAGS & RISKS ===
  redFlags: z.array(z.string()).default([]).catch([]).describe("Any red flags identified. If none, use empty array."),
  riskLevel: z.enum(RISK_LEVEL_VALUES).default('medium').catch('medium').describe("Overall risk level of hiring this candidate."),
  
  // === CRITICAL INSTRUCTIONS EVALUATION (Optional - only evaluated when criticalInstructions are provided) ===
  critical_instructions_evaluation: z.object({
    has_critical_instructions: z.boolean().default(false).catch(false).describe("Whether critical hiring instructions were provided for evaluation in the job."),
    discussed_in_call: z.boolean().default(false).catch(false).describe("Whether any critical requirements were discussed during the screening call."),
    compliance_score: z.number().min(0).max(100).default(0).catch(clampPercent(0)).describe("Overall compliance score based on call discussion. Use 0 if not discussed or no instructions."),
    requirements_discussed: z.array(z.object({
      requirement: z.string().default("").catch("").describe("The specific requirement from critical instructions."),
      was_discussed: z.boolean().default(false).catch(false).describe("Whether this requirement was discussed during the call."),
      candidate_response: z.string().default("").catch("").describe("Summary of candidate's response regarding this requirement."),
      meets_requirement: z.enum(['yes', 'no', 'unclear', 'not_discussed']).default('not_discussed').catch('not_discussed').describe("Whether candidate meets this requirement based on discussion."),
      is_disqualifying: z.boolean().default(false).catch(false).describe("Whether not meeting this requirement is disqualifying.")
    })).default([]).catch([]).describe("Individual requirements discussed during the call. Empty array if none discussed."),
    disqualifying_factors_found: z.array(z.string()).default([]).catch([]).describe("List of disqualifying factors identified during the call. Empty array if none."),
    notes: z.string().default("").catch("").describe("Additional notes on critical instructions compliance. Empty string if no instructions or not discussed.")
  }).optional().describe("Evaluation of candidate against critical hiring instructions during screening call. Only included when criticalInstructions are provided.")
  .default({
    has_critical_instructions: false,
    discussed_in_call: false,
    compliance_score: 0,
    requirements_discussed: [],
    disqualifying_factors_found: [],
    notes: ""
  }).catch({
    has_critical_instructions: false,
    discussed_in_call: false,
    compliance_score: 0,
    requirements_discussed: [],
    disqualifying_factors_found: [],
    notes: ""
  }),

  // === METADATA ===
  transcriptQuality: LevelSchema.describe("Quality assessment of transcript data."),
  analysisTimestamp: z.string().default(() => new Date().toISOString()).describe("Analysis timestamp. If not present, use current time."),
  interviewerFinalComments: z.string().default("").catch("").describe("Interviewer's final notes. If not present, use empty string.")
// eslint-disable-next-line deprecation/deprecation
}).passthrough(); // Allow additional properties that aren't in the schema

export default AIEnhancedScreeningReportOptimized;
