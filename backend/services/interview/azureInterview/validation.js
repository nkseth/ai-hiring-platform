/**
 * Azure Interview Validation Service
 * Handles input validation and data fetching for Microsoft Teams/Outlook interviews
 */

/**
 * Validate interview timing
 * @param {Date} startTime - Interview start time
 * @param {Date} endTime - Interview end time
 * @returns {Object} - Validation result with duration
 * @throws {Error} - If validation fails
 */
export function validateInterviewTiming(startTime, endTime) {
  const startDateTime = new Date(startTime);
  const endDateTime = new Date(endTime);
  const now = new Date();

  // Validate date parsing
  if (isNaN(startDateTime.getTime())) {
    throw Object.assign(
      new Error("Invalid start time format"),
      { statusCode: 400 }
    );
  }

  if (isNaN(endDateTime.getTime())) {
    throw Object.assign(
      new Error("Invalid end time format"),
      { statusCode: 400 }
    );
  }

  if (startDateTime <= now) {
    throw Object.assign(
      new Error("Interview start time must be in the future"),
      { statusCode: 400 }
    );
  }

  if (endDateTime <= startDateTime) {
    throw Object.assign(
      new Error("Interview end time must be after start time"),
      { statusCode: 400 }
    );
  }

  const duration = Math.round((endDateTime - startDateTime) / (1000 * 60));
  
  if (duration < 15 || duration > 480) {
    throw Object.assign(
      new Error("Interview duration must be between 15 minutes and 8 hours"),
      { statusCode: 400 }
    );
  }

  return { duration, startDateTime, endDateTime };
}

/**
 * Validate and sanitize participant emails
 * @param {Array<String>} participantEmails - Raw participant email list
 * @returns {Array<String>} - Sanitized email list
 */
export function validateParticipantEmails(participantEmails = []) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return participantEmails
    .filter(email => email && typeof email === 'string' && emailRegex.test(email.trim()))
    .map(email => email.toLowerCase().trim())
    .slice(0, 10); // Limit to 10 participants
}

/**
 * Fetch and validate all required interview data
 * @param {PrismaClient} prisma - Database client
 * @param {Object} params - Query parameters
 * @returns {Promise<Object>} - Validated data
 * @throws {Error} - If validation fails
 */
export async function fetchAndValidateInterviewData(prisma, { candidateId, jobId, organizationId }) {
  // Parallel database queries for better performance
  const [candidate, job, organization] = await Promise.all([
    prisma.jobUser.findFirst({
      where: {
        id: Number(candidateId),
        jobId: Number(jobId),
      },
      select: {
        firstName: true,
        lastName: true,
        email: true
      }
    }),
    prisma.jobs.findFirst({
      where: { 
        id: Number(jobId),
        deletedAt: null,
      },
      select: { title: true }
    }),
    prisma.organizations.findFirst({
      where: { id: Number(organizationId) },
      select: { timezone: true, name: true }
    })
  ]);

  // Validate results
  if (!candidate) {
    throw Object.assign(
      new Error("Candidate not found for this job"),
      { statusCode: 404 }
    );
  }

  if (!job) {
    throw Object.assign(
      new Error("Job not found"),
      { statusCode: 404 }
    );
  }

  if (!organization) {
    throw Object.assign(
      new Error("Organization not found"),
      { statusCode: 404 }
    );
  }

  return {
    candidate,
    jobTitle: job.title || '',
    organizationTimezone: organization.timezone || 'UTC',
    organizationName: organization.name || 'hireflow.example.com'
  };
}

/**
 * Build participant list with deduplication
 * @param {String} candidateEmail - Candidate email
 * @param {Array<String>} additionalEmails - Additional participant emails
 * @returns {Array<String>} - Unique participant list
 */
export function buildParticipantList(candidateEmail, additionalEmails = []) {
  const participants = [
    candidateEmail,
    ...additionalEmails.filter(e => e && e !== candidateEmail)
  ];
  
  // Remove duplicates
  return [...new Set(participants)];
}

/**
 * Build interview title
 * @param {String} jobTitle - Job title
 * @param {String} candidateName - Candidate full name
 * @returns {String} - Interview title
 */
export function buildInterviewTitle(jobTitle, candidateName) {
  return jobTitle
    ? `Interview for ${jobTitle} - ${candidateName}`
    : `Interview with ${candidateName}`;
}

/**
 * Build complete interview data object
 * @param {Object} params - Interview parameters
 * @returns {Object} - Structured interview data
 */
export function buildInterviewDataObject({
  candidateId,
  jobId,
  jobTitle,
  organizationId,
  organizationName,
  interviewerId,
  title,
  description,
  startTime,
  duration,
  meetLink,
  interviewType,
  candidateEmail,
  candidateName,
  interviewBlockId,
  participantEmails,
  predefinedBlockBooked,
  originalEventId,
  timezone,
  createdBy,
  teamsMetadata = null,
  calendarMetadata = null,
  azureEventId = null
}) {
  return {
    type: 'microsoft',
    candidateId,
    jobId,
    jobTitle,
    organizationId,
    organizationName,
    interviewerId,
    title,
    description,
    scheduledDateTime: startTime,
    duration,
    meetLink,
    interviewType,
    candidateEmail,
    candidateName,
    interviewBlockId,
    participantEmails,
    predefinedBlockBooked,
    originalEventId,
    timezone,
    status: 'SCHEDULED',
    createdBy,
    teamsMetadata,
    calendarMetadata,
    azureEventId
  };
}
