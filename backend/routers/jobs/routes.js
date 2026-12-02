import crypto from "crypto";
import {
  createJobSchema,
  getJobsSchema,
  getJobByIdSchema,
  updateJobSchema,
  deleteJobSchema,
  generateJobDescriptionSchema,
  closeJobSchema,
  generateJobDescriptionSchemaMarkdown,
} from "./schema.js";
import { generateAiResponseMarkdown } from "../../services/ai/aiService.js";
import { makeCodexRequest } from "../codex/codex-request.js";
import { sendJobClosureEmail } from "../../services/communication/emails/triggers/jobClosure.js";
import { sendJobDeletionEmail } from "../../services/communication/emails/triggers/jobDeletion.js";
import { uploadSingleFile } from "../../services/integration/uploadService.js";
import { checkRedisHealth } from "../../lib/redis/connectionManager.js";
import { addResumeProcessingJob } from "../../scripts/bullQueueService.js";
import { Readable } from "stream";
import {
  successUpdated,
  notFoundError,
  conflictError,
  internalServerError,
} from "../../services/utils/responseHandler.js";
import registerNewJobRoutes from "./newJobRoutes.js";
import registerQuestionnaireRoutes from "./questionnaireRoutes.js";
import registerJobRequestRoutes from "./jobRequestRoutes.js";

