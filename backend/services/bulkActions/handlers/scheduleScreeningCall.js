/**
 * Handler: SCHEDULE_SCREENING_CALL
 * Schedules a screening call using the existing initializeScreeningCall service.
 */

import { initializeScreeningCall } from '../../autoProgression/screening.js';

export async function handleScheduleScreeningCall(candidate, config, bulkAction, context) {
  const { prisma } = context;
  const { priority = 2, batchDelay = 60, scheduledAt } = config;

  if (!candidate.phone) {
    throw new Error(`Candidate ${candidate.id} does not have a phone number`);
  }

  // Validate candidate is in SCREENING stage with IN_PROGRESS level
  const screeningLevel = await prisma.stageProgress.findFirst({
    where: {
      candidateProgress: { jobUserId: candidate.id },
      stageType: 'SCREENING',
      status: 'IN_PROGRESS',
    },
  });

  if (!screeningLevel) {
    throw new Error(`Candidate ${candidate.id} is not in SCREENING stage or has no IN_PROGRESS level`);
  }

  const result = await initializeScreeningCall({
    candidateId: candidate.id,
    prisma,
    options: { priority, scheduledAt },
  });

  return result;
}
