/**
 * Handler: ADVANCE_STAGE
 * Advances a candidate to the next stage, using the shared advanceCandidateStage service
 */

import { advanceCandidateStage } from '../../core/advanceCandidateStage.js';

export async function handleAdvanceStage(candidate, config, bulkAction, context) {
  const { prisma } = context;
  const { skip = true, feedbackNotes, levelScore, stageScore } = config;

  const result = await advanceCandidateStage(prisma, candidate.id, {
    skip,
    feedbackNotes,
    stageScore: stageScore ?? levelScore,
  });

  return result;
}