async function jobRoutes(fastify, options) {

  // ============================================
  // NEW JOB CREATION ROUTES (V2)
  // ============================================
  await registerNewJobRoutes(fastify);

  // ============================================
  // JOB QUESTIONNAIRE ROUTES
  // ============================================
  await registerQuestionnaireRoutes(fastify);

  // ============================================
  // JOB REQUEST ROUTES (Request/Approval System)
  // ============================================
  await registerJobRequestRoutes(fastify);

  // ============================================
  // LEGACY ROUTES (DEPRECATED)
  // ============================================  // Create a new job
  // DEPRECATED: This endpoint is deprecated. Use POST /jobs/draft, PUT /jobs/:id/details, and POST /jobs/:id/publish instead.
  // This endpoint will be removed in a future version.
  fastify.post(
    "/jobs",
    {
      schema: createJobSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],
    },
    async (request, reply) => {
      // Add deprecation warning header
      reply.header('X-API-Deprecated', 'true');
      reply.header('X-API-Deprecation-Message', 'This endpoint is deprecated. Use the new job creation workflow: POST /jobs/draft, PUT /jobs/:id/details, POST /jobs/:id/publish');
      reply.header('X-API-Migration-Guide', 'https://hireflow.example.com/job-creation-v2');

      const {
        title,
        description,
        location,
        salaryMax,
        salaryMin,
        skills,
        maxEducation,
        joiningDate,
        expiryDate,
        totalOpening,
        jobType,
        jobCategory,
        jobIndustry,
        jobLanguage,
        orgHiringFlowId, // Add the new field
        assessmentId,
        sourcingThreshold,
        screeningThreshold,
        assessmentThreshold,
        InterviewThreshold,
        sourcingAutoProgress,
        screeningAutoProgress,
        InterviewAutoProgress,
        assessmentAutoProgress,
        offerAutoProgress,
        hiringAutoProgress,
      } = request.body;
      console.log(request.body);
      try {
        const organizationId = request.user.organizationId;

        // Create the job first
        const job = await fastify.prisma.jobs.create({
          data: {
            title,
            description,
            location,
            salaryMax,
            salaryMin,
            skills,
            maxEducation,
            stage: "PUBLISHED",
            joiningDate: new Date(joiningDate),
            expiryDate: new Date(expiryDate),
            totalOpening,
            jobType,
            createdBy: request.user.id,
            organizationId,
            jobCategory,
            jobIndustry,
            jobLanguage,
            orgHiringFlowId: orgHiringFlowId ? Number(orgHiringFlowId) : null,
            assessmentId,
          },
        });

        // Fetch assessment details if assessmentId is provided
        let assessmentDetails = null;
        if (assessmentId) {
          const endpoint = `assessments/${assessmentId}/details`;
          const assessmentResponse = await makeCodexRequest(
            fastify,
            endpoint,
            organizationId
          );
          assessmentDetails = assessmentResponse?.assessment || null;
        }

        // If orgHiringFlowId is provided, create JobSettings for each stage
        if (orgHiringFlowId) {
          // Fetch all hiring flow stages for the given orgHiringFlowId
          const hiringFlowStages =
            await fastify.prisma.hiringFlowStages.findMany({
              where: {
                orgHiringFlowId: Number(orgHiringFlowId),
              },
              orderBy: {
                stageOrder: "asc",
              },
            });

          // Create JobSettings for each stage
          if (hiringFlowStages.length > 0) {
            const jobSettingsData = hiringFlowStages.map((stage) => {
              // Define stage-specific metadata and auto pass scores
              let stageMetadata = {};
              let stageAutoPassScore = 0;
              let autoStartProgress = false;

              switch (stage.stageType) {
                case "ASSESSMENT":
                  // Check if assessmentDetails is available when ASSESSMENT stage is present
                  if (!assessmentDetails) {
                    return reply.status(400).send({
                      error: true,
                      message: "Assessment details are required for ASSESSMENT stage but could not be retrieved. Please verify the assessment ID and try again."
                    });
                  }

                  stageMetadata = {
                    assessment_id: assessmentDetails.assessment_id,
                    assessment_name: assessmentDetails.assessment_name,
                    assessment_type: assessmentDetails.assessment_type,
                    assessment_min_percentage:
                      assessmentDetails.assessment_min_percentage,
                    assessment_duration: assessmentDetails.assessment_duration,
                    assessment_start_time:
                      assessmentDetails.assessment_start_time,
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
                  };
                  stageAutoPassScore = assessmentThreshold ?? 0;
                  autoStartProgress = assessmentAutoProgress ?? false;
                  break;

                case "SOURCING":
                  stageMetadata = {};
                  stageAutoPassScore = sourcingThreshold ?? 0;
                  autoStartProgress = sourcingAutoProgress ?? false;
                  break;

                case "SCREENING":
                  stageMetadata = {};
                  stageAutoPassScore = screeningThreshold ?? 0;
                  autoStartProgress = screeningAutoProgress ?? false;
                  break;

                case "INTERVIEW":
                  stageMetadata = {
                    interview_type: "technical", // technical, behavioral, cultural
                    duration: 45, // minutes
                    interviewers_required: 2,
                    interview_rounds: 1,
                    recording_enabled: false,
                    interview_questions: [],
                    evaluation_criteria: [],
                  };
                  stageAutoPassScore = InterviewThreshold ?? 0;
                  autoStartProgress = InterviewAutoProgress ?? false;
                  break;

                case "OFFER":
                  stageMetadata = {};
                  stageAutoPassScore = 0; // Manual process
                  autoStartProgress = offerAutoProgress ?? false;
                  break;

                case "HIRING":
                  stageMetadata = {};
                  stageAutoPassScore = 0; // Manual process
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
              skipDuplicates: true, // In case there are duplicate stage types
            });
          }
        }

        return reply.status(201).send(job);
      } catch (err) {
        console.error(err);

        // Handle specific error types with appropriate messages
        if (err instanceof TypeError && err.message.includes('Cannot read properties of null')) {
          return reply.status(400).send({
            error: true,
            message: "Missing required data for job creation. Please verify all required fields and try again."
          });
        }

        // Handle database/Prisma errors
        if (err.code === 'P2002') {
          return reply.status(400).send({
            error: true,
            message: "A job with similar details already exists."
          });
        }

        return reply.status(500).send({
          error: true,
          message: "Failed to create job. Please try again later."
        });
      }
    }
  );

  fastify.put(
    "/job/:id/settings",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],
    },
    async (request, reply) => {
      const { id } = request.params;
      const {
        sourcingThreshold,
        screeningThreshold,
        assessmentThreshold,
        InterviewThreshold,
        sourcingAutoProgress,
        screeningAutoProgress,
        InterviewAutoProgress,
        assessmentAutoProgress,
        offerAutoProgress,
        hiringAutoProgress,
      } = request.body;

      try {
        const organizationId = request.user.organizationId;
        const jobId = Number(id);

        // Verify the job exists and belongs to the organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: jobId,
            organizationId: organizationId,
          },
        });

        if (!job) {
          return notFoundError(reply, "Job not found");
        }

        // Get all existing job settings for this job
        const existingSettings = await fastify.prisma.jobSettings.findMany({
          where: {
            jobId: jobId,
          },
        });

        if (existingSettings.length === 0) {
          return notFoundError(reply, "Job settings not found");
        }

        // Prepare updates for each stage type
        const updatePromises = [];

        for (const setting of existingSettings) {
          let updateData = {};

          switch (setting.settingType) {
            case "SOURCING":
              if (sourcingThreshold !== undefined) {
                updateData.autoPassScore = sourcingThreshold;
              }
              if (sourcingAutoProgress !== undefined) {
                updateData.autoStartProgress = sourcingAutoProgress;
              }
              break;

            case "SCREENING":
              if (screeningThreshold !== undefined) {
                updateData.autoPassScore = screeningThreshold;
              }
              if (screeningAutoProgress !== undefined) {
                updateData.autoStartProgress = screeningAutoProgress;
              }
              break;

            case "ASSESSMENT":
              if (assessmentThreshold !== undefined) {
                updateData.autoPassScore = assessmentThreshold;
              }
              if (assessmentAutoProgress !== undefined) {
                updateData.autoStartProgress = assessmentAutoProgress;
              }
              break;

            case "INTERVIEW":
              if (InterviewThreshold !== undefined) {
                updateData.autoPassScore = InterviewThreshold;
              }
              if (InterviewAutoProgress !== undefined) {
                updateData.autoStartProgress = InterviewAutoProgress;
              }
              break;

            case "OFFER":
              if (offerAutoProgress !== undefined) {
                updateData.autoStartProgress = offerAutoProgress;
              }
              break;

            case "HIRING":
              if (hiringAutoProgress !== undefined) {
                updateData.autoStartProgress = hiringAutoProgress;
              }
              break;
          }

          // Only update if there are changes
          if (Object.keys(updateData).length > 0) {
            updatePromises.push(
              fastify.prisma.jobSettings.update({
                where: {
                  id: setting.id,
                },
                data: updateData,
              })
            );
          }
        }

        // Execute all updates
        if (updatePromises.length > 0) {
          await Promise.all(updatePromises);
        }

        // Fetch updated settings to return
        const updatedSettings = await fastify.prisma.jobSettings.findMany({
          where: {
            jobId: jobId,
          },
          orderBy: {
            settingType: "asc",
          },
        });

        return successUpdated(reply, updatedSettings, `job setting updated successfully`);
      } catch (err) {
        console.error(err);

        // Handle database/Prisma errors
        if (err.code === "P2025") {
          return conflictError(reply, "Job setting duplicate conflict");
        }

        return internalServerError(reply, "Failed to update job settings");
      }
    }
  );

  // Get jobs with pagination and role-based access
  fastify.get(
    "/jobs",
    {

      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'read'),
      ],
    },
    async (request, reply) => {
      const {
        page = 1,
        pageSize = 10,
        search = "",
        status,
        orgHiringFlowId,
        location,
        jobType,
        jobCategory,
        expiryDateFrom,
        expiryDateTo,
        sortBy = "createdAt",
        sortOrder = "desc",
      } = request.query;
      console.log(request.query);
      const organizationId = request.user.organizationId;
      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const take = parseInt(pageSize);
      const userRoles = request.userRoles || {};

      // Build the where clause with search functionality
      const whereClause = {
        organizationId: Number(organizationId),
        deletedAt: null, // Exclude soft deleted records
      };

      // Add status filter if provided and not 'ALL'
      if (status && status !== "ALL") {
        whereClause.stage = status;
      }

      // Add hiring flow filter if provided
      if (orgHiringFlowId) {
        whereClause.orgHiringFlowId = Number(orgHiringFlowId);
      }

      // Add location filter if provided
      if (location && location.trim() !== "") {
        whereClause.location = {
          contains: location.trim(),
          mode: "insensitive",
        };
      }

      // Add job type filter if provided
      if (jobType && jobType.trim() !== "") {
        whereClause.jobType = {
          contains: jobType.trim(),
          mode: "insensitive",
        };
      }

      // Add job category filter if provided
      if (jobCategory && jobCategory.trim() !== "") {
        whereClause.jobCategory = {
          contains: jobCategory.trim(),
          mode: "insensitive",
        };
      }

      // Add expiry date range filter if provided
      if (expiryDateFrom || expiryDateTo) {
        const expiryDateFilter = {};

        if (expiryDateFrom) {
          expiryDateFilter.gte = new Date(expiryDateFrom);
        }

        if (expiryDateTo) {
          expiryDateFilter.lte = new Date(expiryDateTo);
        }

        whereClause.expiryDate = expiryDateFilter;
      }

      // Add search condition if search parameter is provided
      // Fixed: Removed skills from search as it's a JSON field and doesn't support contains
      if (search && search.trim() !== "") {
        whereClause.OR = [
          { title: { contains: search, mode: "insensitive" } },
          // { description: { contains: search, mode: "insensitive" } },
          // { location: { contains: search, mode: "insensitive" } },
          // { jobCategory: { contains: search, mode: "insensitive" } },
          // { jobIndustry: { contains: search, mode: "insensitive" } },
          // { jobType: { contains: search, mode: "insensitive" } },
        ];
      }

      // Restrict jobs based on RBAC data scope (falls back to legacy roles)
      const jobScope = fastify.getDataScope ? await fastify.getDataScope(request, 'jobs') : null;
      if (jobScope === 'own') {
        // Wrap existing OR (search) into AND, then add scope filter
        if (whereClause.OR) {
          const searchCondition = { OR: whereClause.OR };
          delete whereClause.OR;
          whereClause.AND = [
            ...(whereClause.AND || []),
            searchCondition,
            { OR: [{ createdBy: request.user.id }, { assignedTo: request.user.id }] }
          ];
        } else {
          whereClause.OR = [
            { createdBy: request.user.id },
            { assignedTo: request.user.id }
          ];
        }
      } else if (jobScope !== 'all') {
        // Legacy fallback when RBAC is not yet active
        if (!userRoles.isCreator && !userRoles.isMaintainer) {
          whereClause.createdBy = request.user.id;
        }
      }

      try {
        // Get jobs with pagination
        const [jobs, total] = await Promise.all([
          fastify.prisma.jobs.findMany({
            skip,
            take,
            where: whereClause,
            include: {
              OrgHiringFlow: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                  hiringFlowStages: {
                    include: {
                      
                    },
                    orderBy: {
                      stageOrder: "asc",
                    },
                  },
                },
              },
              creator: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
            orderBy: {
              [sortBy]: sortOrder,
            },
          }),
          fastify.prisma.jobs.count({
            where: whereClause,
          }),
        ]);

        // Get candidate counts for each job
        const jobIds = jobs.map((job) => job.id);
        const candidateCounts =
          jobIds.length > 0
            ? await fastify.prisma.jobUser.groupBy({
              by: ["jobId"],
              where: {
                jobId: {
                  in: jobIds,
                },
              },
              _count: {
                _all: true,
              },
            })
            : [];

        // Create a map of job ID to candidate count
        const candidateCountMap = {};
        candidateCounts.forEach((count) => {
          candidateCountMap[count.jobId] = count._count._all;
        });

        // Add candidate count to each job and format the response
        const jobsWithCandidateCount = jobs.map((job) => ({
          ...job,
          candidateCount: candidateCountMap[job.id] || 0,
          // Parse skills JSON for better frontend handling (handles both Array and { skills: Array } JSONB shapes)
          skills: Array.isArray(job.skills) ? job.skills : Array.isArray(job.skills?.skills) ? job.skills.skills : [],
          // Format dates
          joiningDate: job.joiningDate?.toISOString()?.split("T")[0],
          expiryDate: job.expiryDate?.toISOString()?.split("T")[0],
          createdAt: job.createdAt?.toISOString(),
          updatedAt: job.updatedAt?.toISOString(),
        }));

        return reply.send({
          jobs: jobsWithCandidateCount,
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          totalPages: Math.ceil(total / pageSize),
        });
      } catch (err) {
        console.error("Error fetching jobs:", err);

        // Handle specific error types
        if (err instanceof TypeError && err.message.includes('Cannot read properties of null')) {
          return reply.status(400).send({
            error: true,
            message: "Invalid data structure encountered while fetching jobs."
          });
        }

        return reply.status(500).send({
          error: true,
          message: "Failed to fetch jobs. Please try again later.",
        });
      }
    }
  );

  // Get a single job by ID
  fastify.get(
    "/jobs/:id",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'read'),
      ],
    },
    async (request, reply) => {
      const { id } = request.params;
      const organizationId = request.user.organizationId;
      try {
        const job = await fastify.prisma.jobs.findUnique({
          where: {
            id: Number(id),
            organizationId: Number(organizationId),
            deletedAt: null, // Exclude soft deleted jobs
          },
          include: {
            OrgHiringFlow: {
              select: {
                id: true,
                name: true,
                description: true,
                hiringFlowStages: {
                  include: {
                    
                  },
                  orderBy: {
                    stageOrder: "asc",
                  },
                },
              },
            },
            jobSettings: {
              orderBy: {
                settingType: "asc",
              },
            },
          },
        });
        if (!job) {
          return notFoundError(reply, "Job not found");
        }
        return reply.send(job);
      } catch (err) {
        console.error(err);

        // Handle specific error types
        if (err instanceof TypeError && err.message.includes('Cannot read properties of null')) {
          return reply.status(400).send({
            error: true,
            message: "Invalid data structure encountered while fetching job details."
          });
        }

        return internalServerError(reply, "Failed to fetch job");
      }
    }
  );

  // Update a job by ID
  fastify.put(
    "/jobs/:id",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],
    },
    async (request, reply) => {
      const { id } = request.params;
      const organizationId = request.user.organizationId;
      const updateData = { ...request.body };
      console.log(request.body);
      console.log(organizationId);

      // Extract job settings parameters
      const {
        sourcingThreshold,
        screeningThreshold,
        assessmentThreshold,
        InterviewThreshold,
        sourcingAutoProgress,
        screeningAutoProgress,
        InterviewAutoProgress,
        assessmentAutoProgress,
        offerAutoProgress,
        hiringAutoProgress,
        jobSettings,
      } = request.body;

      // Remove job settings fields from updateData as they're not part of the jobs table
      delete updateData.sourcingThreshold;
      delete updateData.screeningThreshold;
      delete updateData.assessmentThreshold;
      delete updateData.InterviewThreshold;
      delete updateData.sourcingAutoProgress;
      delete updateData.screeningAutoProgress;
      delete updateData.InterviewAutoProgress;
      delete updateData.assessmentAutoProgress;
      delete updateData.offerAutoProgress;
      delete updateData.hiringAutoProgress;
      delete updateData.jobSettings;

      // Convert date strings to Date objects if present
      if (updateData.joiningDate)
        updateData.joiningDate = new Date(updateData.joiningDate);
      if (updateData.expiryDate)
        updateData.expiryDate = new Date(updateData.expiryDate);

      // Ensure orgHiringFlowId is properly converted to a number or null
      if (updateData.hasOwnProperty("orgHiringFlowId")) {
        updateData.orgHiringFlowId = updateData.orgHiringFlowId
          ? Number(updateData.orgHiringFlowId)
          : null;
      }

      try {
        const jobId = Number(id);

        // Verify the job exists and belongs to the organization
        const existingJob = await fastify.prisma.jobs.findFirst({
          where: {
            id: jobId,
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });

        if (!existingJob) {
          return notFoundError(reply, "Job not found");
        }

        // Update the job
        const job = await fastify.prisma.jobs.update({
          where: {
            id: jobId,
            organizationId: Number(organizationId),
            deletedAt: null // Prevent updating soft deleted jobs
          },
          data: updateData,
        });

        // Check if any job settings need to be updated
        const hasJobSettingsUpdate =
          sourcingThreshold !== undefined ||
          screeningThreshold !== undefined ||
          assessmentThreshold !== undefined ||
          InterviewThreshold !== undefined ||
          sourcingAutoProgress !== undefined ||
          screeningAutoProgress !== undefined ||
          InterviewAutoProgress !== undefined ||
          assessmentAutoProgress !== undefined ||
          offerAutoProgress !== undefined ||
          hiringAutoProgress !== undefined ||
          (jobSettings && Array.isArray(jobSettings) && jobSettings.length > 0);

        if (hasJobSettingsUpdate) {
          // Get all existing job settings for this job
          const existingSettings = await fastify.prisma.jobSettings.findMany({
            where: {
              jobId: jobId,
            },
          });

          if (existingSettings.length > 0) {
            // Prepare updates for each stage type
            const updatePromises = [];

            // If jobSettings array is provided, use it to update settings
            if (jobSettings && Array.isArray(jobSettings)) {
              for (const newSetting of jobSettings) {
                // Find the corresponding existing setting by settingType
                const existingSetting = existingSettings.find(
                  s => s.settingType === newSetting.settingType
                );

                if (existingSetting) {
                  const settingUpdateData = {};

                  if (newSetting.autoPassScore !== undefined) {
                    settingUpdateData.autoPassScore = newSetting.autoPassScore;
                  }
                  if (newSetting.autoStartProgress !== undefined) {
                    settingUpdateData.autoStartProgress = newSetting.autoStartProgress;
                  }
                  if (newSetting.metadata !== undefined) {
                    settingUpdateData.metadata = newSetting.metadata;
                  }

                  // Only update if there are changes
                  if (Object.keys(settingUpdateData).length > 0) {
                    updatePromises.push(
                      fastify.prisma.jobSettings.update({
                        where: {
                          id: existingSetting.id,
                        },
                        data: settingUpdateData,
                      })
                    );
                  }
                }
              }
            } else {
              // Use individual threshold and autoProgress parameters
              for (const setting of existingSettings) {
                let settingUpdateData = {};

                switch (setting.settingType) {
                  case "SOURCING":
                    if (sourcingThreshold !== undefined) {
                      settingUpdateData.autoPassScore = sourcingThreshold;
                    }
                    if (sourcingAutoProgress !== undefined) {
                      settingUpdateData.autoStartProgress = sourcingAutoProgress;
                    }
                    break;

                  case "SCREENING":
                    if (screeningThreshold !== undefined) {
                      settingUpdateData.autoPassScore = screeningThreshold;
                    }
                    if (screeningAutoProgress !== undefined) {
                      settingUpdateData.autoStartProgress = screeningAutoProgress;
                    }
                    break;

                  case "ASSESSMENT":
                    if (assessmentThreshold !== undefined) {
                      settingUpdateData.autoPassScore = assessmentThreshold;
                    }
                    if (assessmentAutoProgress !== undefined) {
                      settingUpdateData.autoStartProgress = assessmentAutoProgress;
                    }
                    break;

                  case "INTERVIEW":
                    if (InterviewThreshold !== undefined) {
                      settingUpdateData.autoPassScore = InterviewThreshold;
                    }
                    if (InterviewAutoProgress !== undefined) {
                      settingUpdateData.autoStartProgress = InterviewAutoProgress;
                    }
                    break;

                  case "OFFER":
                    if (offerAutoProgress !== undefined) {
                      settingUpdateData.autoStartProgress = offerAutoProgress;
                    }
                    break;

                  case "HIRING":
                    if (hiringAutoProgress !== undefined) {
                      settingUpdateData.autoStartProgress = hiringAutoProgress;
                    }
                    break;
                }

                // Only update if there are changes for this specific setting
                if (Object.keys(settingUpdateData).length > 0) {
                  updatePromises.push(
                    fastify.prisma.jobSettings.update({
                      where: {
                        id: setting.id,
                      },
                      data: settingUpdateData,
                    })
                  );
                }
              }
            }

            // Execute all updates independently in parallel
            if (updatePromises.length > 0) {
              await Promise.all(updatePromises);
            }
          }
        }

        // Fetch updated job with settings
        const updatedJob = await fastify.prisma.jobs.findUnique({
          where: { id: jobId },
          include: {
            jobSettings: {
              orderBy: {
                settingType: "asc",
              },
            },
          },
        });

        return reply.send(updatedJob);
      } catch (err) {
        console.error(err);

        // Handle specific error types
        if (err.code === "P2025") {
          return notFoundError(reply, "Job or job setting not found");
        }

        return reply.status(500).send({ error: "Failed to update job" });
      }
    }
  );

  fastify.post(
    "/jobs/maili/webhook/success",
    async (request, reply) => {
        try {
      // Check queue health BEFORE any database operations
      const isQueueHealthy = await checkRedisHealth();

      if (!isQueueHealthy) {
        console.error("⚠️ Queue unhealthy - rejecting webhook");
        return reply.status(503).send({
          success: false,
          error: 'SERVICE_TEMPORARILY_UNAVAILABLE',
          message: 'Resume processing service is currently unavailable. Please try again later.',
          retryAfter: 30
        });
      }

      console.log("=== MAILI WEBHOOK SUCCESS ===");
      console.log("Timestamp:", new Date().toISOString());
      console.log("Headers:", JSON.stringify(request.headers, null, 2));
      console.log("Payload:", JSON.stringify(request.body, null, 2));

      const payload = request.body;

      // Validate required fields
      if (!payload || !payload.EmailID) {
        console.error("Invalid payload: Missing EmailID");
        return reply.status(400).send({
          success: false,
          error: "Invalid payload: Missing EmailID",
        });
      }

      // Step 1: Check SPF verification
      //const spfVerified = payload.Verifications?.SPF;
       const spfVerified =true
      if (!spfVerified) {
        console.warn("⚠️ SPF Verification Failed - Ignoring email", {
          emailId: payload.EmailID,
          from: payload.From?.Email,
          verifications: payload.Verifications,
        });

        return reply.send({
          success: true,
          message: "Email rejected due to SPF verification failure",
          action: "ignored",
        });
      }

      console.log("✅ SPF Verification Passed");

      // Step 2: Extract recipient email from RcptTo
      const recipientEmail = payload.RcptTo?.[0]?.Email;
      if (!recipientEmail) {
        console.error("Invalid payload: Missing recipient email in RcptTo");
        return reply.status(400).send({
          success: false,
          error: "Invalid payload: Missing recipient email",
        });
      }

      console.log("Recipient email:", recipientEmail);

      // Step 3: Find job by email
      const job = await fastify.prisma.jobs.findFirst({
        where: {
          jobEmail: recipientEmail,
          deletedAt: null,
        },
        select: {
          id: true,
          title: true,
          organizationId: true,
          orgHiringFlowId: true,
          stage: true,
          expiryDate: true,
          createdBy: true,
        },
      });

      if (!job) {
        console.warn("❌ No job found with email:", recipientEmail);
        return reply.send({
          success: true,
          message: "No job associated with this email address",
          action: "ignored",
        });
      }

      console.log("✅ Job found:", {
        jobId: job.id,
        title: job.title,
        organizationId: job.organizationId,
      });

      // Step 4: Check if job is accepting applications
      if (job.stage === "CLOSED" || job.stage === "ARCHIVED") {
        console.warn("❌ Job is not accepting applications:", job.stage);
        return reply.send({
          success: true,
          message: "Job is not accepting applications",
          action: "ignored",
          jobStatus: job.stage,
        });
      }

      // Check for expired jobs
      const currentDate = new Date();
      if (job.expiryDate && new Date(job.expiryDate) < currentDate) {
        console.warn("❌ Job has expired:", job.expiryDate);
        return reply.send({
          success: true,
          message: "Job has expired",
          action: "ignored",
          expiryDate: job.expiryDate,
        });
      }

      // Step 5: Check if there are attachments
      if (!payload.Attachments || payload.Attachments.length === 0) {
        console.warn("⚠️ No attachments in email");
        return reply.send({
          success: true,
          message: "No resume attachment found in email",
          action: "ignored",
        });
      }

      // Step 6: Extract first attachment data (new format with Path, Filename, Extension)
      const firstAttachment = payload.Attachments[0];
      const attachmentPath = firstAttachment.Path; // Path from Maili CDN
      const attachmentFilename = firstAttachment.Filename; // Original filename
      const attachmentExtension = firstAttachment.Extension; // File extension

      // Block non-resume file formats — only PDF, DOC, and DOCX are allowed
      const RESUME_ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx'];
      const RESUME_ALLOWED_MIMES = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ];
      if (!RESUME_ALLOWED_EXTENSIONS.includes(attachmentExtension?.toLowerCase())) {
        console.warn("⚠️ Skipping email attachment with non-resume format:", attachmentExtension);
        return reply.send({
          success: true,
          message: "Attachment format not accepted. Only PDF, DOC, and DOCX resumes are processed.",
          action: "ignored",
        });
      }

      console.log("Downloading attachment:", {
        path: attachmentPath,
        filename: attachmentFilename,
        extension: attachmentExtension,
      });

      const mailingCdnUrl = process.env.MAILI_CDN_URL;
      if (!mailingCdnUrl) {
        console.error("MAILI_CDN_URL not configured in environment");
        return reply.status(500).send({
          success: false,
          error: "Maili CDN URL not configured",
        });
      }

      const fileUrl = `${mailingCdnUrl}${attachmentPath}`;
      console.log("Downloading from:", fileUrl);

      let fileResponse;
      try {
        fileResponse = await fetch(fileUrl);
        if (!fileResponse.ok) {
          throw new Error(`HTTP ${fileResponse.status}: ${fileResponse.statusText}`);
        }
      } catch (fetchError) {
        console.error("Failed to download file from Maili CDN:", fetchError);
        return reply.status(500).send({
          success: false,
          error: "Failed to download resume from email",
          details: fetchError.message,
        });
      }

      // Convert response to buffer
      const arrayBuffer = await fileResponse.arrayBuffer();
      const fileBuffer = Buffer.from(arrayBuffer);
      const fileName = attachmentFilename.split("/").pop() || `resume.${attachmentExtension}`;
      
      // Map extension to correct MIME type (resume formats only)
      const mimeTypeMap = {
        pdf: "application/pdf",
        doc: "application/msword",
        docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      };
      
      const contentType = mimeTypeMap[attachmentExtension?.toLowerCase()] || "application/octet-stream";

      console.log("File downloaded:", {
        fileName,
        size: fileBuffer.length,
        extension: attachmentExtension,
        contentType,
      });

      // Step 7: Create a file object compatible with uploadSingleFile
      const fileStream = Readable.from(fileBuffer);
      const fileObject = {
        filename: fileName,
        mimetype: contentType,
        file: fileStream,
      };

      // Step 8: Upload to Azure storage
      const containerName = `${job.organizationId}-bucket`;
      let uploaded;
      try {
        uploaded = await uploadSingleFile(fileObject, containerName, {
          allowedExtensions: RESUME_ALLOWED_EXTENSIONS,
          allowedMimeTypes: RESUME_ALLOWED_MIMES,
        });
        console.log("✅ File uploaded to Azure:", uploaded.filename);
      } catch (uploadError) {
        console.error("Failed to upload file to Azure:", uploadError);
        return reply.status(500).send({
          success: false,
          error: "Failed to upload resume to storage",
          details: uploadError.message,
        });
      }

      // Step 9: Check for duplicate resume
      const existingAttachment = await fastify.prisma.attachment.findFirst({
        where: {
          checksum: uploaded.checksum,
          JobUser: {
            jobId: Number(job.id),
            organizationId: Number(job.organizationId),
            stageStatus: { not: "PROCESSING" },
            deletedAt: null,
          },
        },
        include: {
          JobUser: true,
        },
      });

      if (existingAttachment && existingAttachment.JobUser.firstName !== "Processing") {
        console.warn("⚠️ Duplicate resume detected:", {
          candidateId: existingAttachment.JobUser?.id,
          name: `${existingAttachment.JobUser?.firstName} ${existingAttachment.JobUser?.lastName}`,
        });
        
        return reply.send({
          success: true,
          message: "Resume already processed for this job",
          action: "duplicate",
          candidateId: existingAttachment.JobUser?.id,
        });
      }

      // Step 10: Create temporary candidate
      const tempCandidate = await fastify.prisma.jobUser.create({
        data: {
          jobId: Number(job.id),
          firstName: "Processing",
          lastName: "Resume",
          email: `temp-${crypto.randomUUID()}-${payload.EmailID}@hireflow.example.com`,
          stageStatus: "PROCESSING",
          riskStatus: "UNKNOWN",
          organizationId: Number(job.organizationId),
          createdBy: null, // No user for webhook
        },
      });

      console.log("✅ Temporary candidate created:", tempCandidate.id);

      // Step 11: Create attachment and queue entry
      const size = fileBuffer.length;
      const [attachment, queueEntry] = await Promise.all([
        fastify.prisma.attachment.upsert({
          where: { id: existingAttachment?.id || 0 },
          create: {
            attachmentPath: uploaded.filename,
            organizationId: Number(job.organizationId),
            attachmentName: fileName,
            attachmentSize: Number(size),
            attachmentType: "RESUME",
            checksum: uploaded.checksum,
            createdBy: Number(job.createdBy), // Job creator uploaded the attachment
            jobUserId: tempCandidate.id,
          },
          update: {
            attachmentPath: uploaded.filename,
            organizationId: Number(job.organizationId),
            attachmentName: fileName,
            attachmentSize: Number(size),
            attachmentType: "RESUME",
            checksum: uploaded.checksum,
            createdBy: Number(job.createdBy), // Job creator uploaded the attachment
            jobUserId: tempCandidate.id,
          },
        }),
        fastify.prisma.analysisQueue.create({
          data: {
            status: "PENDING",
            type: "RESUME_ANALYSIS",
            organizationId: Number(job.organizationId),
            attachmentId: null,
            candidateId: tempCandidate.id,
            jobId: Number(job.id),
            createdBy: Number(job.createdBy), // Job creator is the analysis queue creator
          },
        }),
      ]);

      console.log("✅ Attachment and queue entry created");

      // Step 12: Update queue entry with attachmentId
      await fastify.prisma.analysisQueue.update({
        where: { id: queueEntry.id },
        data: { attachmentId: attachment.id },
      });

      // Step 13: Initialize progress tracking
      let selectedHiringFlowId = job.orgHiringFlowId;
      if (!selectedHiringFlowId) {
        const defaultFlow = await fastify.prisma.orgHiringFlow.findFirst({
          where: {
            organizationId: Number(job.organizationId),
            isDefault: true,
            isActive: true,
          },
        });
        if (defaultFlow) {
          selectedHiringFlowId = defaultFlow.id;
        }
      }

      if (selectedHiringFlowId) {
        try {
          const { initializeCandidateProgress, JOB_TYPES } = await import(
            "../../services/core/candidateProgressService.js"
          );
          await initializeCandidateProgress(
            fastify.prisma,
            tempCandidate.id,
            Number(selectedHiringFlowId),
            JOB_TYPES.SOURCING
          );
          console.log("✅ Progress tracking initialized");
        } catch (progressError) {
          console.error("Failed to initialize progress tracking:", progressError);
        }
      }

      // Step 14: Add to BullMQ queue using new simplified queue manager
      addResumeProcessingJob({
        queueId: queueEntry.id,
        attachmentId: attachment.id,
        candidateId: tempCandidate.id,
        jobId: Number(job.id),
        organizationId: Number(job.organizationId),
        userId: null,
        hiringFlowId: selectedHiringFlowId,
      })
        .then((queueJob) => {
          fastify.prisma.analysisQueue
            .update({
              where: { id: queueEntry.id },
              data: { bullJobId: queueJob.id },
            })
            .catch(console.error);
        })
        .catch((error) => {
          console.error('[QUEUE] Failed to add resume job:', error);
        });

      console.log("✅ Resume processing job queued");
      console.log("=== WEBHOOK PROCESSING COMPLETE ===");

      return reply.send({
        success: true,
        message: "Resume received and processing started",
      });

    } catch (error) {
      console.error("=== WEBHOOK ERROR ===");
      console.error("Error:", error);
      console.error("Stack:", error.stack);

      return reply.status(500).send({
        success: false,
        error: "Failed to process webhook",
        details: error.message,
      });
    }
    }
  );
    fastify.post(
    "/jobs/maili/webhook/failed",
    async (request, reply) => {
       try {
      console.log("=== MAILI WEBHOOK FAILED ===");
      console.log("Timestamp:", new Date().toISOString());
      console.log("Headers:", JSON.stringify(request.headers, null, 2));
      console.log("Payload:", JSON.stringify(request.body, null, 2));

      return reply.send({
        success: true,
        message: "Failed webhook logged",
      });

    } catch (error) {
      console.error("Error handling failed webhook:", error);
      return reply.status(500).send({
        success: false,
        error: "Failed to process failed webhook",
        details: error.message,
      });
    }
    }
  );

  // Delete a job by ID
  fastify.delete(
    "/jobs/:id",
    {
      // schema: deleteJobSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],
    },
    async (request, reply) => {
      const { id } = request.params;
      const organizationId = request.user.organizationId;
      try {
        // Get job details before deletion for email
        const jobToDelete = await fastify.prisma.jobs.findUnique({
          where: {
            id: Number(id),
            organizationId: Number(organizationId),
            deletedAt: null
          },
          include: {
            creator: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            organization: {
              select: {
                name: true,
              },
            },
          },
        });

        if (!jobToDelete) {
          return reply.status(404).send({ error: "Job not found" });
        }

        // Get application and interview counts
        const [applicationCount, interviewCount] = await Promise.all([
          fastify.prisma.jobUser.count({
            where: { jobId: Number(id) },
          }),
          fastify.prisma.jobUser.count({
            where: {
              jobId: Number(id),
              stageStatus: { in: ["INTERVIEW_SCHEDULED", "INTERVIEW_COMPLETED"] },
            },
          }),
        ]);

        await fastify.prisma.jobs.update({
          where: {
            id: Number(id),
            organizationId: Number(organizationId),
            deletedAt: null // Prevent deleting already soft deleted jobs
          },
          data: { deletedAt: new Date() }, // Soft delete by setting deletedAt
        });

        // Get current user details for email
        const currentUser = await fastify.prisma.user.findUnique({
          where: { id: request.user.id },
          select: {
            firstName: true,
            lastName: true,
          },
        });

        // Send job deletion email (non-blocking)
        sendJobDeletionEmail(jobToDelete.creator.email, {
          jobTitle: jobToDelete.title,
          jobId: jobToDelete.id,
          deletedBy: currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Unknown User',
          deletionDate: new Date(),
          deletionReason: "Manual deletion",
          totalApplications: applicationCount,
          interviewedCandidates: interviewCount,
          organizationName: jobToDelete.organization.name,
        }).catch(error => {
          console.error("Failed to send job deletion email:", error);
        });

        return reply.send({ message: "Job deleted successfully" });
      } catch (err) {
        console.error(err);
        return reply.status(500).send({ error: "Failed to delete job" });
      }
    }
  );

  // Generate job description in HTML format
  fastify.post(
    "/jobs/generate-description-html",
    {
      schema: generateJobDescriptionSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { title, skills, experience, education, industry } = request.body;

      try {
        const systemPrompt = `You are an expert HR professional who creates detailed job descriptions.
      
Format your response using proper HTML syntax following these guidelines:

- Use only the content HTML tags, not the full HTML document structure (no DOCTYPE, html, head, body tags)
- Use <h1> for main title (Job Description)
- Use <h2> for section headings (Overview, Responsibilities, etc.)
- Use <h3> for subsections if needed
- Use <p> for paragraphs
- Use <em> for italic text
- Use <strong> for bold text
- Use <ul> and <li> for unordered lists
- Use <ol> and <li> for ordered lists
- Use <blockquote> for blockquotes
- Use proper indentation and spacing
- Use <br> for line breaks when needed
- Make sure all HTML tags are properly closed
- Do NOT include <!DOCTYPE>, <html>, <head>, <body> or any document structure tags
- Provide ONLY the content HTML that would go inside a <div>
- Do NOT use escape characters like \\n in your response`;

        const userPrompt = `Create a comprehensive job description for the position of ${title}.
${skills ? `Required skills: ${skills}` : ""}
${experience ? `Required experience: ${experience}` : ""}
${education ? `Required education: ${education}` : ""}
${industry ? `Industry: ${industry}` : ""}

Include the following sections with proper HTML formatting:

<h1>Job Description: ${title}</h1>

<h2>Job Overview</h2>
<p>Write a compelling introduction to the role here. Do not include placeholder text.</p>

<h2>Responsibilities</h2>
<ul>
  <li>List key responsibilities here</li>
</ul>

<h2>Requirements</h2>
<ul>
  <li>List essential requirements here</li>
</ul>

<h2>Qualifications</h2>
<ul>
  <li>List qualifications here</li>
</ul>

<h2>Benefits</h2>
<ul>
  <li>List benefits here</li>
</ul>

The response must be clean HTML content only (no document structure tags) with proper headings, bullet points, and spacing between sections.`;

        const response = await generateAiResponseMarkdown({
          system: systemPrompt,
          content: userPrompt,
        });

        // Get the raw text response
        let htmlResponse = response.text;

        // Remove any document structure tags if they exist
        htmlResponse = htmlResponse.replace(/<!DOCTYPE.*?>/i, "");
        htmlResponse = htmlResponse.replace(/<html.*?>|<\/html>/gi, "");
        htmlResponse = htmlResponse.replace(/<head>.*?<\/head>/is, "");
        htmlResponse = htmlResponse.replace(/<body.*?>|<\/body>/gi, "");

        // Replace all escaped newlines with <br> tags instead of actual newlines
        htmlResponse = htmlResponse.replace(/\\+n/g, "<br>");

        // Replace literal newline strings with <br> tags
        htmlResponse = htmlResponse.replace(/\\r/g, "<br>");
        htmlResponse = htmlResponse.replace(/\\t/g, "    ");

        // Replace actual newlines with <br> tags for proper HTML rendering
        htmlResponse = htmlResponse.replace(/\n/g, "<br>");

        // Clean up any double spaces or excessive whitespace
        htmlResponse = htmlResponse.replace(/\s{2,}/g, " ");

        // Fix any broken or incomplete tags that might have been cut off
        htmlResponse = htmlResponse.replace(
          /<li>([^<]*?)(?=<li>)/g,
          "<li>$1</li>"
        );

        // Fix any other common HTML issues
        htmlResponse = htmlResponse.replace(/<\/li>\s*<li>/g, "</li><li>");
        htmlResponse = htmlResponse.replace(/<\/h[1-6]>\s*<p>/g, "</h$1><p>");

        // Clean up any double <br> tags
        htmlResponse = htmlResponse.replace(/<br><br>/g, "<br>");

        return reply.send({ html: htmlResponse });
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to generate job description" });
      }
    }
  );

  fastify.post(
    "/jobs/generate-description-markdown",
    {
      schema: generateJobDescriptionSchemaMarkdown,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { title, skills, experience, education, industry } = request.body;

      try {
        const systemPrompt = `You are an expert HR professional who creates detailed job descriptions.
      
Format your response using proper Markdown syntax following these guidelines:

- Use # headings for main sections
- Use ## for sub-sections
- Use bullet points for lists
- Use **bold** for emphasis
- Use _italic_ for secondary emphasis
- Maintain proper line spacing between sections
- Use code blocks for special formatting
- Escape special characters properly`;

        const userPrompt = `Create a comprehensive job description for ${title}...`;

        const response = await generateAiResponseMarkdown({
          system: systemPrompt,
          content: userPrompt,
        });

        // Get the raw text response
        let markdownResponse = response.text;

        // Clean up markdown formatting
        markdownResponse = markdownResponse
          .replace(/```/g, "")
          .replace(/\n{3,}/g, "\n\n")
          .replace(/\s{2,}/g, " ");

        return reply.send({ markdown: markdownResponse });
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to generate job description" });
      }
    }
  );

  // Close a job
  fastify.post(
    "/jobs/:id/close",
    {
      schema: closeJobSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('jobs', 'write'),
      ],
    },
    async (request, reply) => {
      const { id } = request.params;
      const { closeReason } = request.body;
      const organizationId = request.user.organizationId;

      try {
        // Check if job exists and belongs to the organization
        const existingJob = await fastify.prisma.jobs.findUnique({
          where: {
            id: Number(id),
            organizationId: Number(organizationId),
            deletedAt: null, // Exclude soft deleted jobs
          },
          include: {
            creator: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            organization: {
              select: {
                name: true,
              },
            },
          },
        });

        if (!existingJob) {
          return reply.status(404).send({ error: "Job not found" });
        }

        // Get application count
        const applicationCount = await fastify.prisma.jobUser.count({
          where: { jobId: Number(id) },
        });

        // Update job status to CLOSED and add close reason
        const updatedJob = await fastify.prisma.jobs.update({
          where: {
            id: Number(id),
            organizationId: Number(organizationId),
          },
          data: {
            stage: "CLOSED",
            closeReason: closeReason,
            closedAt: new Date(),
            closedBy: request.user.id,
          },
        });

        // Get current user details for email
        const currentUser = await fastify.prisma.user.findUnique({
          where: { id: request.user.id },
          select: {
            firstName: true,
            lastName: true,
          },
        });

        // Send job closure email (non-blocking)
        sendJobClosureEmail(existingJob.creator.email, {
          jobTitle: existingJob.title,
          jobId: existingJob.id,
          closedBy: currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Unknown User',
          closureDate: new Date(),
          totalApplications: applicationCount,
          organizationName: existingJob.organization.name,
        }).catch(error => {
          console.error("Failed to send job closure email:", error);
        });

        return reply.send({
          message: "Job closed successfully",
          job: {
            id: updatedJob.id,
            title: updatedJob.title,
            stage: updatedJob.stage,
            closeReason: updatedJob.closeReason,
            closedAt: updatedJob.closedAt,
          },
        });
      } catch (err) {
        console.error(err);
        return reply.status(500).send({ error: "Failed to close job" });
      }
    }
  );


  // get jobs for dropdown
  fastify.get("/jobs-list", {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('jobs', 'read'),
    ],
  }, async (request, reply) => {
    const { search, page = 1, pageSize = 10 } = request.query;

    const organizationId = request.user.organizationId;
    // Build where clause with optional search filter
    let whereClause = {
      organizationId: Number(organizationId),
      deletedAt: null,
      stage: 'PUBLISHED'
    };

    if (search && search.trim() !== "") {
      whereClause.title = {
        contains: search.trim(),
        mode: "insensitive"
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    const take = parseInt(pageSize);

    try {
      const [jobs, total] = await Promise.all([
        fastify.prisma.jobs.findMany({
          where: whereClause,
          select: {
            id: true,
            title: true,
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip,
          take
        }),
        fastify.prisma.jobs.count({
          where: whereClause,
        }),
      ]);

      return reply.send({
        jobs,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        totalPages: Math.ceil(total / pageSize),
      });
    } catch (err) {
      console.error("Error fetching jobs for dropdown:", err);
      return reply.status(500).send({
        error: "Failed to fetch jobs for dropdown",
        message: err.message,
      });
    }
  });
}
export default jobRoutes;
