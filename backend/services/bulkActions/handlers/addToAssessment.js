/**
 * Handler: ADD_TO_ASSESSMENT
 * Adds candidates to assessment using the existing initializeAssessment service.
 */

import { initializeAssessment } from '../../autoProgression/assessment.js';

export async function handleAddToAssessment(candidate, config, bulkAction, context) {
  const { prisma, fastify } = context;
  const { useJobAssessment = true, assessmentId: overrideAssessmentId, sendInvitation = true } = config;

  if (!candidate.email) {
    throw new Error(`Candidate ${candidate.id} does not have an email address`);
  }

  if (candidate.assessmentCandidateId) {
    throw new Error(`Candidate ${candidate.id} is already registered in an assessment`);
  }

  // Validate candidate is in ASSESSMENT stage with IN_PROGRESS level
  const assessmentLevel = await prisma.stageProgress.findFirst({
    where: {
      candidateProgress: { jobUserId: candidate.id },
      stageType: 'ASSESSMENT',
      status: 'IN_PROGRESS',
    },
  });

  if (!assessmentLevel) {
    throw new Error(`Candidate ${candidate.id} is not in ASSESSMENT stage or has no IN_PROGRESS level`);
  }

  const result = await initializeAssessment({
    candidateId: candidate.id,
    prisma,
    fastify,
    organizationId: bulkAction.organizationId,
    options: {
      sendInvitation,
      ...(!useJobAssessment && overrideAssessmentId ? { assessmentIdOverride: overrideAssessmentId } : {}),
    },
  });

  if (!result.success) {
    throw new Error(result.message || 'Failed to add candidate to assessment');
  }

  return result;
}
