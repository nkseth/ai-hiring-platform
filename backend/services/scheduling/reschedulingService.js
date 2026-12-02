
import { addDelayedCallInitiationJob } from '../../scripts/bullQueueService.js';
import { updateAttemptFeedback } from '../utils/feedbackMessages.js';
import { getOrganizationTimezone } from './organizationTimezoneService.js';
import { getLogger } from '../logging/logger.js';
import { releaseOpenScreeningAnalysisSlot } from './callInitiationService.js';

const logger = getLogger('scheduling', 'reschedulingService');


/**
 * Schedules an automatic retry attempt for a rescheduled call
 * @param {Object} prisma - Prisma client
 * @param {number} attemptId - Original attempt ID
 * @param {Object} reschedulingInfo - Rescheduling information
 * @returns {Promise<Object>} Scheduled attempt details
 */
export async function scheduleAutoRetryAttempt(prisma, attemptId, reschedulingInfo) {
  try {

    const originalAttempt = await prisma.levelAttempt.findUnique({
      where: { id: attemptId },
      include: {
        stageProgress: {
              include: {
                candidateProgress: {
                  include: {
                    jobUser: {
                      include: {
                        job: true
                      }
                    }
                  }
                }
              }
            }
      }
    });

    if (!originalAttempt) {
      throw new Error(`Original attempt ${attemptId} not found`);
    }

    // Parse the suggested date if provided
    let scheduledAt = null;
    if (reschedulingInfo.suggestedDate) {
      try {
        // Try to parse the date - this might need more sophisticated parsing
        const parsedDate = new Date(reschedulingInfo.suggestedDate);
        if (!isNaN(parsedDate.getTime())) {
          scheduledAt = parsedDate;
        }
      } catch (dateError) {
        logger.warn({ attemptId, suggestedDate: reschedulingInfo.suggestedDate }, 'Could not parse suggested date');
      }
    }

    // If no valid date provided, schedule for 24 hours from now
    if (!scheduledAt) {
      scheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now
    }

    // Create a new scheduled attempt
    const scheduledAttempt = await prisma.levelAttempt.create({
      data: {
        stageProgressId: originalAttempt.stageProgressId,
        status: 'SCHEDULED',
        scheduledAt: scheduledAt,
        rawData: {
          reschedulingInfo: reschedulingInfo,
          originalAttemptId: attemptId,
          autoScheduled: true,
          schedulingReason: 'CANDIDATE_RESCHEDULED'
        }
      }
    });

    // Update the original attempt to mark it as rescheduled
    await prisma.levelAttempt.update({
      where: { id: attemptId },
      data: {
        status: 'RESCHEDULED',
        completedAt: new Date(),
        rawData: {
          ...originalAttempt.rawData,
          reschedulingInfo: reschedulingInfo,
          rescheduledToAttemptId: scheduledAttempt.id
        }
      }
    });

    // Add client-facing feedback for the NEW scheduled attempt
    let orgTimezone = 'UTC';
    try {
      const workflowType = originalAttempt.stageProgress?.candidateProgress?.currentStage === 'SCREENING' ? 'SCREENING' : 'INTERVIEW';
      const orgId = originalAttempt.stageProgress.candidateProgress.jobUser.job?.organizationId;

      // Resolve the organization's timezone ONCE — reused for both feedback formatting and return value
      try {
        const tzConfig = await getOrganizationTimezone(prisma, orgId);
        orgTimezone = tzConfig?.timezone || 'UTC';
      } catch (tzErr) {
        logger.warn({ err: tzErr, attemptId }, 'Could not resolve org timezone, falling back to UTC');
      }

      const formattedDate = scheduledAt.toLocaleString('en-US', {
        timeZone: orgTimezone,
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
      });

      await updateAttemptFeedback(prisma, scheduledAttempt.id, workflowType, 'RESCHEDULED', {
        message: `Your screening call has been rescheduled for ${formattedDate}.`
      });
    } catch (feedbackError) {
      logger.error({ err: feedbackError, attemptId }, 'Failed to update rescheduling feedback');
    }

    // Create a rescheduling record for tracking
    const reschedulingRecord = await prisma.candidateRescheduling.create({
      data: {
        candidateId: originalAttempt.stageProgress.candidateProgress.jobUser.id,
        jobId: originalAttempt.stageProgress.candidateProgress.jobUser.jobId,
        originalAttemptId: attemptId,
        scheduledAttemptId: scheduledAttempt.id,
        requestedDate: scheduledAt,
        reason: reschedulingInfo.rescheduleReason || 'Candidate requested rescheduling',
        suggestedTimeZone: reschedulingInfo.suggestedTimeZone || null,
        urgencyLevel: reschedulingInfo.urgencyLevel || 'medium',
        status: 'SCHEDULED',
        alternativeSlots: reschedulingInfo.alternativeTimeSlots || [],
        contactPreference: reschedulingInfo.contactPreference || null,
        notes: reschedulingInfo.additionalNotes || null
      }
    });

    logger.info({ attemptId, scheduledAttemptId: scheduledAttempt.id, scheduledAt }, 'Successfully scheduled retry attempt');
    
    // Schedule the delayed call initiation job
    try {
    const candidateId = originalAttempt.stageProgress.candidateProgress.jobUser.id;
      const jobId = originalAttempt.stageProgress.candidateProgress.jobUser.jobId;
      const organizationId = originalAttempt.stageProgress.candidateProgress.jobUser.job?.organizationId;
      const delayMs = scheduledAt.getTime() - Date.now();
      const createdBy = originalAttempt.stageProgress.candidateProgress.jobUser.job?.createdBy
        ?? (await prisma.organizations.findUnique({ where: { id: organizationId }, select: { maintainerId: true } }))?.maintainerId;
      
      const queueJob = await addDelayedCallInitiationJob({
        attemptId: scheduledAttempt.id,
        candidateId: candidateId,
        jobId: jobId,
        organizationId: organizationId
      }, delayMs);
      
      logger.info({ queueJobId: queueJob.id, scheduledAttemptId: scheduledAttempt.id, delayMs }, 'Scheduled delayed call initiation job');

      await releaseOpenScreeningAnalysisSlot(
        prisma,
        candidateId,
        'Replaced by a rescheduled screening call'
      );
      
      // Create AnalysisQueue entry to track the rescheduled call
      await prisma.analysisQueue.create({
        data: {
          type: 'SCREENING_ANALYSIS',
          status: 'PENDING',
          priority: 2, // Higher priority for rescheduled calls
          bullJobId: queueJob.id,
          organizationId,
          candidateId,
          jobId,
          attemptId: scheduledAttempt.id,
          createdBy, // a user id (FK), not the organization id
          startedAt: null,
          completedAt: null
        }
      });
      
      logger.info({ scheduledAttemptId: scheduledAttempt.id, bullJobId: queueJob.id }, 'AnalysisQueue entry created for rescheduled attempt');
    } catch (jobError) {
      logger.error({ err: jobError, scheduledAttemptId: scheduledAttempt.id }, 'Failed to schedule delayed call job');
      // Don't throw here - the attempt is still created, just the auto-call won't work
    }
    
    return {
      scheduledAttempt,
      reschedulingRecord,
      scheduledAt,
      timezone: orgTimezone
    };

  } catch (error) {
    logger.error({ err: error, attemptId }, 'Error scheduling retry');
    throw error;
  }
}

export default scheduleAutoRetryAttempt
