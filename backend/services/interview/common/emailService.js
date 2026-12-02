/**
 * Common Interview Email Service
 * Shared email sending logic for all interview types (Azure, Google, Manual)
 */

/**
 * Send interview emails to candidate and participants
 * @param {Object} params - Email parameters
 * @param {String} params.candidateEmail - Candidate email address
 * @param {String} params.candidateName - Candidate full name
 * @param {String} params.title - Interview title
 * @param {String} params.description - Interview description
 * @param {String} params.scheduledDateTime - Interview date/time
 * @param {Number} params.duration - Duration in minutes
 * @param {String} params.meetLink - Meeting link
 * @param {String} params.organization - Organization name
 * @param {Array<String>} params.participantEmails - List of participant emails
 * @param {String} params.jobTitle - Job title (optional)
 * @param {String} interviewType - Type of interview (azure|google|manual)
 * @returns {Promise<void>}
 */
export async function sendInterviewEmails(params, interviewType = 'interview') {
  const logPrefix = `[${interviewType.toUpperCase()} EMAIL]`;
  
  try {
    const { sendInterviewCandidateEmail, sendInterviewParticipantEmail } = 
      await import("../../communication/email.js");
    
    const {
      candidateEmail,
      candidateName,
      title,
      description,
      scheduledDateTime,
      duration,
      meetLink,
      organization,
      participantEmails,
      jobTitle,
      timezone,
      organizationId
    } = params;

    const emailPromises = [];
    
    // Send email to candidate
    const candidateEmailData = {
      candidateName,
      title,
      description,
      scheduledDateTime,
      duration,
      meetLink,
      organization,
      timezone,
      organizationId,
      interviewerEmails: participantEmails.filter(e => e !== candidateEmail)
    };
    
    // Add jobTitle only if provided
    if (jobTitle) {
      candidateEmailData.jobTitle = jobTitle;
    }
    
    emailPromises.push(
      sendInterviewCandidateEmail(candidateEmail, candidateEmailData)
        .catch(error => {
          console.error(`${logPrefix} Error sending candidate email:`, error);
        })
    );

    // Send emails to all participants (interviewers)
    const participantList = participantEmails.filter(e => e !== candidateEmail);
    for (const email of participantList) {
      const participantEmailData = {
        candidateName,
        title,
        description,
        scheduledDateTime,
        duration,
        meetLink,
        organization,
        timezone,
        organizationId,
        candidateEmail
      };
      
      // Add jobTitle only if provided
      if (jobTitle) {
        participantEmailData.jobTitle = jobTitle;
      }
      
      emailPromises.push(
        sendInterviewParticipantEmail(email, participantEmailData)
          .catch(error => {
            console.error(`${logPrefix} Error sending participant email to ${email}:`, error);
          })
      );
    }

    await Promise.allSettled(emailPromises);
    console.log(`${logPrefix} Processed emails for candidate and ${participantList.length} participants`);
  } catch (error) {
    console.error(`${logPrefix} Error sending interview emails:`, error);
    // Don't throw - email failures shouldn't break the flow
  }
}

/**
 * Send emails asynchronously (non-blocking)
 * @param {Object} params - Email parameters
 * @param {String} interviewType - Type of interview (azure|google|manual)
 * @returns {void}
 */
export function sendEmailsAsync(params, interviewType = 'interview') {
  setImmediate(async () => {
    try {
      await sendInterviewEmails(params, interviewType);
    } catch (error) {
      console.error(`[${interviewType.toUpperCase()} EMAIL] Error in async email sending:`, error);
    }
  });
}
