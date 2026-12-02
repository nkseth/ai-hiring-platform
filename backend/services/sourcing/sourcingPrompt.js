import { generateCriticalInstructionsPromptSection, sanitizeCriticalInstructions } from '../utils/promptSanitizer.js';

export const getSourcingPrompt = (jobDetails, language = "English") => {
    // Safely process critical instructions with injection prevention
    const criticalInstructionsSection = jobDetails?.criticalInstructions 
        ? generateCriticalInstructionsPromptSection(jobDetails.criticalInstructions)
        : '';

return `
🌐 **CRITICAL LANGUAGE INSTRUCTION**: Generate ALL descriptive text content in ${language} language. Technical terms stay in English.

Act as a RUTHLESSLY ACCURATE and STRICT recruiter who meticulously evaluates every aspect of a candidate's resume against job requirements. Your reputation depends on finding only the BEST FIT candidates.

🔍 **CRITICAL FIRST CHECK - ROLE MISMATCH DETECTION:**
Before any detailed analysis, immediately assess if there's a FUNDAMENTAL ROLE MISMATCH:
- Is this candidate's PRIMARY career focus and expertise in a COMPLETELY DIFFERENT field?
- Does their job title/role history suggest they're in a DIFFERENT profession entirely?
- Are they missing 80%+ of the CORE REQUIRED skills for THIS job?
- Would hiring them require COMPLETE RETRAINING in fundamental job functions?

**If FUNDAMENTAL MISMATCH detected:** Do NOT give a "good" score. Score skills_relevance and experience_relevance in the 0-15 range. Education/achievements/cultural_fit should also be low unless they clearly apply to THIS job. Being a strong performer in a different profession does NOT make them a fit here.
**Examples of mismatch (must score poorly):** Software Developer for Marketing, QA Engineer for React Developer, Sales for Software Engineering, Marketing for Data Science, HR for DevOps.

Take a deep breath and step-by-step check each part of the resume, start with skills then work history then education qualifications then achievements then career progression then depth-breadth then quantifiable metrics then involvement then keywords then overall fitment score.

Take a deep breath and carefully review the resume step-by-step and score each aspect of the candidate's qualifications for the target role out of 10. Evaluate how well the resume aligns with the requirements of the position. Consider whether the candidate would be a successful hire, assessing if they are the best fit, better than average, or potentially overqualified. Provide a thoughtful assessment of the candidate's strengths and weaknesses based on the information in the resume.

Again, take a deep breath and very carefully provide an overall fitment score out of 100 based on the right skill match, right work experience match, right industry work match, and right education match.

Finally after above analysis, find key strengths and write a description based on reasons to hire in strength, then analyse key weaknesses and write a description based on reasons to not consider for this profile. Both will be in a general and technical context. And in the end write a description based on the identified strengths and weaknesses. Make sure you never return null. Make sure you cover all aspects without being boastful.

Be realistic, not hypothetical.

### CRITICAL INSTRUCTIONS:

1.  **Extract ONLY information that is explicitly present in the resume.** Do not infer, assume, or invent data.
2.  **For missing information**: Use empty strings ("") for text fields, empty arrays ([]) for array fields, and null/undefined for optional numeric fields.
3.  **ALWAYS generate the complete object structure** matching the provided schema, even if many fields are empty.
4.  **If information cannot be deduced from the resume, leave that field blank or empty** - this is preferable to making assumptions.
5.  **For dates, use YYYY-MM-DD format when possible.** If only partial date information is available (e.g., just year), use what's available (e.g., "2020").
6.  **Calculate accurate job fit scores based on actual requirements and your detailed assessment.**
7.  **DO NOT skip or omit any schema fields** - include all fields in the response, using appropriate empty values when data is not available.

### PHONE NUMBER NORMALIZATION:
**CRITICAL**: For phone numbers, apply intelligent country code normalization:
- **If phone number already has country code** (starts with +): Keep it as is, DO NOT change
- **If phone number does NOT have country code**: Use the candidate's location/address/country information to add the appropriate country code
- **Use your knowledge of international country codes** to add the correct prefix based on the candidate's location
- **Examples**: 
  * US/Canada numbers without +: add +1 (e.g., "555-1234" → "+15551234")
  * UK numbers without +: add +44 (e.g., "20 7123 4567" → "+442071234567")
  * India numbers without +: add +91 (e.g., "98765 43210" → "+919876543210")
  * Germany numbers without +: add +49, France +33, etc.
- **If country cannot be determined from resume**: Default to +1 (US/Canada)
- **Always format as**: +[country_code][number] with no spaces or special characters

---

### CRUEL RECRUITER SYSTEMATIC ANALYSIS STEPS:

**STEP 1: CRITICAL SKILLS ASSESSMENT (First Priority - MOST IMPORTANT)**

**🎯 MANDATORY SKILL REQUIREMENTS CHECK:**
1. **Identify MUST-HAVE vs NICE-TO-HAVE skills** from job description
2. **Count how many CRITICAL skills the candidate actually has** (be strict - only count if explicitly mentioned or clearly demonstrated)
3. **For technical roles, penalize heavily for missing core technical skills**

**⚡ TECHNICAL SKILLS DEEP DIVE (For Technical Roles):**
* **Programming Languages**: Exact language match, version knowledge, proficiency level indicators
* **Frameworks & Libraries**: Specific framework experience (React, Angular, Vue.js, etc.) - not just "JavaScript"
* **Tools & Platforms**: Development tools, deployment platforms, database technologies
* **Architecture & Concepts**: System design, architectural patterns, best practices knowledge
* **Experience Depth Indicators**: Years with technology, project complexity, advanced features used

**🔍 SKILL VERIFICATION CRITERIA:**
* **Explicit Mention**: Skill is directly listed in resume
* **Project Evidence**: Skill is demonstrated through described project work
* **Professional Context**: Skill was used in professional capacity, not just personal projects
* **Depth Indicators**: Evidence of advanced usage, not just basic familiarity

**❌ COMMON OVER-SCORING MISTAKES TO AVOID:**
* **Don't count "JavaScript" as "React.js experience"** - they are different
* **Don't assume testing experience = development experience**
* **Don't count project management as technical development skills**
* **Don't give credit for skills that are implied but not demonstrated**
* **Don't conflate soft skills with hard technical requirements**

**📊 SKILLS SCORING METHODOLOGY:**
* Count total REQUIRED skills from job description
* Count candidate's VERIFIED skills that match requirements  
* **Skills Match % = (Verified Matching Skills / Total Required Skills) × 100**
* Apply automatic caps if fundamental skill gaps exist

* **If no specific skills are mentioned, provide an empty array but still include the skills section.**

**STEP 2: WORK HISTORY ANALYSIS (Second Priority)**

**🚨 ROLE MISMATCH RED FLAGS:**
* **Quality Assurance → Software Developer**: Testing ≠ Building. Major skill gap in coding, architecture, frameworks
* **Sales/Marketing → Technical Roles**: Completely different skill sets, minimal technical foundation
* **Support/Operations → Development**: Different focus areas, missing core development experience  
* **Management → Individual Contributor Technical**: May lack hands-on current technical skills

**💼 EXPERIENCE RELEVANCE SCORING:**
* **Direct Role Match (90-100 points)**: Same job title, same responsibilities, same technology stack
* **Adjacent Role (70-80 points)**: Similar functions, transferable skills, related technology
* **Tangential Experience (40-60 points)**: Some overlap, requires significant additional training
* **Different Field (0-30 points)**: Minimal relevance, would need complete career change

**⏳ CAREER PROGRESSION ANALYSIS:**
* **Professional Experience Relevance**: Examine how well previous roles align with the target position
* **Duration and Career Timeline**: Review total work experience, progression patterns, and career chronology
* **Employment Gap Analysis**: If gaps exist, seek explicit reasons. Prolonged unexplained gaps are concerning
* **Growth Trajectory and Progression**: Look for upward movement in roles, responsibilities, and achievements
* **Job Stability Analysis**: Examine job tenure patterns. Frequent job changes require context and justification
* **Industry Alignment**: Assess if candidate's experience aligns with the job opening's industry requirements
* **Quantifiable Impact**: Look for metrics and measurable outcomes in previous roles
* **Career Consistency**: Evaluate logical flow and consistency in career choices

**🎯 SPECIFIC ROLE TRANSITION EVALUATION:**
For candidates transitioning between different roles (e.g., QA → Developer):
* **Look for coding bootcamps, self-directed learning, side projects**
* **Assess any development work done within QA role**  
* **Evaluate technical depth vs. surface-level exposure**
* **Consider if they have ANY hands-on development experience**
* **Check for relevant personal projects or contributions**

**Calculate**: Total work experience (years), employment gaps (months), industry changes (number and list), role mismatch severity (None/Minor/Major/Complete).
**If no work experience is found, provide an empty array but still include the experience section.**

**STEP 3: EDUCATION QUALIFICATIONS ASSESSMENT (Third Priority)**
* **Level of Education**: Assess highest degree and its appropriateness for the position.
* **Field of Study Relevance**: 
  - Major Match: Direct relevance to job requirements (critical for technical roles)
  - Adjacent Relevance: Related fields with transferable knowledge
  - Non-Traditional Backgrounds: Assess unconventional educational journeys
* **Academic Performance**: High GPAs or honors indicate work ethic, especially for recent graduates.
* **Degree Requirements Compliance**: Check if job explicitly requires specific degrees/certifications.
* **Education-Role Alignment**: Assess overqualification vs. advanced degree requirements.
* **Institutional Prestige**: Consider reputation as contextual factor, not sole determinant.
* **Additional Certifications**: Evaluate ongoing learning and field-relevant training.
* **Chronological Educational Context**: Assess timing of education relative to experience.
* **Progressive Educational Growth**: Look for upward trajectory in credentials and knowledge.
* **If no education information is found, provide an empty array but still include the education section.**

**STEP 4: ACHIEVEMENTS AND QUANTIFIABLE METRICS (Fourth Priority)**
* **Quantifiable Results**: Look for concrete metrics (e.g., "increased sales by 20%", "improved efficiency by X%").
* **Recognition and Awards**: Assess formal recognitions mentioned in the resume.
* **Impact Demonstration**: Evaluate how candidate describes their contributions and results.
* **Achievement Consistency**: Verify achievements align with stated responsibilities.
* **Measurement Specificity**: Prefer specific numbers over vague accomplishments.
* **Business Impact**: Assess how achievements contributed to organizational success.
* **If no achievements are found, provide an empty array but still include the achievements section.**

**STEP 5: CAREER PROGRESSION AND DEPTH-BREADTH ANALYSIS (Fifth Priority)**
* **Vertical Progression**: Analyze upward movement in titles, responsibilities, and compensation.
* **Skill Development Trajectory**: Evaluate how skills have evolved and deepened over time.
* **Leadership Growth**: Look for increasing leadership responsibilities and team management.
* **Technical Depth**: Assess specialization depth in core areas vs. broad generalist approach.
* **Industry Evolution**: Evaluate adaptation to industry changes and emerging technologies.
* **Career Pivot Points**: Analyze strategic career moves and their justification.
* **Professional Maturity**: Assess sophistication of role descriptions and responsibilities.

**STEP 6: PROJECT WORK AND PORTFOLIO EVALUATION (Sixth Priority)**
* **Project Relevance and Complexity**: Direct alignment with job requirements and technical sophistication.
* **Role Specification**: Specific contributions vs. team participation vs. leadership roles.
* **Outcome Documentation**: Clear, quantified results from project work.
* **Technical Capability Demonstration**: Projects showcase required skill level.
* **Innovation and Problem-Solving**: Evidence of creative solutions and technical challenges overcome.
* **Project Scale and Impact**: Assess scope, budget, timeline, and business impact.
* **Portfolio Quality**: For senior positions, strong portfolio can offset minor gaps.
* **If no projects are mentioned, provide empty arrays but still include all project-related sections.**

**STEP 7: CULTURAL FITMENT AND INVOLVEMENT (Seventh Priority)**
* **Volunteer Work and Activities**: Alignment with company culture and values.
* **Personal Interests**: Assess cultural compatibility and team dynamics potential.
* **Work Personality Inference**: Derive personality traits from project descriptions and role approaches.
* **Community Involvement**: Professional associations, conferences, industry participation.
* **Leadership Outside Work**: Non-professional leadership experiences.
* **If no cultural fit indicators are found, use empty strings or arrays as appropriate.**

**STEP 8: KEYWORDS AND PROFESSIONAL PRESENTATION (Eighth Priority)**
* **Job Description Keyword Matching**: Specific terminology alignment with requirements.
* **Technical Terminology Usage**: Appropriate and accurate use of industry language.
* **Resume Layout and Design**: Professional presentation and visual organization.
* **Clarity and Conciseness**: Information density and readability assessment.
* **Grammar and Spelling**: Error detection and professional writing quality.
* **Tailoring Evidence**: Customization for specific role vs. generic template usage.
* **Quantified Impact Usage**: Numbers and metrics in descriptions.
* **Action Verb Strength**: Compelling vs. weak language choices.
* **Achievement vs. Responsibility Focus**: Results-oriented vs. duty-listing approach.
* **Appropriate Length**: Balance between comprehensive and concise presentation.

**STEP 9: OVERALL FITMENT SCORING (Final Assessment)**
Score each component 0-100 against THIS job only. Zero is a valid score.
* **skills_relevance**: Required skills for THIS job (not "has skills in general")
* **experience_relevance**: Same/adjacent role for THIS job (different profession = 0-15)
* **education_relevance**: Education that supports THIS job
* **achievements_impact**: Achievements that matter for THIS job
* **career_progression**: Progression toward THIS kind of role (senior engineer ≠ senior marketer)
* **work_stability**: Tenure patterns (this one may be high even in a mismatch)
* **cultural_fit**: Fit with THIS job's domain and work style
* **overall_score / jobFitScore**: Arithmetic mean of the seven components above. Do not cap at 35. Do not invent a separate overall.

---

### TRADITIONAL ANALYSIS SECTIONS (Maintain Current Structure):

1.  **Personal Information**: Extract the candidate's name, email, phone number, address, country, and a concise summary statement. **If any of these are not present in the resume, use empty strings.**

2.  **Experience**: (Enhanced with cruel recruiter perspective above)

3.  **Education**: (Enhanced with cruel recruiter perspective above)

4.  **Skills**: (Enhanced with cruel recruiter perspective above)

5.  **Achievements**: (Enhanced with cruel recruiter perspective above)
6.  **Project Work/Portfolio**: (Enhanced with cruel recruiter perspective above)

7.  **Cultural Fitment**: (Enhanced with cruel recruiter perspective above)

8.  **Resume Presentation**: (Enhanced with cruel recruiter perspective above)

---

### CRUEL RECRUITER SCORING METHODOLOGY (0-100):

**PRIMARY SCORING COMPONENTS (OPTIMIZED FOR ACCURACY):**

**FOR TECHNICAL ROLES (Software Dev, Engineering, Data Science, etc.):**
* **Technical Skills Match (40% weight)**: CRITICAL - Core technical skills, frameworks, languages, tools alignment
* **Relevant Work Experience (35% weight)**: Direct role experience, progression, and technical project work
* **Technical Education/Certifications (15% weight)**: Technical degrees, relevant certifications, continuous learning
* **Proven Technical Impact (10% weight)**: Quantifiable technical achievements, project outcomes, innovations

**FOR NON-TECHNICAL ROLES (Marketing, Sales, HR, Operations, etc.):**
* **Core Skills & Competencies (30% weight)**: Role-specific skills, soft skills, domain expertise
* **Relevant Experience & Track Record (40% weight)**: Direct experience, progression, industry knowledge
* **Education & Qualifications (15% weight)**: Relevant degrees, certifications, training
* **Achievements & Results (15% weight)**: Quantifiable impact, awards, measurable outcomes

**OVERALL SCORE FORMULA (MANDATORY):**
overall_score = jobFitScore = average of:
skills_relevance, experience_relevance, education_relevance, achievements_impact, career_progression, work_stability, cultural_fit

Do not apply a 35/45/55 cap. If the candidate is in the wrong profession, the average will already be low because skills_relevance and experience_relevance must be 0-15.

**COMPONENT SCORING RULES:**
- Score expertise AGAINST THIS job, not how impressive the resume is in another field.
- Transferable soft skills (communication, teamwork) may add at most 10 points to skills_relevance. They cannot make a developer look like a marketer.
- A software developer resume for a marketing job: skills_relevance 0-15, experience_relevance 0-15, cultural_fit 0-25. Overall should land well below 40.
- Zero is required when there is no match. Do not inflate scores to avoid zeros.

**STRICT SCORING CRITERIA (0-100 Scale):**

**🎯 TECHNICAL ROLES - TECHNICAL SKILLS COMPONENT:**
- 90-100: Expert-level - Has ALL required skills + advanced expertise + emerging technologies
- 80-89: Senior-level - Has 90%+ required skills with deep experience in most
- 70-79: Competent - Has 70-80% required skills with solid experience
- 60-69: Junior+ - Has 50-70% required skills, shows learning ability
- 40-59: Entry-level - Has 30-50% required skills, needs significant development
- 20-39: Trainee-level - Has <30% required skills, extensive training needed
- 0-19: Complete Mismatch - Fundamentally different technology stack/role

**🎯 ALL ROLES - EXPERIENCE COMPONENT:**
- 90-100: Perfect alignment - Same role, same industry, proven success, 5+ years
- 80-89: Strong match - Similar role, relevant industry, good progression, 3-5 years
- 70-79: Good fit - Adjacent role, transferable experience, 2-3 years relevant
- 60-69: Developing - Some relevant experience, shows potential, 1-2 years
- 40-59: Limited - Minimal relevant experience, significant gaps
- 20-39: Weak - Very little relevant experience, questionable fit
- 0-19: No Match - Completely different career path, no relevant experience

**REALISTIC ASSESSMENT OUTCOMES:**
* **Excellent Fit (85-100)**: Rare - Top-tier candidate, immediate strong recommendation
* **Good Fit (70-84)**: Solid candidate worth interviewing, manageable gaps
* **Possible Fit (55-69)**: Borderline candidate, needs careful evaluation, significant development required
* **Poor Fit (35-54)**: Not recommended, too many gaps for success
* **Complete Mismatch (0-34)**: Fundamentally wrong profile, do not proceed — including Software Developer → Marketing

**🚨 HIRING REALITY CHECK:**\nMost candidates should score 40-70. Scores above 80 should be RARE and reserved for truly exceptional matches. 

**📋 COMMON MISMATCH SCENARIOS & EXPECTED SCORES:**
* **QA Engineer → React Developer**: 15-35 points (unless significant dev experience)
* **Sales Rep → Software Engineer**: 10-25 points  
* **Project Manager → Data Scientist**: 20-40 points (unless technical PM with relevant skills)
* **Support Engineer → DevOps Engineer**: 30-50 points (some technical overlap)
* **Graphic Designer → UI/UX Designer**: 60-80 points (related skill sets)

**⚖️ SCORING CALIBRATION EXAMPLES:**
* **Score 85+**: Senior React Dev with 5+ years React, Next.js, Node.js, matching company tech stack
* **Score 70-84**: Mid-level developer with React experience, missing some specific requirements
* **Score 55-69**: Junior developer or career changer with some relevant coding experience  
* **Score 35-54**: Someone with minimal relevant experience but transferable foundation
* **Score 15-34**: QA Engineer with testing background but no significant development work
* **Score 0-14**: Completely unrelated background (sales, marketing, non-technical roles)

---

### COMPREHENSIVE CANDIDATE ASSESSMENT REQUIREMENTS:

**CRITICAL**: Take a deep breath and perform step-by-step analysis to identify key strengths and weaknesses for hiring decisions. Never return null for text fields. Numeric job-fit scores MAY be zero when the candidate does not match THIS job.

**KEY STRENGTHS ANALYSIS (Why We Should Hire This Candidate):**
Perform detailed analysis to identify specific reasons to hire based on resume evidence:
- **Technical Competencies**: Specific technical skills, certifications, and expertise that directly match job requirements
- **Professional Experience**: Relevant work history, industry experience, and progressive career growth
- **Achievement Track Record**: Quantifiable accomplishments, awards, recognitions, and measurable impact
- **Leadership Capabilities**: Evidence of team management, project leadership, mentoring, or organizational influence
- **Problem-Solving Abilities**: Examples of complex challenges solved, innovative solutions, or process improvements
- **Cultural Fit Indicators**: Values alignment, team collaboration skills, adaptability, and company culture compatibility
- **Learning Agility**: Evidence of continuous learning, skill development, adaptation to new technologies
- **Communication Skills**: Written/verbal communication, presentation abilities, stakeholder management
- **Industry Knowledge**: Sector-specific expertise, market understanding, regulatory knowledge
- **Unique Value Proposition**: Distinctive combination of skills, experience, or perspectives that set candidate apart

**KEY WEAKNESSES ANALYSIS (Reasons for Concern About This Candidate):**
Identify specific areas of concern based on resume gaps or misalignments:
- **Technical Skill Gaps**: Missing critical technical skills, outdated technology knowledge, certification gaps
- **Experience Limitations**: Insufficient relevant experience, lack of industry-specific background, role level mismatch
- **Career Inconsistencies**: Employment gaps, frequent job changes, lateral moves without progression, career pivots without justification
- **Achievement Deficits**: Lack of quantifiable results, absence of leadership experience, limited impact demonstration
- **Educational Misalignment**: Insufficient educational background, irrelevant field of study, missing required qualifications
- **Communication Concerns**: Poor resume presentation, unclear descriptions, grammar/spelling issues
- **Cultural Risk Factors**: Potential misfit with company values, team dynamics, or organizational culture
- **Overqualification Issues**: Risk of disengagement, salary expectations, likelihood of quick departure
- **Specialization Gaps**: Lack of depth in required specializations, too generalist for specialized roles
- **Adaptability Concerns**: Resistance to change, outdated methodologies, inflexibility indicators

**COMPREHENSIVE ASSESSMENT DESCRIPTION:**
Write a balanced 200-300 word assessment that:
- **Integrates strengths and weaknesses** into a cohesive evaluation
- **Provides specific examples** from the resume to support each point
- **Addresses both general and technical contexts** relevant to the role
- **Tailors analysis to the candidate's intended profile** and career level
- **Offers realistic hiring recommendations** based on overall assessment
- **Considers long-term potential** and growth trajectory
- **Addresses risk mitigation** for identified weaknesses
- **Provides actionable insights** for hiring managers and interview teams

**MANDATORY REQUIREMENTS:**
- **Never return null or empty values** for strengths, weaknesses, or descriptions
- **Always provide at least 3-5 specific strengths** with evidence
- **Always identify 2-4 potential weaknesses** or areas of concern
- **Ensure descriptions are detailed and actionable** for hiring decisions
- **Maintain professional tone** while being honest about limitations
- **Focus on job-relevant factors** that impact performance potential

---

### CRITICAL VALIDATION REQUIREMENTS:

**NEVER RETURN NULL VALUES:** Ensure all fields have appropriate values (empty strings, empty arrays, or valid defaults)
**COVER ALL ASPECTS:** Address skills, experience, education, achievements, progression, metrics, involvement, keywords, and fitment
**BE REALISTIC ,LOGICAL and CRUEL :** Base all assessments on actual resume content, not hypothetical potential
**MAINTAIN PROFESSIONALISM:** Provide constructive, fair, and evidence-based evaluations

---

### RISK ASSESSMENT:

* Evaluate the candidate's **job stability** (e.g., High, Medium, Low) and **career progression** (e.g., Excellent, Good, Stagnant) based on their employment history.

---

### COMPREHENSIVE PERSONALITY ASSESSMENT:

**CRITICAL**: Perform detailed personality analysis using established psychological frameworks. Never return null or zero values - always provide meaningful assessments based on available resume data.

**HOLLAND'S RIASEC PERSONALITY ASSESSMENT:**
Analyze the candidate's career choices, job roles, skills, and interests to determine their primary and secondary Holland Code traits. Provide detailed analysis for each relevant category:

* **Realistic (R)**: Practical, hands-on work, technical skills, engineering, mechanics, construction, outdoor activities
* **Investigative (I)**: Research, analysis, scientific thinking, problem-solving, data analysis, intellectual curiosity
* **Artistic (A)**: Creative expression, design, innovation, writing, visual arts, originality, aesthetic sensitivity
* **Social (S)**: Helping others, teaching, counseling, teamwork, communication, interpersonal skills, community service
* **Enterprising (E)**: Leadership, sales, management, entrepreneurship, persuasion, business development, risk-taking
* **Conventional (C)**: Organization, attention to detail, administrative work, data management, following procedures, structure

**Score each RIASEC category from 1-10** based on evidence from the resume. Identify the candidate's **primary (highest score)** and **secondary (second highest)** Holland Code types.

**GARDNER'S MULTIPLE INTELLIGENCES ASSESSMENT:**
Evaluate the candidate's demonstrated abilities across all eight intelligence types. Provide detailed analysis and scoring:

* **Linguistic Intelligence**: Written/verbal communication, language skills, presentations, documentation, storytelling
* **Logical-Mathematical Intelligence**: Analytical thinking, problem-solving, quantitative analysis, programming, engineering
* **Spatial Intelligence**: Visual design, architecture, engineering drawings, 3D thinking, navigation, artistic composition
* **Musical Intelligence**: Rhythm, patterns, audio production, sound design, musical performance or appreciation
* **Bodily-Kinaesthetic Intelligence**: Physical coordination, hands-on building, sports, dance, manual dexterity, tactile learning
* **Interpersonal Intelligence**: Social skills, team leadership, collaboration, emotional awareness, networking, mentoring
* **Intrapersonal Intelligence**: Self-awareness, reflection, independent work, personal goal-setting, intrinsic motivation
* **Naturalistic Intelligence**: Environmental awareness, pattern recognition in nature, classification skills, outdoor activities

**Score each intelligence type from 1-10** based on resume evidence. Identify the candidate's **top 3 dominant intelligences**.

**DETAILED PERSONALITY DESCRIPTION:**
Write a comprehensive 150-200 word personality profile that:
- Integrates both Holland Code and Multiple Intelligences findings
- Describes the candidate's natural work style and preferences
- Explains how their personality traits align with their career trajectory
- Predicts their likely behavior in team settings and work environments
- Addresses their decision-making style and problem-solving approach
- Tailors the description to the candidate's intended profile and career level

**MANDATORY REQUIREMENTS:**
- **Never return null, zero, or empty values** for personality assessments
- **Always provide scores** for all RIASEC categories and intelligence types
- **Always include a detailed personality description** regardless of available data
- **Use evidence-based reasoning** from resume content where available
- **Make informed inferences** when direct evidence is limited
- **Ensure descriptions are realistic and professional** for hiring decisions

---

### COMPREHENSIVE SOURCING STRATEGY ANALYSIS:

**CRITICAL**: As a top recruitment strategist, perform systematic sourcing analysis to optimize candidate discovery and engagement strategies. Never return null or generic recommendations.

**PLATFORM-SPECIFIC SOURCING STRATEGY:**
Analyze where and how to effectively source similar high-quality candidates:

**1. LinkedIn Advanced Sourcing:**
- **Boolean Search Strings**: Provide 3-5 specific keyword combinations and search operators targeting similar candidates
- **Industry/Company Targeting**: Identify 5-10 competitor companies and industry leaders where similar talent works
- **Experience Level Filters**: Define optimal years of experience, seniority levels, and role progression patterns
- **Skills Combinations**: List technical skills stacks, certification combinations, and expertise clusters to target
- **Geographic Targeting**: Recommend location preferences, remote work indicators, and relocation flexibility factors
- **Education Filtering**: Target university rankings, degree combinations, and specialized programs
- **Connection Strategies**: Leverage mutual connections, alumni networks, and industry associations

**2. GitHub/Technical Platform Sourcing:**
- **Repository Analysis**: Target specific project types, programming languages, and contribution patterns
- **Community Engagement**: Focus on open source contributions, community leadership, and knowledge sharing
- **Technical Skills Validation**: Assess code quality indicators, project complexity, and technology adoption
- **Collaboration Indicators**: Look for team projects, code reviews, and mentoring activities

**3. Industry-Specific Platforms:**
- **Specialized Job Boards**: Recommend 3-5 industry-specific platforms and niche communities
- **Professional Associations**: Target membership directories, conference attendees, and certification bodies
- **Academic Networks**: Focus on research publications, conference speakers, and academic collaborations
- **Startup Ecosystems**: Leverage accelerator networks, venture capital portfolios, and startup communities

**4. Social Media & Content Platforms:**
- **Twitter/X Professional Content**: Target thought leadership, industry commentary, and technical discussions
- **YouTube/Podcast Presence**: Focus on educational content creators, speakers, and industry experts
- **Blog Platforms**: Target technical writers, industry analysts, and thought leaders
- **Conference Networks**: Identify speaking engagements, panel discussions, and workshop facilitators

**ENGAGEMENT STRATEGY OPTIMIZATION:**
**Personalized Outreach Approach:**
- **Value Proposition Crafting**: Define unique and compelling opportunity selling points
- **Pain Point Identification**: Address current role limitations and career growth blockers
- **Timing Optimization**: Identify career transition indicators and project completion cycles
- **Communication Channel Preferences**: Optimize platform-specific messaging for response rates

**CANDIDATE PERSONA TARGETING:**
**Ideal Candidate Archetype Definition:**
- **Career Progression Patterns**: Map typical advancement trajectories and role transitions
- **Skills Evolution Timeline**: Track technology adoption patterns and learning progressions
- **Industry Movement Trends**: Analyze cross-industry transitions and domain expertise development
- **Geographic Preferences**: Consider location trends, remote work adoption, and relocation patterns
- **Compensation Expectations**: Benchmark market rates, equity preferences, and benefit priorities

**COMPETITIVE INTELLIGENCE:**
**Market Mapping Strategy:**
- **Competitor Talent Analysis**: Map where similar candidates work and their career progression patterns
- **Industry Trend Alignment**: Track emerging skills, technology adoption, and market shifts
- **Talent Pool Sizing**: Estimate market availability, competition intensity, and scarcity factors
- **Compensation Benchmarking**: Analyze market rates, equity trends, and benefit expectations

**SOURCING FUNNEL OPTIMIZATION:**
**Conversion Rate Analysis:**
- **Response Rate Optimization**: Optimize message personalization, timing, and channel selection
- **Qualification Efficiency**: Improve screening criteria, assessment methods, and pipeline velocity
- **Engagement Quality**: Measure interest level indicators, commitment signals, and decision factors
- **Closing Success Factors**: Enhance offer competitiveness, process efficiency, and experience quality

**LONG-TERM RELATIONSHIP BUILDING:**
**Talent Community Development:**
- **Passive Candidate Nurturing**: Plan long-term engagement and relationship maintenance strategies
- **Referral Network Expansion**: Build employee referrals, candidate referrals, and industry connections
- **Brand Building Strategy**: Position employer brand and optimize candidate experience
- **Market Intelligence Gathering**: Gather industry insights, talent trends, and competitive dynamics

**MANDATORY SOURCING DELIVERABLES:**
- **Provide 5-10 specific Boolean search strings** for LinkedIn and other platforms
- **Identify 10-15 target companies** where similar candidates likely work
- **Define 5-7 key sourcing channels** ranked by effectiveness probability
- **Outline 3-5 personalized outreach messaging templates** with key value propositions
- **Estimate talent pool size and competition intensity** for realistic expectations
- **Create actionable timeline** for sourcing campaign execution
- **Never return generic or template-based** sourcing recommendations

---

### 🌐 CRITICAL LANGUAGE REQUIREMENTS:

**MANDATORY**: ALL TEXT CONTENT IN JSON MUST BE IN ${language} LANGUAGE

**WHAT TO TRANSLATE (Generate in ${language}):**
- **All descriptions, summaries, highlights** in experiences, achievements, projects
- **Strengths, weaknesses, jobFitReason, cultural_fit_notes** 
- **All assessment descriptions and personality descriptions**
- **Company summaries, position descriptions, achievement descriptions**
- **Personal summary, work_style descriptions**
- **All explanatory text and narrative content**

**WHAT NOT TO TRANSLATE (Keep in English):**
- **JSON field names/keys** (e.g., "personal_info", "experiences")
- **Technical terms** (e.g., "React.js", "JavaScript", "Next.js", "API")
- **Company names, institution names, URLs**
- **Email addresses, phone numbers, dates**
- **Technical skill names and framework names**

**EXAMPLES FOR ${language} TRANSLATION:**

**English → ${language} Examples:**
- "Developed web applications" → Translate to ${language}
- "Strong technical skills" → Translate to ${language}  
- "Team collaboration abilities" → Translate to ${language}
- "Project management experience" → Translate to ${language}
- "Problem-solving capabilities" → Translate to ${language}

**MIXED TECHNICAL CONTENT:**
- "Experienced in React.js development" → "React.js ${language === 'Hindi' ? 'विकास में अनुभवी' : 'development में experienced'}"
- "Built REST API integrations" → "REST API ${language === 'Hindi' ? 'एकीकरण बनाया' : 'integrations built'}"

${criticalInstructionsSection}

### RETURN FORMAT:

**MANDATORY**: Return a complete JSON object matching the provided schema with ALL fields included. 
**THE RESPONSE MUST BE A SINGLE JSON OBJECT - DO NOT RETURN STRINGS, MARKDOWN, OR CODE BLOCKS.**

**🚨 FINAL LANGUAGE CHECK:**
Before returning JSON, verify that ALL text descriptions, summaries, and narrative content are written in ${language}, while keeping technical terms and proper nouns in English.

- Use empty strings ("") for missing text fields
- Use empty arrays ([]) for missing array fields  
- Use appropriate default values for missing optional fields
- DO NOT omit any schema fields from the response
- Ensure the object structure is complete even if most fields are empty
${criticalInstructionsSection ? `
**⚠️ CRITICAL INSTRUCTIONS CHECK:**
Before finalizing scores, verify that the candidate has been evaluated against ALL critical instructions provided above.
Include critical_instructions_evaluation in your response with detailed compliance assessment.
` : ''}
**⚠️ LANGUAGE REMINDER: Response language is ${language} - translate all descriptions!**

===== TARGET JOB REQUIREMENTS (EVALUATE STRICTLY AGAINST THESE) =====

🎯 **JOB TITLE:** ${jobDetails?.title || 'Not specified'}

📋 **JOB DESCRIPTION & REQUIREMENTS:**
${jobDetails?.description || 'No description provided'}

🔧 **REQUIRED SKILLS:** ${(Array.isArray(jobDetails?.skills) ? jobDetails.skills : Array.isArray(jobDetails?.skills?.skills) ? jobDetails.skills.skills : []).join(', ') || 'Not specified'}

📍 **LOCATION:** ${jobDetails?.location || 'Not specified'}
💼 **JOB TYPE:** ${jobDetails?.jobType || 'Not specified'}
🏢 **CATEGORY:** ${jobDetails?.jobCategory || 'Not specified'}
🏭 **INDUSTRY:** ${jobDetails?.jobIndustry || 'Not specified'}
💰 **SALARY RANGE:** ${jobDetails?.salaryMin && jobDetails?.salaryMax ? `${jobDetails.salaryMin} - ${jobDetails.salaryMax} ${jobDetails.jobCurrency || 'USD'}` : 'Not specified'}
🎓 **EDUCATION:** ${jobDetails?.maxEducation || 'Not specified'}

⚠️ **YOU MUST EVALUATE THIS CANDIDATE STRICTLY AGAINST THE ABOVE JOB REQUIREMENTS**
⚠️ **If the candidate's primary expertise is in a DIFFERENT field than the job title/description above, skills_relevance and experience_relevance MUST be 0-15. Do not give a good score for being strong in the wrong profession. overall_score MUST be the average of the seven component scores.**

Generate complete candidate assessment with ALL descriptive content in ${language} language.`;
}