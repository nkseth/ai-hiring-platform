import { z } from 'zod';

/**
 * Interview Transcript Analysis Schema (Unrestricted)
 * Comprehensive analysis of interview conversations including bias detection,
 * sentiment analysis, communication patterns, and contextual understanding
 * All fields have defaults to prevent validation errors
 */

export const AIEnhancedInterviewReport = z.object({
  Biases: z.array(z.enum([
    "Gender Bias",
    "Confirmation Bias",
    "Halo Effect",
    "Similarity Bias",
    "Affinity Bias",
    "Conformity Bias",
    "Stereotyping",
    "Beauty Bias",
    "Contrast Effect",
    "Recency Bias",
    "Affinity Group Bias",
    "Name Bias",
    "Overconfidence Bias",
    "Status Quo Bias",
    "Availability Bias",
    "Anchoring Bias",
    "Projection Bias",
    "Similar-to-Me Bias",
    "Attribution Bias"
  ])).default([]).describe("List of identified biases"),

  "Key Points and Arguments": z.object({
    "Frequency of Specific Words or Phrases": z.string().default("").describe("Frequency analysis of specific words or phrases with counts"),
    "Argument Structures": z.string().default("").describe("Identifying argument structures used in the interview"),
    "Persuasion Techniques": z.string().default("").describe("Analyzing persuasion techniques employed during the conversation")
  }).default({
    "Frequency of Specific Words or Phrases": "",
    "Argument Structures": "",
    "Persuasion Techniques": ""
  }).describe("Identifying key points and arguments made during the interview"),

  "Sentiment Analysis": z.object({
    "Overall Tone": z.string().default("").describe("Overall tone of the conversation"),
    "Emotional States": z.string().default("").describe("Emotional states of speakers"),
    "Changes in Sentiment": z.string().default("").describe("Changes in sentiment throughout the transcript"),
    "Speaking Patterns and Styles": z.string().default("").describe("Analyzing speaking patterns and styles"),
    "Communication Style": z.string().default("").describe("Communication style"),
    "Confidence Level": z.string().default("").describe("Confidence level"),
    "Adaptability": z.string().default("").describe("Adaptability"),
    "Soft Skills": z.string().default("").describe("Identifying soft skills such as teamwork, leadership, problem-solving, and adaptability")
  }).default({
    "Overall Tone": "",
    "Emotional States": "",
    "Changes in Sentiment": "",
    "Speaking Patterns and Styles": "",
    "Communication Style": "",
    "Confidence Level": "",
    "Adaptability": "",
    "Soft Skills": ""
  }).describe("Analyzing the overall tone of the conversation and emotional states of the speakers"),

  "Language Use": z.object({
    "Vocabulary Complexity": z.string().default("").describe("Vocabulary complexity"),
    "Grammar and Syntax Patterns": z.string().default("").describe("Grammar and syntax patterns"),
    "Idioms, Metaphors, or Technical Jargon": z.string().default("").describe("Use of idioms, metaphors, or technical jargon")
  }).default({
    "Vocabulary Complexity": "",
    "Grammar and Syntax Patterns": "",
    "Idioms, Metaphors, or Technical Jargon": ""
  }).describe("Analyzing vocabulary complexity, grammar and syntax patterns, and use of idioms, metaphors, or technical jargon"),

  "Conversation Flow": z.object({
    "Turn-Taking Patterns": z.string().default("").describe("Turn-taking patterns"),
    "Interruptions and Overlaps": z.string().default("").describe("Interruptions and overlaps"),
    "Pauses and Hesitations": z.string().default("").describe("Pauses and hesitations")
  }).default({
    "Turn-Taking Patterns": "",
    "Interruptions and Overlaps": "",
    "Pauses and Hesitations": ""
  }).describe("Analyzing the logical flow and coherence in the dialogue"),

  "Question-Answer Dynamics": z.object({
    "Types of Questions": z.string().default("").describe("Types of questions asked"),
    "Quality of Answers": z.string().default("").describe("Quality and completeness of answers"),
    "Follow-Up Patterns": z.string().default("").describe("Follow-up patterns")
  }).default({
    "Types of Questions": "",
    "Quality of Answers": "",
    "Follow-Up Patterns": ""
  }).describe("Analyzing the types of questions asked, quality and completeness of answers, and follow-up patterns"),

  "Time Analysis": z.object({
    "Duration": z.string().default("").describe("Duration of the conversation"),
    "Time Spent on Topics": z.string().default("").describe("Time spent on different topics")
  }).default({
    "Duration": "",
    "Time Spent on Topics": ""
  }).describe("Analyzing the duration of the conversation and time spent on different topics"),

  "Contextual Understanding": z.object({
    "Sarcasm or Humor": z.string().default("").describe("Detecting sarcasm or humor"),
    "Implied Meanings": z.string().default("").describe("Understanding implied meanings or subtext")
  }).default({
    "Sarcasm or Humor": "",
    "Implied Meanings": ""
  }).describe("Detecting sarcasm or humor and understanding implied meanings or subtext"),

  "Summarization": z.object({
    "Summary": z.string().default("").describe("Concise summary of the transcript")
  }).default({
    "Summary": ""
  }).describe("Generating concise summaries of the transcript"),

  "Fact-Checking": z.object({
    "Factual Claims": z.string().default("").describe("Identifying factual claims made in the conversation. Note: LLMs can't actually verify facts, but can flag statements that appear to be factual claims")
  }).default({
    "Factual Claims": ""
  }).describe("Identifying factual claims made in the conversation"),

  "Action Items or Decisions": z.object({
    "Conclusions": z.string().default("").describe("Identifying any conclusions mentioned"),
    "Next Steps": z.string().default("").describe("Identifying any next steps mentioned")
  }).default({
    "Conclusions": "",
    "Next Steps": ""
  }).describe("Identifying any conclusions or next steps mentioned"),

  // === DATA SUFFICIENCY ASSESSMENT (CRITICAL - ASSESS BEFORE SCORING) ===
  "Interview Data Sufficiency": z.enum(['sufficient', 'partial', 'insufficient']).default('insufficient').describe("CRITICAL: Assess if transcript provides enough information to make a fair evaluation. 'sufficient' = meaningful discussion covering multiple topics with detailed responses (5+ substantive exchanges), 'partial' = some discussion but limited depth (3-4 exchanges), 'insufficient' = very short conversation, minimal exchanges, or technical issues (< 3 exchanges)."),
  "Data Sufficiency Reason": z.string().default("").describe("Explain why the transcript data is sufficient/partial/insufficient. Mention: number of questions asked, depth of responses, topics covered, duration of meaningful discussion. Be specific about what's missing if insufficient."),
  "Substantive Discussion Occurred": z.boolean().default(false).describe("Did the interview include substantive discussion where the candidate provided detailed answers about their experience, skills, or problem-solving approaches? True only if real interview content exists beyond introductions."),
  "Minimum Questions Threshold Met": z.boolean().default(false).describe("Were at least 5 meaningful questions asked and answered with detail? Count only questions that elicited substantive responses, not simple yes/no or one-word answers."),

  // === SCORING & EVALUATION (ONLY IF DATA IS SUFFICIENT) ===
  "Overall Interview Score": z.number().min(0).max(100).default(0).describe("Overall interview performance score (0-100) based on all evaluation criteria. USE 0 if data is insufficient. Only score if 'Interview Data Sufficiency' is 'sufficient' or 'partial'."),
  "Communication Score": z.number().min(0).max(100).default(0).describe("Communication skills score (0-100) based on clarity, articulation, and listening skills. USE 0 if data is insufficient."),
  "Technical Competence Score": z.number().min(0).max(100).default(0).describe("Technical competence score (0-100) based on relevant technical discussions and problem-solving. USE 0 if data is insufficient."),
  "Cultural Fit Score": z.number().min(0).max(100).default(0).describe("Cultural fit score (0-100) based on alignment with company values and team dynamics. USE 0 if data is insufficient."),
  "Engagement Score": z.number().min(0).max(100).default(0).describe("Engagement and interest level score (0-100) based on candidate enthusiasm and participation. USE 0 if data is insufficient."),
  
  "Recommendation": z.enum(['proceed_to_next_stage', 'hold_for_review', 'reject', 'insufficient_data']).default('insufficient_data').describe("Primary recommendation. USE 'insufficient_data' if 'Interview Data Sufficiency' is 'insufficient'. Use 'hold_for_review' for 'partial' data. Use other values only for 'sufficient' data."),
  "Recommendation Reasoning": z.string().default("").describe("Detailed explanation for the recommendation. If insufficient data, clearly state: 'The interview transcript contains insufficient information to make a fair assessment. Only X questions were asked with minimal responses.' Be specific about what's missing."),
  
  "Key Strengths": z.array(z.string()).default([]).describe("Top 3-5 strengths demonstrated during the interview. Use empty array if none identified."),
  "Areas of Concern": z.array(z.string()).default([]).describe("Areas of concern or improvement needed. Use empty array if none identified."),
  "Red Flags": z.array(z.string()).default([]).describe("Any serious concerns or disqualifying factors observed. Use empty array if none."),
  
  "AI Confidence Score": z.number().min(0).max(100).default(0).describe("AI confidence in the analysis quality (0-100) based on transcript completeness and clarity.")
}).passthrough(); // Allow additional properties

export default AIEnhancedInterviewReport;
