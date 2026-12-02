import { updateGoogleCalendarEvent } from "../calendar/googleCalendar.js";
import { updateAzureCalendarEvent } from "../calendar/azureCalendar.js";
import { createInterviewLevelAttempt, buildInterviewData } from "./metadata.js";

/**
 * Interview Creation Service
 * Handles the creation of interview records in both calendar and database
 */

/**
 * Create Google calendar interview with database records
 * 
 * @param {Object} tx - Prisma transaction client
 * @param {Object} oauthAccount - OAuth account details
 * @param {Object} params - Interview parameters
 * @returns {Promise<Object>} Created interview details
 */
export async function createGoogleInterview(tx, oauthAccount, params) {
  const { candidate, job, availableSlot, interviewerId, organizationTimezone } = params;

  try {
    // Update Google calendar event
    const { meetLink, candidateName } = await updateGoogleCalendarEvent(oauthAccount, params, tx);

    // Build interview data
    const interviewData = buildInterviewData(
      { ...params, calendarType: 'google' },
      meetLink
    );

    // Create level attempt
    const levelAttempt = await createInterviewLevelAttempt(tx, candidate.id, interviewData);

    // Create candidate interview record
    const candidateInterview = await tx.candidateInterview.create({
      data: {
        candidateId: candidate.id,
        organizationId: job.organizationId,
        createdBy: interviewerId,
        interviewType: 'google',
        jobId: job.id,
        jobTitle: job.title,
        status: 'SCHEDULED',
        metadata: interviewData,
        attemptId: levelAttempt.id,
        eventId: availableSlot.eventId,
        participantEmails: [candidate.email],
        candidateEmail: candidate.email,
        candidateName: candidateName,
        timezone: organizationTimezone,
        scheduledDateTime: availableSlot.start
      }
    });

    console.log(`[GOOGLE] Interview created: ${candidateInterview.id}`);

    return {
      candidateInterviewId: candidateInterview.id,
      attemptId: levelAttempt.id,
      meetLink: meetLink,
      eventId: availableSlot.eventId
    };

  } catch (error) {
    console.error('[GOOGLE] Error creating interview:', error);
    throw error;
  }
}

/**
 * Create Azure calendar interview with database records
 * 
 * @param {Object} tx - Prisma transaction client
 * @param {Object} oauthAccount - OAuth account details
 * @param {Object} params - Interview parameters
 * @returns {Promise<Object>} Created interview details
 */
export async function createAzureInterview(tx, oauthAccount, params) {
  const { candidate, job, availableSlot, interviewerId, organizationTimezone } = params;

  try {
    // Update Azure calendar event
    const { meetLink, candidateName } = await updateAzureCalendarEvent(oauthAccount, params, tx);

    // Build interview data
    const interviewData = buildInterviewData(
      { ...params, calendarType: 'microsoft' },
      meetLink
    );

    // Create level attempt
    const levelAttempt = await createInterviewLevelAttempt(tx, candidate.id, interviewData);

    // Create candidate interview record
    const candidateInterview = await tx.candidateInterview.create({
      data: {
        candidateId: candidate.id,
        organizationId: job.organizationId,
        createdBy: interviewerId,
        interviewType: 'microsoft',
        jobId: job.id,
        jobTitle: job.title,
        status: 'SCHEDULED',
        metadata: interviewData,
        attemptId: levelAttempt.id,
        eventId: availableSlot.eventId,
        participantEmails: [candidate.email],
        candidateEmail: candidate.email,
        candidateName: candidateName,
        timezone: organizationTimezone,
        scheduledDateTime: availableSlot.start
      }
    });

    console.log(`[AZURE] Interview created: ${candidateInterview.id}`);

    return {
      candidateInterviewId: candidateInterview.id,
      attemptId: levelAttempt.id,
      meetLink: meetLink,
      eventId: availableSlot.eventId
    };

  } catch (error) {
    console.error('[AZURE] Error creating interview:', error);
    throw error;
  }
}
