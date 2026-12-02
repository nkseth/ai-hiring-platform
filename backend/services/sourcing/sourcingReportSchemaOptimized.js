import { z } from "zod";

// Model output is untrusted: an out-of-range score is clamped into 0-100 and a non-number falls back to 0,
// instead of failing the whole parse (which burns a retry or ends as AI_MODEL_ERROR).
const clampPercent = ({ input }) =>
  (typeof input === 'number' && Number.isFinite(input)) ? Math.min(100, Math.max(0, input)) : 0;

// Optimized schema to stay under 100 parameter limit for OpenAI API
// All fields have defaults to prevent validation errors
export const candidateSchema = z.object({
  // Personal Information (9 fields)
  personal_info: z.object({
    name: z.string().default("").catch("").describe("Full name. If not present, use empty string."),
    email: z.string().default("").catch("").describe("Email address. If not present, use empty string."),
    phone: z.string().default("").catch("").describe("Phone number. If not present, use empty string."),
    address: z.string().default("").catch("").describe("Complete address. If not present, use empty string."),
    country: z.string().default("").catch("").describe("Country. If not present, use empty string."),
    linkedin_url: z.string().default("").catch("").describe("LinkedIn URL. If not present, use empty string."),
    github_url: z.string().default("").catch("").describe("GitHub URL. If not present, use empty string."),
    portfolio_url: z.string().default("").catch("").describe("Portfolio URL. If not present, use empty string."),
    summary: z.string().default("").catch("").describe("Professional summary. If not present, use empty string.")
  }).default({
    name: "", email: "", phone: "", address: "", country: "",
    linkedin_url: "", github_url: "", portfolio_url: "", summary: ""
  }),

  // Work Experience (7 fields per experience + array)
  experiences: z.array(z.object({
    company: z.string().default("").catch("").describe("Company name. If not present, use empty string."),
    position: z.string().default("").catch("").describe("Job title. If not present, use empty string."),
    start_date: z.string().default("").catch("").describe("Start date YYYY-MM-DD. If not present, use empty string."),
    end_date: z.string().default("").catch("").describe("End date YYYY-MM-DD. If not present, use empty string."),
    summary: z.string().default("").catch("").describe("Role description. If not present, use empty string."),
    highlights: z.array(z.string()).default([]).catch([]).describe("Key achievements. If none, use empty array."),
    relevance_to_job: z.enum(["High", "Medium", "Low", "Unknown"]).default("Unknown").catch("Unknown").describe("Job relevance. If uncertain, use Unknown.")
  })).default([]),

  // Career Summary (6 fields)
  career_summary: z.object({
    total_work_experience_years: z.number().default(0).catch(0).describe("Total years of experience. If cannot calculate, use 0."),
    total_employment_gap_months: z.number().default(0).catch(0).describe("Total gap months. If none, use 0."),
    has_unexplained_gaps: z.boolean().default(false).catch(false).describe("Has employment gaps. If uncertain, use false."),
    number_of_job_changes_last_5_years: z.number().default(0).catch(0).describe("Job changes in 5 years. If uncertain, use 0."),
    industry_changes_count: z.number().default(0).catch(0).describe("Industry changes. If uncertain, use 0."),
    industries_worked_in: z.array(z.string()).default([]).catch([]).describe("Industries list. If none, use empty array.")
  }).default({
    total_work_experience_years: 0, total_employment_gap_months: 0,
    has_unexplained_gaps: false, number_of_job_changes_last_5_years: 0,
    industry_changes_count: 0, industries_worked_in: []
  }),

  // Education (6 fields per education + array)
  education: z.array(z.object({
    institution: z.string().default("").catch("").describe("School name. If not present, use empty string."),
    area: z.string().default("").catch("").describe("Field of study. If not present, use empty string."),
    study_type: z.string().default("").catch("").describe("Degree type. If not present, use empty string."),
    start_date: z.string().default("").catch("").describe("Start date. If not present, use empty string."),
    end_date: z.string().default("").catch("").describe("End date. If not present, use empty string."),
    relevance_to_role: z.enum(["Direct Match", "Adjacent Relevance", "Non-Traditional"]).default("Non-Traditional").catch("Non-Traditional").describe("Education relevance.")
  })).default([]),

  // Skills (5 fields per skill + array)
  skills: z.array(z.object({
    name: z.string().default("").catch("").describe("Skill name. If not present, use empty string."),
    proficiency_level: z.enum(["Beginner", "Intermediate", "Advanced", "Expert"]).default("Intermediate").catch("Intermediate").describe("Skill level."),
    years_of_experience: z.number().default(0).catch(0).describe("Years experience. If uncertain, use 0."),
    is_direct_match: z.boolean().default(false).catch(false).describe("Matches job requirements. If uncertain, use false."),
    is_transferable: z.boolean().default(false).catch(false).describe("Transferable skill. If uncertain, use false.")
  })).default([]),

  // Certifications (4 fields per cert + array)
  certificates: z.array(z.object({
    name: z.string().default("").catch("").describe("Certification name. If not present, use empty string."),
    authority: z.string().default("").catch("").describe("Issuing authority. If not present, use empty string."),
    start_date: z.string().default("").catch("").describe("Issue date. If not present, use empty string."),
    relevance_to_job: z.enum(["High", "Medium", "Low"]).default("Low").catch("Low").describe("Certification relevance.")
  })).default([]),

  // Achievements (3 fields per achievement + array)
  achievements: z.array(z.object({
    title: z.string().default("").catch("").describe("Achievement title. If not present, use empty string."),
    description: z.string().default("").catch("").describe("Achievement description. If not present, use empty string."),
    is_quantifiable: z.boolean().default(false).catch(false).describe("Has quantifiable results. If uncertain, use false.")
  })).default([]),

  // Projects (4 fields per project + array)
  projects: z.array(z.object({
    title: z.string().default("").catch("").describe("Project title. If not present, use empty string."),
    description: z.string().default("").catch("").describe("Project description. If not present, use empty string."),
    relevance_to_job: z.enum(["High", "Medium", "Low"]).default("Low").catch("Low").describe("Project relevance."),
    is_personal_project: z.boolean().default(false).catch(false).describe("Personal project. If uncertain, use false.")
  })).default([]),

  // Languages (2 fields per language + array)
  languages: z.array(z.object({
    name: z.string().default("").catch("").describe("Language name. If not present, use empty string."),
    level: z.string().default("").catch("").describe("Proficiency level. If not present, use empty string.")
  })).default([]),

  // Interests (2 fields per interest + array)
  interests: z.array(z.object({
    name: z.string().default("").catch("").describe("Interest name. If not present, use empty string."),
    cultural_alignment: z.enum(["Strong", "Moderate", "None"]).default("None").catch("None").describe("Cultural fit.")
  })).default([]),

  // Resume Quality Assessment (5 fields)
  resume_quality: z.object({
    layout_quality: z.enum(["Excellent", "Good", "Average", "Poor"]).default("Average").catch("Average").describe("Resume layout quality."),
    grammar_errors: z.enum(["None", "Minor", "Moderate", "Numerous"]).default("None").catch("None").describe("Grammar/spelling errors."),
    is_tailored_to_job: z.boolean().default(false).catch(false).describe("Tailored to job. If uncertain, use false."),
    quantified_impact_present: z.boolean().default(false).catch(false).describe("Has quantified results. If uncertain, use false."),
    length_appropriateness: z.enum(["Appropriate", "Too Long", "Too Brief"]).default("Appropriate").catch("Appropriate").describe("Resume length.")
  }).default({
    layout_quality: "Average", grammar_errors: "None", is_tailored_to_job: false,
    quantified_impact_present: false, length_appropriateness: "Appropriate"
  }),

  // Job Fit Scores (10 fields)
  job_fit_scores: z.object({
    skills_relevance: z.number().min(0).max(100).default(0).catch(clampPercent).describe("How well the candidate's skills match THIS job's required skills (0-100). Unrelated expertise must score near 0, not high."),
    experience_relevance: z.number().min(0).max(100).default(0).catch(clampPercent).describe("How well work history matches THIS job title and responsibilities (0-100). A different profession must score near 0."),
    education_relevance: z.number().min(0).max(100).default(0).catch(clampPercent).describe("How well education matches THIS job (0-100)."),
    achievements_impact: z.number().min(0).max(100).default(0).catch(clampPercent).describe("Impact of achievements that are relevant to THIS job (0-100). Unrelated achievements must score low."),
    career_progression: z.number().min(0).max(100).default(0).catch(clampPercent).describe("Progression toward THIS kind of role (0-100), not general seniority in another field."),
    work_stability: z.number().min(0).max(100).default(0).catch(clampPercent).describe("Employment stability (0-100). Independent of role match."),
    cultural_fit: z.number().min(0).max(100).default(0).catch(clampPercent).describe("Fit with THIS job's domain and work style (0-100). Do not score high for a different profession."),
    overall_score: z.number().min(0).max(100).default(0).catch(clampPercent).describe("Arithmetic mean of the seven component scores. Do not apply a 35 mismatch cap."),
    strengths: z.string().default("").catch("").describe("Key strengths summary."),
    weaknesses: z.string().default("").catch("").describe("Areas for improvement.")
  }).default({
    skills_relevance: 0, experience_relevance: 0, education_relevance: 0,
    achievements_impact: 0, career_progression: 0, work_stability: 0,
    cultural_fit: 0, overall_score: 0, strengths: "", weaknesses: ""
  }),

  // Critical Instructions Evaluation (always included - evaluated when criticalInstructions are provided)
  critical_instructions_evaluation: z.object({
    has_critical_instructions: z.boolean().default(false).catch(false).describe("Whether critical hiring instructions were provided for evaluation."),
    overall_compliance_score: z.number().min(0).max(100).default(0).catch(clampPercent).describe("Overall score for meeting critical requirements (0-100). Use 0 if no instructions provided."),
    requirements_evaluated: z.array(z.object({
      requirement: z.string().default("").catch("").describe("The specific requirement from critical instructions."),
      is_met: z.boolean().default(false).catch(false).describe("Whether this requirement is met by the candidate."),
      is_mandatory: z.boolean().default(false).catch(false).describe("Whether this is a mandatory/disqualifying requirement."),
      evidence: z.string().default("").catch("").describe("Evidence from resume supporting the evaluation."),
      score: z.number().min(0).max(100).default(0).catch(clampPercent).describe("Score for this specific requirement (0-100).")
    })).default([]).describe("Individual evaluation of each identified critical requirement. Empty array if no instructions provided."),
    mandatory_requirements_met: z.boolean().default(true).catch(true).describe("Whether ALL mandatory requirements are met. Use true if no mandatory requirements exist."),
    disqualifying_factors: z.array(z.string()).default([]).catch([]).describe("List of disqualifying factors if any critical mandatory requirements are not met. Empty array if none."),
    compliance_notes: z.string().default("").catch("").describe("Additional notes on critical instructions compliance evaluation. Empty string if no instructions provided.")
  }).default({
    has_critical_instructions: false, overall_compliance_score: 0,
    requirements_evaluated: [], mandatory_requirements_met: true,
    disqualifying_factors: [], compliance_notes: ""
  }).describe("Evaluation of candidate against critical hiring instructions. If no critical instructions are provided, set has_critical_instructions to false and other fields to empty/zero values."),

  // Final Assessment (2 fields)
  jobFitScore: z.number().min(0).max(100).default(0).catch(clampPercent).describe("Must equal the average of job_fit_scores component fields (skills, experience, education, achievements, career progression, work stability, cultural fit). Zero is valid for a complete mismatch."),
  jobFitReason: z.string().default("").catch("").describe("Reasoning behind why the candidate is a good fit or not for the job, providing context for the JobFit score"),
  riskStatus: z.enum(["UNKNOWN", "LOW", "MEDIUM", "HIGH"]).default("UNKNOWN").catch("UNKNOWN")
    .describe("Risk assessment status indicating potential concerns or red flags in the candidate's profile"),
  isValidResumeDocument: z.boolean().default(true).catch(true).describe("Indicates if the resume document data provided is a resume document not another kind of document like an invoice or another document"),
  // Personality Assessment (13 fields total)
  personality_traits: z.object({
    // Holland Code traits (6 fields)
    realistic: z.boolean().default(false).catch(false).describe("Prefers practical, hands-on work. If uncertain, use false."),
    investigative: z.boolean().default(false).catch(false).describe("Enjoys research and problem-solving. If uncertain, use false."),
    artistic: z.boolean().default(false).catch(false).describe("Values creativity and self-expression. If uncertain, use false."),
    social: z.boolean().default(false).catch(false).describe("Enjoys helping others and teamwork. If uncertain, use false."),
    enterprising: z.boolean().default(false).catch(false).describe("Likes leadership and business activities. If uncertain, use false."),
    conventional: z.boolean().default(false).catch(false).describe("Prefers structured, organized work. If uncertain, use false."),

    // Core intelligence indicators (4 fields)
    analytical_thinking: z.boolean().default(false).catch(false).describe("Strong logical and analytical skills. If uncertain, use false."),
    communication_skills: z.boolean().default(false).catch(false).describe("Strong verbal and written communication. If uncertain, use false."),
    leadership_potential: z.boolean().default(false).catch(false).describe("Shows leadership qualities and potential. If uncertain, use false."),
    technical_aptitude: z.boolean().default(false).catch(false).describe("Strong technical and problem-solving abilities. If uncertain, use false."),

    // Personality summary (3 fields)
    personality_type: z.string().default("").catch("").describe("MBTI or similar type, e.g. INTJ, ENFP. If uncertain, use empty string."),
    work_style: z.string().default("").catch("").describe("Preferred work style, e.g. collaborative, independent. If uncertain, use empty string."),
    cultural_fit_notes: z.string().default("").catch("").describe("Notes on cultural alignment and soft skills. If uncertain, use empty string.")
  }).default({
    realistic: false, investigative: false, artistic: false, social: false,
    enterprising: false, conventional: false, analytical_thinking: false,
    communication_skills: false, leadership_potential: false, technical_aptitude: false,
    personality_type: "", work_style: "", cultural_fit_notes: ""
  }).describe("Personality assessment based on resume content and inferred traits.")
}).passthrough(); // Allow additional properties

export default candidateSchema;
