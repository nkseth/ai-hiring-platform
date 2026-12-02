import { initializeScreeningCall } from "./screening.js";
import { initializeAssessment} from "./assessment.js";
import { initializeInterview } from "./interview.js";
/**
 * Auto-progression orchestrator
 * Handles automatic progression between different hiring stages
 * @param {Object} params - Auto-progression parameters
 * @param {string} params.stageType - Type of stage (SOURCING, ASSESSMENT, SCREENING, INTERVIEW)
 * @param {number} params.candidateId - Candidate ID
 * @param {Object} params.prisma - Prisma client instance
 * @param {Object} params.fastify - Fastify instance for API requests
 * @param {Object} [params.options={}] - Additional options for stage initialization
 * @returns {Promise<Object>} Auto-progression result
 */
const autoProgression = async ({ stageType, candidateId, prisma, fastify, options = {} }) => {
    console.log(`[AUTO PROGRESSION] Initiating ${stageType} for candidate ${candidateId}`);
    
    try {
        switch (stageType) {
            case "SOURCING": {
                // Auto-initiate sourcing process (e.g., trigger resume analysis)
                console.log(`[AUTO PROGRESSION] SOURCING auto-initiation for candidate ${candidateId}`);
                // SOURCING auto-initiation is not yet implemented — report as not-started
                return {
                    success: false,
                    message: `SOURCING auto-progression is not yet implemented for candidate ${candidateId}`,
                    stageType: "SOURCING",
                    candidateId
                };
            }

            case "ASSESSMENT": {
                // Auto-initiate assessment (e.g., send assessment invitation)
                console.log(`[AUTO PROGRESSION] ASSESSMENT auto-initiation for candidate ${candidateId}`);
                const assessmentResult = await initializeAssessment({ 
                    candidateId, 
                    prisma, 
                    fastify,
                    organizationId: options.organizationId,
                    options 
                });
                return {
                    success: assessmentResult.success ?? true,
                    message: assessmentResult.message || `ASSESSMENT auto-progression initiated for candidate ${candidateId}`,
                    stageType: "ASSESSMENT",
                    candidateId,
                    result: assessmentResult
                };
            }

            case "SCREENING": {
                // Auto-initiate screening call
                console.log(`[AUTO PROGRESSION] SCREENING auto-initiation for candidate ${candidateId}`);
                const screeningResult = await initializeScreeningCall({ candidateId, prisma, options });
                return {
                    success: screeningResult.success ?? true,
                    message: screeningResult.message || `SCREENING call auto-progression initiated for candidate ${candidateId}`,
                    stageType: "SCREENING",
                    candidateId,
                    result: screeningResult
                };
            }

            case "INTERVIEW": {
                // Auto-initiate interview scheduling
                console.log(`[AUTO PROGRESSION] INTERVIEW auto-initiation for candidate ${candidateId}`);
                const interviewResult = await initializeInterview({ 
                    candidateId, 
                    prisma, 
                    fastify,
                    organizationId: options.organizationId,
                    jobId: options.jobId,
                    options 
                });
                return {
                    success: interviewResult.success ?? true,
                    message: interviewResult.message || `INTERVIEW auto-progression initiated for candidate ${candidateId}`,
                    stageType: "INTERVIEW",
                    candidateId,
                    result: interviewResult
                };
            }

            default: {
                console.warn(`[AUTO PROGRESSION] Unsupported stage type for auto-progression: ${stageType}`);
                return {
                    success: false,
                    message: `Auto-progression not supported for stage type: ${stageType}`,
                    stageType,
                    candidateId
                };
            }
        }
    } catch (error) {
        console.error(`[AUTO PROGRESSION ERROR] Failed to auto-progress ${stageType} for candidate ${candidateId}:`, error);
        return {
            success: false,
            message: `Auto-progression failed for ${stageType}: ${error.message}`,
            stageType,
            candidateId,
            error: error.message
        };
    }
};

export default autoProgression;