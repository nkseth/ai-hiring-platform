/**
 * New Job Routes - Redesigned Job Creation Flow
 * 
 * This module implements a two-phase job creation process:
 * 1. Draft Creation - Create job with minimal required information
 * 2. Job Completion - Add remaining details and publish
 * 
 * Flow:
 * - POST /jobs/draft - Create draft job with basic info
 * - PUT /jobs/:id/details - Update job with complete details
 * - POST /jobs/:id/publish - Validate and publish job
 */

import {
  successCreated,
  successUpdated,
  successWithData,
  badRequestError,
  notFoundError,
  internalServerError,
  validationError,
} from '../../services/utils/responseHandler.js';

import {
  generateJobUniqueId,
  generateJobEmail,
  validateJobForPublishing,
  formatJobResponse,
} from '../../services/jobs/jobUtils.js';

import { makeCodexRequest } from '../codex/codex-request.js';

// ============================================
// ROUTE HANDLERS - New Job Creation Flow
// ============================================

export async function registerNewJobRoutes(fastify) {
  
  /**
   * POST /jobs/draft
   * Create a new job draft with minimal information
   * Auto-generates unique ID and email
   * Creates job settings if hiring flow is provided
   */
  fastify.post(
    '/jobs/draft',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { 
        title, 
        jobType, 
        location, 
        orgHiringFlowId,
        assessmentId,
        sourcingThreshold = 0,
        screeningThreshold = 0,
        assessmentThreshold = 0,
        InterviewThreshold = 0,
        sourcingAutoProgress = false,
        screeningAutoProgress = false,
        InterviewAutoProgress = false,
        assessmentAutoProgress = false,
        offerAutoProgress = false,
        hiringAutoProgress = false,
      } = request.body;
      
      try {
        const organizationId = request.user.organizationId;
        const userId = request.user.id;

        // Generate unique identifiers
        const uniqueId = generateJobUniqueId(organizationId);
        const jobEmail = generateJobEmail(uniqueId);

        // Auto-generate dates if not provided
        const currentDate = new Date();
        const oneMonthLater = new Date(currentDate);
        oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);

        // Create job draft with minimal data
        const job = await fastify.prisma.jobs.create({
          data: {
            uniqueId,
            jobEmail,
            title: title || null,
            jobType: jobType || null,
            location: location || null,
            orgHiringFlowId: orgHiringFlowId ? Number(orgHiringFlowId) : null,
            assessmentId: assessmentId ? Number(assessmentId) : null,
            joiningDate: oneMonthLater,
            expiryDate: oneMonthLater,
            stage: 'DRAFT',
            organizationId,
            createdBy: userId,
            jobLanguage: 'English', // Default
          },
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        });

        // Create job settings if hiring flow is provided
        if (orgHiringFlowId) {
          const hiringFlowStages = await fastify.prisma.hiringFlowStages.findMany({
            where: {
              orgHiringFlowId: Number(orgHiringFlowId),
            },
            orderBy: {
              stageOrder: 'asc',
            },
          });

          if (hiringFlowStages.length > 0) {
            const jobSettingsData = hiringFlowStages.map((stage) => {
              let stageMetadata = {};
              let stageAutoPassScore = 0;
              let autoStartProgress = false;

              switch (stage.stageType) {
                case 'ASSESSMENT':
                  // Assessment details will be added later when assessmentId is provided in update route
                  stageMetadata = {};
                  stageAutoPassScore = assessmentThreshold ?? 0;
                  autoStartProgress = assessmentAutoProgress ?? false;
                  break;

                case 'SOURCING':
                  stageMetadata = {};
                  stageAutoPassScore = sourcingThreshold ?? 0;
                  autoStartProgress = sourcingAutoProgress ?? false;
                  break;

                case 'SCREENING':
                  stageMetadata = {};
                  stageAutoPassScore = screeningThreshold ?? 0;
                  autoStartProgress = screeningAutoProgress ?? false;
                  break;

                case 'INTERVIEW':
                  stageMetadata = {
                    interview_type: 'technical',
                    duration: 45,
                    interviewers_required: 2,
                    interview_rounds: 1,
                    recording_enabled: false,
                    interview_questions: [],
                    evaluation_criteria: [],
                  };
                  stageAutoPassScore = InterviewThreshold ?? 0;
                  autoStartProgress = InterviewAutoProgress ?? false;
                  break;

                case 'OFFER':
                  stageMetadata = {};
                  stageAutoPassScore = 0;
                  autoStartProgress = offerAutoProgress ?? false;
                  break;

                case 'HIRING':
                  stageMetadata = {};
                  stageAutoPassScore = 0;
                  autoStartProgress = hiringAutoProgress ?? false;
                  break;

                default:
                  stageMetadata = {};
                  stageAutoPassScore = 0;
                  autoStartProgress = false;
              }

              return {
                jobId: job.id,
                settingType: stage.stageType,
                metadata: stageMetadata,
                autoPassScore: stageAutoPassScore,
                autoStartProgress: autoStartProgress,
              };
            });

            await fastify.prisma.jobSettings.createMany({
              data: jobSettingsData,
              skipDuplicates: true,
            });
          }
        }

        const formattedJob = formatJobResponse(job);

        return successCreated(reply, formattedJob, 'Job draft created successfully. Complete the details and publish when ready.');
      } catch (err) {
        console.error('Error creating job draft:', err);
        
        if (err.message && err.message.includes('Assessment details are required')) {
          return badRequestError(reply, err.message);
        }
        
        if (err.code === 'P2002') {
          return badRequestError(reply, 'Failed to generate unique job identifier. Please try again.');
        }
        
        return internalServerError(reply, 'Failed to create job draft. Please try again later.');
      }
    }
  );

  /**
   * PUT /jobs/:id/details
   * Update job draft with complete details
   * Can be called multiple times before publishing
   * Also allows updating job settings
   */
  fastify.put(
    '/jobs/:id/details',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { id } = request.params;
      const organizationId = request.user.organizationId;
      const updateData = { ...request.body };
      
      console.log('Update data:', updateData);
      
      // Extract jobSettings from updateData for separate processing
      const jobSettings = updateData.jobSettings;
      delete updateData.jobSettings;
      
      // Convert date strings to Date objects if present
      if (updateData.joiningDate) {
        updateData.joiningDate = new Date(updateData.joiningDate);
      }
      if (updateData.expiryDate) {
        updateData.expiryDate = new Date(updateData.expiryDate);
      }

      // Handle orgHiringFlowId
      if (updateData.hasOwnProperty('orgHiringFlowId')) {
        updateData.orgHiringFlowId = updateData.orgHiringFlowId 
          ? Number(updateData.orgHiringFlowId) 
          : null;
      }

      // Handle assessmentId
      if (updateData.hasOwnProperty('assessmentId')) {
        updateData.assessmentId = updateData.assessmentId 
          ? Number(updateData.assessmentId) 
          : null;
      }

      try {
        // Fetch assessment details if assessmentId is being updated
        let assessmentDetails = null;
        if (updateData.assessmentId) {
          const endpoint = `assessments/${updateData.assessmentId}/details`;
          const assessmentResponse = await makeCodexRequest(
            fastify,
            endpoint,
            organizationId
          );
          assessmentDetails = assessmentResponse?.assessment || null;
        }

        // Check if job exists and is in DRAFT stage
        const existingJob = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(id),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });

        if (!existingJob) {
          return notFoundError(reply, 'Job not found or you do not have permission to update it.');
        }

        if (existingJob.stage !== 'DRAFT') {
          return badRequestError(
            reply, 
            `Cannot update job details. Job is already ${existingJob.stage}. Only DRAFT jobs can be updated.`
          );
        }

        // Update the job
        const updatedJob = await fastify.prisma.jobs.update({
          where: { 
            id: Number(id),
          },
          data: updateData,
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            OrgHiringFlow: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        });

        // Handle job settings updates if provided
        if (jobSettings && Array.isArray(jobSettings) && jobSettings.length > 0) {
          console.log('Updating job settings:', jobSettings);
          
          for (const setting of jobSettings) {
            const { settingType, autoStartProgress, autoPassScore } = setting;
            
            if (!settingType) continue;
            
            // Find existing setting by settingType
            const existingSetting = await fastify.prisma.jobSettings.findFirst({
              where: {
                jobId: Number(id),
                settingType: settingType,
              },
            });

            if (existingSetting) {
              const updates = {};
              
              if (autoStartProgress !== undefined) {
                updates.autoStartProgress = autoStartProgress;
              }
              if (autoPassScore !== undefined) {
                updates.autoPassScore = autoPassScore;
              }

              if (Object.keys(updates).length > 0) {
                await fastify.prisma.jobSettings.update({
                  where: {
                    id: existingSetting.id,
                  },
                  data: updates,
                });
              }
            }
          }
        }

        // Update ASSESSMENT job setting with assessment details if assessmentId is provided
        if (assessmentDetails) {
          const assessmentSetting = await fastify.prisma.jobSettings.findFirst({
            where: {
              jobId: Number(id),
              settingType: 'ASSESSMENT',
            },
          });

          if (assessmentSetting) {
            await fastify.prisma.jobSettings.update({
              where: {
                id: assessmentSetting.id,
              },
              data: {
                metadata: {
                  assessment_id: assessmentDetails.assessment_id,
                  assessment_name: assessmentDetails.assessment_name,
                  assessment_type: assessmentDetails.assessment_type,
                  assessment_min_percentage: assessmentDetails.assessment_min_percentage,
                  assessment_duration: assessmentDetails.assessment_duration,
                  assessment_start_time: assessmentDetails.assessment_start_time,
                  assessment_end_time: assessmentDetails.assessment_end_time,
                  is_proctored: assessmentDetails.is_proctored,
                  instructions: assessmentDetails.instructions,
                  assessment_status: assessmentDetails.assessment_status,
                  hex_token: assessmentDetails.hex_token,
                  question_set: assessmentDetails.question_set,
                  allowed_lang: assessmentDetails.allowed_lang,
                  created_by: assessmentDetails.created_by,
                  is_active: assessmentDetails.is_active,
                  organization: assessmentDetails.organization,
                  parent: assessmentDetails.parent,
                  child_assessment: assessmentDetails.child_assessment,
                },
              },
            });
          }
        }

        const formattedJob = formatJobResponse(updatedJob);

        return successUpdated(reply, formattedJob, 'Job details updated successfully.');
      } catch (err) {
        console.error('Error updating job details:', err);
        
        if (err.code === 'P2025') {
          return notFoundError(reply, 'Job not found.');
        }

        return internalServerError(reply, 'Failed to update job details. Please try again later.');
      }
    }
  );

  /**
   * POST /jobs/:id/publish
   * Validate and publish a job draft
   * Only checks if all required fields are present and updates status to PUBLISHED
   */
  fastify.post(
    '/jobs/:id/publish',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      try {
        // Fetch the job
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(id),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
          include: {
            OrgHiringFlow: {
              include: {
                hiringFlowStages: {
                  include: {
                    
                  },
                  orderBy: {
                    stageOrder: 'asc',
                  },
                },
              },
            },
          },
        });

        if (!job) {
          return notFoundError(reply, 'Job not found or you do not have permission to publish it.');
        }

        if (job.stage !== 'DRAFT') {
          return badRequestError(reply, `Job is already ${job.stage}. Only DRAFT jobs can be published.`);
        }

        // Validate required fields
        const validation = validateJobForPublishing(job);
        if (!validation.isValid) {
          return validationError(
            reply,
            'Job cannot be published. Please complete all required fields.',
            validation.missingFields.map(field => ({
              field,
              message: `${field} is required`,
            }))
          );
        }

        // Check if ASSESSMENT stage exists in hiring flow
        const hasAssessmentStage = job.OrgHiringFlow?.hiringFlowStages?.some(
          stage => stage.stageType === 'ASSESSMENT'
        );

        // If ASSESSMENT stage exists, verify assessment is configured
        if (hasAssessmentStage && !job.assessmentId) {
          return badRequestError(
            reply,
            'Cannot publish job. Assessment stage is configured in the hiring flow but no assessment is selected. Please select an assessment before publishing.'
          );
        }

        // If ASSESSMENT stage exists and assessmentId is set, ensure JobSettings.metadata.assessment_id
        // is populated — it may be missing if the update route was never called with assessmentId.
        if (hasAssessmentStage && job.assessmentId) {
          const assessmentSetting = await fastify.prisma.jobSettings.findFirst({
            where: { jobId: Number(id), settingType: 'ASSESSMENT' },
          });

          if (assessmentSetting && !assessmentSetting.metadata?.assessment_id) {
            // metadata.assessment_id is missing — attempt to fetch from Codex and repair it
            try {
              const endpoint = `assessments/${job.assessmentId}/details`;
              const assessmentResponse = await makeCodexRequest(fastify, endpoint, organizationId);
              const assessmentDetails = assessmentResponse?.assessment || null;

              if (assessmentDetails?.assessment_id) {
                await fastify.prisma.jobSettings.update({
                  where: { id: assessmentSetting.id },
                  data: {
                    metadata: {
                      assessment_id: assessmentDetails.assessment_id,
                      assessment_name: assessmentDetails.assessment_name,
                      assessment_type: assessmentDetails.assessment_type,
                      assessment_min_percentage: assessmentDetails.assessment_min_percentage,
                      assessment_duration: assessmentDetails.assessment_duration,
                      assessment_start_time: assessmentDetails.assessment_start_time,
                      assessment_end_time: assessmentDetails.assessment_end_time,
                      is_proctored: assessmentDetails.is_proctored,
                      instructions: assessmentDetails.instructions,
                      assessment_status: assessmentDetails.assessment_status,
                      hex_token: assessmentDetails.hex_token,
                      question_set: assessmentDetails.question_set,
                      allowed_lang: assessmentDetails.allowed_lang,
                      created_by: assessmentDetails.created_by,
                      is_active: assessmentDetails.is_active,
                      organization: assessmentDetails.organization,
                      parent: assessmentDetails.parent,
                      child_assessment: assessmentDetails.child_assessment,
                    },
                  },
                });
                console.log(`[PUBLISH] Repaired ASSESSMENT JobSettings.metadata.assessment_id for job ${id}`);
              } else {
                // Codex did not return assessment details — block publish to prevent broken auto-progression
                return badRequestError(
                  reply,
                  'Cannot publish job. Failed to retrieve assessment details from Codex. Please verify the assessment ID and try again.'
                );
              }
            } catch (codexErr) {
              console.error(`[PUBLISH] Failed to repair ASSESSMENT metadata for job ${id}:`, codexErr.message);
              return badRequestError(
                reply,
                'Cannot publish job. Could not validate assessment configuration. Please update the job with a valid assessment and try again.'
              );
            }
          }
        }

        // Update job stage to PUBLISHED only
        const publishedJob = await fastify.prisma.jobs.update({
          where: { id: Number(id) },
          data: { 
            stage: 'PUBLISHED',
            updatedAt: new Date(),
          },
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            OrgHiringFlow: {
              select: {
                id: true,
                name: true,
                description: true,
                hiringFlowStages: {
                  include: {
                    
                  },
                  orderBy: {
                    stageOrder: 'asc',
                  },
                },
              },
            },
            jobSettings: {
              orderBy: {
                settingType: 'asc',
              },
            },
          },
        });

        const formattedJob = formatJobResponse(publishedJob);

        return successUpdated(
          reply, 
          formattedJob, 
          'Job published successfully! Candidates can now apply.'
        );
      } catch (err) {
        console.error('Error publishing job:', err);
        
        if (err.code === 'P2025') {
          return notFoundError(reply, 'Job not found.');
        }

        return internalServerError(reply, 'Failed to publish job. Please try again later.');
      }
    }
  );

  /**
   * GET /jobs/:id/completion-status
   * Get job draft completion status
   * Useful for showing progress to users
   */
  fastify.get(
    '/jobs/:id/completion-status',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      try {
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(id),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
          include: {
            OrgHiringFlow: {
              include: {
                hiringFlowStages: {
                  orderBy: {
                    stageOrder: 'asc',
                  },
                },
              },
            },
          },
        });

        if (!job) {
          return notFoundError(reply, 'Job not found.');
        }

        const validation = validateJobForPublishing(job);

        return successWithData(reply, {
          canPublish: validation.isValid,
          missingFields: validation.missingFields,
        });
      } catch (err) {
        console.error('Error fetching job completion status:', err);
        return internalServerError(reply, 'Failed to fetch job status.');
      }
    }
  );
}

// Export as named export
export default registerNewJobRoutes;
