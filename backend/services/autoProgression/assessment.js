import { createAssessmentAttempt, updateAttemptCreation, completeAttemptWithFailure } from "../utils/attemptService.js";
import { makeCodexRequest } from "../../routers/codex/codex-request.js";

/**
 * Initialize an assessment for a candidate
 * Sends assessment invitation via Codex API
 * @param {Object} params - Parameters for assessment initialization
 * @param {number|string} params.candidateId - The ID of the candidate
 * @param {Object} params.prisma - Prisma database client instance
 * @param {Object} params.fastify - Fastify instance for API requests
 * @param {number} params.organizationId - Organization ID
 * @param {number} [params.userId] - User ID initiating the assessment (optional)
 * @param {Object} [params.options={}] - Additional options (reserved for future use)
 * @returns {Promise<Object>} Assessment initialization result
 * @throws {Error} When validation fails or assessment initialization fails
 */
export async function initializeAssessment({ candidateId, prisma, fastify, organizationId, userId = null, options = {} }) {
  try {
    // Validate candidate ID
    if (!candidateId || isNaN(Number(candidateId))) {
      const error = new Error('Invalid candidate ID provided');
      error.statusCode = 400;
      throw error;
    }

    // Validate organization ID
    if (!organizationId) {
      const error = new Error('Organization ID is required');
      error.statusCode = 400;
      throw error;
    }

    const endpoint = "candidates/add-candidate";
    const numericCandidateId = Number(candidateId);

    // Fetch candidate details
    const candidate = await prisma.jobUser.findUnique({
      where: { id: numericCandidateId },
      select: {
        email: true,
        jobId: true,
      },
    });

    if (!candidate) {
      const error = new Error(`Candidate not found: ${candidateId}`);
      error.statusCode = 404;
      throw error;
    }

    if (!candidate.email) {
      const error = new Error(`Candidate email not found: ${candidateId}`);
      error.statusCode = 400;
      throw error;
    }

    // Fetch assessment settings for the job
    const assessmentJobSetting = await prisma.jobSettings.findFirst({
      where: {
        jobId: candidate.jobId,
        settingType: "ASSESSMENT",
      },
      select: {
        metadata: true,
      },
    });

    if (!assessmentJobSetting || !assessmentJobSetting.metadata?.assessment_id) {
      const error = new Error("Assessment not found for this job. Please configure an assessment in JobSettings with settingType='ASSESSMENT' and metadata.assessment_id.");
      error.statusCode = 404;
      throw error;
    }

    const assessmentId = assessmentJobSetting.metadata.assessment_id;
    console.log(`[ASSESSMENT] Initializing assessment ${assessmentId} for candidate ${candidateId}`);

    // Create assessment attempt using generic service
    const newLevelAttempt = await createAssessmentAttempt(prisma, {
      candidateId: candidateId.toString(),
      jobId: candidate.jobId,
      organizationId,
      stageType: 'ASSESSMENT',
      assessmentId,
      candidateEmail: candidate.email,
      assessmentDetails: assessmentJobSetting.metadata,
      endpoint
    });

    // Prepare request body for Codex API
    const bodyData = {
      email: candidate.email,
      assessment_id: assessmentId,
      metadata: {
        jobId: candidate.jobId,
        candidateId: numericCandidateId,
        organizationId: organizationId,
        assessmentId: assessmentId,
        attemptId: newLevelAttempt.id
      }
    };

    try {
      // Make request to Codex API (pass prisma as fallback for auto-progression context)
      const data = await makeCodexRequest(
        fastify,
        endpoint,
        organizationId,
        userId,
        "POST",
        bodyData,
        "form",
        prisma
      );

      // Check if Codex API returned an error
      if (data && (data.status === false || data.error || data.statusCode >= 400)) {
        const failureSummary = "We are unable to send the assessment at this time. We are working on fixing it soon.";
        await completeAttemptWithFailure(prisma, newLevelAttempt.id, new Error(data.error || 'Unknown error'), failureSummary);

        return {
          success: false,
          message: failureSummary,
          attemptId: newLevelAttempt.id,
          candidateId: numericCandidateId,
          assessmentId: assessmentId,
          attemptStatus: 'FAILED',
          error: data.error
        };
      }

      // Handle successful response
      if (data?.candidate_details?.[0]?.id) {
        await prisma.jobUser.update({
          where: { id: numericCandidateId },
          data: { assessmentCandidateId: data.candidate_details[0].id },
        });

        const successSummary = `Assessment invitation sent successfully. Candidate has been registered for assessment.`;
        await updateAttemptCreation(prisma, newLevelAttempt.id, data, successSummary);

        return {
          success: true,
          message: "Assessment invitation sent successfully",
          attemptId: newLevelAttempt.id,
          candidateId: numericCandidateId,
          assessmentId: assessmentId,
          attemptStatus: 'COMPLETED',
          codexCandidateId: data.candidate_details[0].id
        };
      } else {
        // Unexpected response format - still mark as success but with warning
        const warningSummary = "Assessment sent but response format was unexpected. Manual verification may be required.";
        await updateAttemptCreation(prisma, newLevelAttempt.id, data, warningSummary);

        return {
          success: true,
          message: warningSummary,
          attemptId: newLevelAttempt.id,
          candidateId: numericCandidateId,
          assessmentId: assessmentId,
          attemptStatus: 'COMPLETED'
        };
      }

    } catch (apiError) {
      console.error('[ASSESSMENT] Codex API error:', apiError);
      const failureSummary = "We are unable to send the assessment at this time. We are working on fixing it soon.";
      await completeAttemptWithFailure(prisma, newLevelAttempt.id, apiError, failureSummary);

      return {
        success: false,
        message: failureSummary,
        attemptId: newLevelAttempt.id,
        candidateId: numericCandidateId,
        assessmentId: assessmentId,
        attemptStatus: 'FAILED',
        error: apiError.message
      };
    }

  } catch (error) {
    console.error('[ASSESSMENT] Initialization error:', error);

    // Handle specific error types and add appropriate status codes
    if (error.message.includes('not found')) {
      error.statusCode = error.statusCode || 404;
      throw error;
    }

    if (error.message.includes('email')) {
      error.statusCode = error.statusCode || 400;
      throw error;
    }

    if (error.message.includes('Assessment not found')) {
      error.statusCode = error.statusCode || 404;
      throw error;
    }

    if (error.message.includes('Codex')) {
      const codexError = new Error('Failed to initialize assessment with Codex');
      codexError.statusCode = 502;
      codexError.originalError = error.message;
      throw codexError;
    }

    // Generic error handling
    const genericError = new Error('Failed to initialize assessment');
    genericError.statusCode = 500;
    genericError.originalError = error.message;
    throw genericError;
  }
}
