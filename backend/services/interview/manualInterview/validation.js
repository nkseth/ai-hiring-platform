/**
 * Manual Interview Validation Service
 * Validates and fetches required data for manual interview creation
 */

/**
 * Fetch and validate all required data for interview creation
 * 
 * @param {Object} prisma - Prisma client
 * @param {Object} params - Validation parameters
 * @returns {Promise<Object>} Validated data
 */
export async function fetchAndValidateInterviewData(prisma, params) {
  const { candidateId, jobId, userId, organizationId } = params;

  // Execute all database queries in parallel for optimization
  const [candidate, job, requestUser, organization] = await Promise.all([
    prisma.jobUser.findFirst({
      where: {
        id: Number(candidateId),
        jobId: Number(jobId),
      },
      select: {
        email: true,
        firstName: true,
        lastName: true
      }
    }),
    prisma.jobs.findFirst({
      where: { 
        id: Number(jobId),
        deletedAt: null,
      },
      select: { title: true }
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, firstName: true, lastName: true }
    }),
    prisma.organizations.findFirst({
      where: { id: Number(organizationId) },
      select: { timezone: true, name: true }
    })
  ]);

  // Validate results
  if (!candidate) {
    const error = new Error('Candidate not found');
    error.statusCode = 404;
    throw error;
  }

  if (!requestUser) {
    const error = new Error('Requesting user not found');
    error.statusCode = 404;
    throw error;
  }

  return {
    candidate,
    job,
    requestUser,
    organization,
    jobTitle: job?.title || '',
    organizationTimezone: organization?.timezone || 'UTC',
    organizationName: organization?.name || ''
  };
}

/**
 * Build participant list with deduplication
 * 
 * @param {string} candidateEmail - Candidate email
 * @param {string} requestUserEmail - Request user email
 * @param {Array<string>} additionalEmails - Additional participant emails
 * @returns {Array<string>} Deduplicated participant list
 */
export function buildParticipantList(candidateEmail, requestUserEmail, additionalEmails = []) {
  // Build participants list (candidate + request user + any additional participants)
  const allParticipants = [
    candidateEmail,
    requestUserEmail,
    ...additionalEmails.filter(e => e && e !== candidateEmail)
  ];
  
  // Remove duplicates
  return [...new Set(allParticipants)];
}

/**
 * Build improved interview title
 * 
 * @param {string} customTitle - Custom title provided
 * @param {string} jobTitle - Job title
 * @param {string} candidateName - Candidate full name
 * @returns {string} Improved title
 */
export function buildInterviewTitle(customTitle, jobTitle, candidateName) {
  if (customTitle) return customTitle;
  
  if (jobTitle) {
    return `Interview for ${jobTitle} - ${candidateName}`;
  }
  
  return `Interview with ${candidateName}`;
}

/**
 * Build complete interview data object
 * 
 * @param {Object} params - Interview parameters
 * @returns {Object} Interview data object
 */
export function buildInterviewDataObject(params) {
  const {
    candidateId,
    jobId,
    jobTitle,
    organizationId,
    organizationName,
    interviewerId,
    title,
    description,
    scheduledDateTime,
    duration,
    meetLink,
    interviewType,
    participantEmails,
    candidateEmail,
    candidateName,
    timezone,
    createdBy
  } = params;

  return {
    type: 'manual',
    candidateId,
    jobId,
    jobTitle,
    organizationId,
    organizationName,
    interviewerId,
    title,
    description,
    scheduledDateTime,
    duration,
    meetLink,
    interviewType,
    participantEmails,
    candidateEmail,
    candidateName,
    timezone,
    status: 'SCHEDULED',
    createdBy
  };
}
