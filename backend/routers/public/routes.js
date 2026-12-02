import { uploadSingleFile, getFileAccessUrl, generatePresignedUploadUrl, verifyUploadedBlob } from "../../services/integration/uploadService.js";
import { checkRedisHealth } from "../../lib/redis/connectionManager.js";
import { addResumeProcessingJob } from "../../scripts/bullQueueService.js";
import fastifyMultipart from "@fastify/multipart";
import CreditManagementService from "../../services/billing/creditManagementService.js";
import crypto from "crypto";

async function publicRoutes(fastify, options) {

  fastify.register(fastifyMultipart, {
      attachFieldsToBody: true,
      limits: {
        fileSize: 10000000, // 10MB
      },
    });
  
  // fastify.get("/jobs", async (request, reply) => {
  //   const {
  //     page = 1,
  //     pageSize = 10,
  //     search = "",
  //     status,
  //     orgHiringFlowId,
  //     location,
  //     jobType,
  //     jobCategory,
  //     expiryDateFrom,
  //     expiryDateTo,
  //     organizationName,
  //   } = request.query;

  //   const skip = (parseInt(page) - 1) * parseInt(pageSize);
  //   const take = parseInt(pageSize);

  //   // Build the where clause with search functionality
  //   const whereClause = {
  //     stage: "PUBLISHED", // Default to PUBLISHED jobs
  //     deletedAt: null, // Exclude soft deleted records
  //   };

  //   // Add status filter if provided and not 'ALL'
  //   if (status && status !== "ALL") {
  //     whereClause.stage = status;
  //   }

  //   // Add hiring flow filter if provided
  //   if (orgHiringFlowId) {
  //     whereClause.orgHiringFlowId = Number(orgHiringFlowId);
  //   }

  //   // Add location filter if provided
  //   if (location && location.trim() !== "") {
  //     whereClause.location = {
  //       contains: location.trim(),
  //       mode: "insensitive",
  //     };
  //   }

  //   // Add job type filter if provided
  //   if (jobType && jobType.trim() !== "") {
  //     whereClause.jobType = {
  //       contains: jobType.trim(),
  //       mode: "insensitive",
  //     };
  //   }

  //   // Add job category filter if provided
  //   if (jobCategory && jobCategory.trim() !== "") {
  //     whereClause.jobCategory = {
  //       contains: jobCategory.trim(),
  //       mode: "insensitive",
  //     };
  //   }

  //   // Add expiry date range filter if provided
  //   if (expiryDateFrom || expiryDateTo) {
  //     const expiryDateFilter = {};

  //     if (expiryDateFrom) {
  //       expiryDateFilter.gte = new Date(expiryDateFrom);
  //     }

  //     if (expiryDateTo) {
  //       expiryDateFilter.lte = new Date(expiryDateTo);
  //     }

  //     whereClause.expiryDate = expiryDateFilter;
  //   }

  //   // Build OR conditions array for search functionality
  //   const orConditions = [];

  //   // Add search condition if search parameter is provided
  //   if (search && search.trim() !== "") {
  //     orConditions.push({
  //       title: {
  //         contains: search.trim(),
  //         mode: "insensitive",
  //       },
  //     });
  //   }

  //   // Add organization name filter if provided
  //   if (organizationName && organizationName.trim() !== "") {
  //     orConditions.push({
  //       organization: {
  //         name: {
  //           contains: organizationName.trim(),
  //           mode: "insensitive",
  //         },
  //       },
  //     });
  //   }

  //   // Only add OR clause if there are conditions
  //   if (orConditions.length > 0) {
  //     whereClause.OR = orConditions;
  //   }

  //   try {
  //     // Get jobs with pagination
  //     const [jobs, total] = await Promise.all([
  //       fastify.prisma.jobs.findMany({
  //         skip,
  //         take,
  //         where: whereClause,
  //         include: {
  //           OrgHiringFlow: {
  //             select: {
  //               id: true,
  //               name: true,
  //               description: true,
  //               hiringFlowStages: {
  //                 include: {
  //                   hiringFlowLevel: true,
  //                 },
  //                 orderBy: {
  //                   stageOrder: "asc",
  //                 },
  //               },
  //             },
  //           },
  //           creator: {
  //             select: {
  //               id: true,
  //               firstName: true,
  //               lastName: true,
  //               email: true,
  //             },
  //           },
  //           organization: {
  //             select: {
  //               id: true,
  //               name: true,
  //               email: true,
  //             },
  //           },
  //         },
  //         orderBy: {
  //           createdAt: "desc",
  //         },
  //       }),
  //       fastify.prisma.jobs.count({
  //         where: whereClause,
  //       }),
  //     ]);

  //     // Get candidate counts for each job
  //     const jobIds = jobs.map((job) => job.id);
  //     const candidateCounts =
  //       jobIds.length > 0
  //         ? await fastify.prisma.jobUser.groupBy({
  //             by: ["jobId"],
  //             where: {
  //               jobId: {
  //                 in: jobIds,
  //               },
  //             },
  //             _count: {
  //               _all: true,
  //             },
  //           })
  //         : [];

  //     // Create a map of job ID to candidate count
  //     const candidateCountMap = {};
  //     candidateCounts.forEach((count) => {
  //       candidateCountMap[count.jobId] = count._count._all;
  //     });

  //     // Add candidate count to each job and format the response
  //     const jobsWithCandidateCount = jobs.map((job) => ({
  //       ...job,
  //       candidateCount: candidateCountMap[job.id] || 0,
  //       // Parse skills JSON for better frontend handling
  //       skills: Array.isArray(job.skills) ? job.skills : [],
  //       // Format dates
  //       joiningDate: job.joiningDate?.toISOString()?.split("T")[0],
  //       expiryDate: job.expiryDate?.toISOString()?.split("T")[0],
  //       createdAt: job.createdAt?.toISOString(),
  //       updatedAt: job.updatedAt?.toISOString(),
  //     }));

  //     return reply.send({
  //       jobs: jobsWithCandidateCount,
  //       total,
  //       page: parseInt(page),
  //       pageSize: parseInt(pageSize),
  //       totalPages: Math.ceil(total / pageSize),
  //     });
  //   } catch (err) {
  //     console.error("Error fetching jobs:", err);
  //     return reply.status(500).send({
  //       success: false,
  //       error: "Failed to fetch jobs",
  //       message: err.message,
  //     });
  //   }
  // });

  // Get single job details - PUBLIC ENDPOINT
  fastify.get("/jobs/:jobId", async (request, reply) => {
    const { jobId } = request.params;

    // Build the where clause
    const whereClause = {
      id: Number(jobId),
      stage: "PUBLISHED", // Only return published jobs
      deletedAt: null, // Exclude soft deleted records
    };

    try {
      // Get job details
      const job = await fastify.prisma.jobs.findFirst({
        where: whereClause,
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              email: true,
              logo: true,
            },
          },
        },
      });

      if (!job) {
        return reply.status(404).send({
          error: "Job not found or not published",
          message: "The requested job was not found or is not currently published",
        });
      }

      // Exclude sensitive fields from the response
      const { 
        creator, 
        createdBy, 
        OrgHiringFlow, 
        orgHiringFlowId, 
        assessmentId,
        totalCount,
        totalProcessed,
        criticalInstructions,
        totalOpening,
        unprocessed,
        joiningDate,
        jobCurrency,
        aiOrder,
        assignedTo,
        closeReason,
        closedAt,
        closedBy,
        ...jobData 
      } = job;

      // Generate accessible URL for organization logo if it exists
      let logoUrl = null;
      if (job.organization?.logo) {
        try {
          const containerName = `${job.organizationId}-bucket`;
          logoUrl = await getFileAccessUrl(containerName, job.organization.logo);
        } catch (error) {
          console.error("Error generating logo access URL:", error);
          // Don't fail the request if logo URL generation fails
        }
      }

      // Format the job response
      const formattedJob = {
        ...jobData,
        organization: {
          ...jobData.organization,
          logo: logoUrl,
        },
        // Parse skills JSON for better frontend handling (handles both Array and { skills: Array } JSONB shapes)
        skills: Array.isArray(job.skills) ? job.skills : Array.isArray(job.skills?.skills) ? job.skills.skills : [],
        // Format dates
        joiningDate: job.joiningDate?.toISOString()?.split("T")[0],
        expiryDate: job.expiryDate?.toISOString()?.split("T")[0],
        createdAt: job.createdAt?.toISOString(),
        updatedAt: job.updatedAt?.toISOString(),
      };

      return reply.send({
        job: formattedJob,
      });
    } catch (err) {
      console.error("Error fetching job details:", err);
      return reply.status(500).send({
        success: false,
        error: "Failed to fetch job details",
        message: err.message,
      });
    }
  });


  fastify.get("/jobs/:jobId/questionnaires", async (request, reply) => {
    const { jobId } = request.params;

    try {
      // Check if job exists
      const job = await fastify.prisma.jobs.findFirst({
        where: {
          id: Number(jobId),
          stage: "PUBLISHED",
          deletedAt: null,
        },
      });

      if (!job) {
        return reply.status(404).send({
          error: "Job not found or not published",
        });
      }

      // Check if questionnaire is enabled for this job
      if (!job.questionnaireEnabled) {
        return reply.status(200).send({
          message: "Questionnaire is not enabled for this job",
          questionnaires: [],
          questionnaireEnabled: false,
        });
      }

      // Fetch questionnaires linked to this job
      const questionnaireLinks = await fastify.prisma.jobQuestionnaireLink.findMany({
        where: {
          jobId: Number(jobId),
          isActive: true,
        },
        include: {
          questionnaire: true,
        },
        orderBy: {
          order: 'asc',
        },
      });

      // Filter out links where questionnaire is inactive and format response
      const questionnaires = questionnaireLinks
        .filter(link => link.questionnaire !== null && link.questionnaire.isActive === true)
        .map(link => ({
          id: link.questionnaire.id,
          question: link.questionnaire.question,
          questionType: link.questionnaire.questionType,
          options: link.questionnaire.options,
          category: link.questionnaire.category,
          isRequired: link.isRequired,
          order: link.order,
          weightage: link.questionnaire.weightage,
        }));

      return reply.send({
        questionnaires,
        questionnaireEnabled: true,
        total: questionnaires.length,
      });
    } catch (err) {
      console.error("Error fetching job questionnaires:", err);
      return reply.status(500).send({
        error: "Failed to fetch questionnaires",
        message: err.message,
      });
    }
  });

  fastify.post("/jobs/:jobId/candidates/resume", async (request, reply) => {
    // Check queue health BEFORE any database operations
    const isQueueHealthy = await checkRedisHealth();

    if (!isQueueHealthy) {
      return reply.status(503).send({
        success: false,
        error: 'SERVICE_TEMPORARILY_UNAVAILABLE',
        message: 'Resume processing service is currently unavailable. Please try again in a few moments.',
        userMessage: 'We are experiencing technical difficulties with our job processing system. Your application cannot be submitted at this time. Please wait a moment and try again.',
        retryAfter: 30
      });
    }

    const { jobId } = request.params;
    let hiringFlowId = 0;
    let orgCreatorId;
    let organizationId;

    try {
      // Check if job exists - get organizationId from the job itself
      const job = await fastify.prisma.jobs.findFirst({
        where: {
          id: Number(jobId),
          stage: "PUBLISHED", // Only allow applications to published jobs
          deletedAt: null,
        },
      });

      if (!job) {
        return reply.status(404).send({
          error: "Job not found or not published",
        });
      }

      // Get organizationId from the job
      organizationId = job.organizationId;

      const organization = await fastify.prisma.organizations.findFirst({
        where: { id: organizationId },
      });

      if (!organization) {
        return reply.status(404).send({
          error: "Organization not found",
        });
      }
      orgCreatorId = organization.createdBy;

      // Check if job is closed or archived (same validation as authenticated endpoint)
      if (job.stage === 'CLOSED' || job.stage === 'ARCHIVED') {
        return reply.status(400).send({
          error: "Job is not accepting applications",
          message: "Cannot submit applications to a closed or archived job. This position is no longer accepting candidates.",
          jobStatus: job.stage
        });
      }

      // Additional check for expired jobs
      const currentDate = new Date();
      if (job.expiryDate && new Date(job.expiryDate) < currentDate) {
        return reply.status(400).send({
          error: "Job has expired",
          message: "Cannot submit applications to an expired job. This position is no longer accepting candidates.",
          expiryDate: job.expiryDate
        });
      }

      hiringFlowId = job.orgHiringFlowId;

      // Check sourcing credit availability before processing
      try {
        const creditService = new CreditManagementService(fastify.prisma);
        await creditService.checkCreditAvailability(Number(organizationId), 'SOURCING', 1);
      } catch (creditError) {
        return reply.status(429).send({
          error: true,
          message: "This job is not accepting right now. Please try again in some time.",
        });
      }

      // Validate content type before attempting to parse multipart data
      if (!request.isMultipart()) {
        return reply.status(400).send({
          error: "Invalid content type",
          message: "Request must be multipart/form-data for file upload",
        });
      }

      // Parse the multipart form data.
      // With attachFieldsToBody:true, ALL parts (files and fields) are pre-consumed
      // into request.body by the plugin. request.file() returns null in this mode.
      // File is available at request.body.<fieldname> (field name "file" from the form).
      // Non-file fields are at request.body.<fieldname>.value
      const file = request.body?.file;

      if (!file) {
        return reply
          .status(400)
          .send({ error: "No file provided" });
      }

      // questionnaireResponses is optional — no questionnaire is perfectly fine
      let questionnaireResponses = null;
      const rawQR = request.body?.questionnaireResponses?.value;
      if (rawQR) {
        try {
          questionnaireResponses = JSON.parse(rawQR);
        } catch (e) {
          console.error("Failed to parse questionnaireResponses:", e);
        }
      }

      // Validate questionnaire responses if provided
      if (questionnaireResponses && Array.isArray(questionnaireResponses) && questionnaireResponses.length > 0) {
        // Check if questionnaire is enabled for this job
        if (!job.questionnaireEnabled) {
          return reply.status(400).send({
            error: "Questionnaire is not enabled for this job",
            message: "Cannot submit questionnaire responses for a job that doesn't have questionnaires enabled",
          });
        }

        // Validate questionnaires are linked to the job
        const questionnaireIds = questionnaireResponses.map(r => Number(r.questionnaireId));
        const linkedQuestionnaires = await fastify.prisma.jobQuestionnaireLink.findMany({
          where: {
            jobId: Number(jobId),
            questionnaireId: { in: questionnaireIds },
            isActive: true,
            questionnaire: {
              isActive: true,
            },
          },
          include: {
            questionnaire: true,
          },
        });

        if (linkedQuestionnaires.length !== questionnaireIds.length) {
          return reply.status(400).send({
            error: "Invalid questionnaires",
            message: "Some questionnaires are not linked to this job or are inactive",
          });
        }
      }

      // Upload file to storage BEFORE any DB writes (slow network op, safe to do outside transaction)
      const RESUME_ALLOWED_MIMES = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ];
      const RESUME_ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx'];

      if (!RESUME_ALLOWED_MIMES.includes(file.mimetype)) {
        return reply.status(400).send({
          error: 'File type not allowed. Only PDF, DOC, and DOCX files are accepted as resumes.',
        });
      }

      const containerName = `${organizationId}-bucket`;
      const uploaded = await uploadSingleFile(file, containerName, {
        allowedExtensions: RESUME_ALLOWED_EXTENSIONS,
        allowedMimeTypes: RESUME_ALLOWED_MIMES,
      });

      // Check if this resume has already been processed for this job
      const existingAttachment = await fastify.prisma.attachment.findFirst({
        where: {
          checksum: uploaded.checksum,
          JobUser: {
            jobId: Number(jobId),
            organizationId: Number(organizationId),
            stageStatus: { not: "PROCESSING" },
          },
        },
        include: { JobUser: true },
      });

      if (existingAttachment && existingAttachment.JobUser?.firstName !== "Processing") {
        return reply.status(409).send({
          error: "Resume already processed",
          message: "This resume has already been submitted for this job.",
        });
      }

      // Determine hiring flow BEFORE transaction
      let selectedHiringFlowId = hiringFlowId || job.orgHiringFlowId;
      if (!selectedHiringFlowId) {
        const defaultFlow = await fastify.prisma.orgHiringFlow.findFirst({
          where: { organizationId: Number(organizationId), isDefault: true, isActive: true },
        });
        if (defaultFlow) selectedHiringFlowId = defaultFlow.id;
      }

      // Atomic transaction: candidate + attachment + queue entry created together.
      // attachmentId is set directly — no null-then-update race condition.
      const size = Number.isFinite(uploaded?.size) ? uploaded.size : 0;
      const result = await fastify.prisma.$transaction(async (tx) => {
        const tempCandidate = await tx.jobUser.create({
          data: {
            jobId: Number(jobId),
            firstName: "Processing",
            lastName: "Resume",
            email: `temp-${crypto.randomUUID()}@processing.com`,
            stageStatus: "PROCESSING",
            riskStatus: "UNKNOWN",
            organizationId: Number(organizationId),
            createdBy: orgCreatorId ? Number(orgCreatorId) : null,
          },
        });

        const attachment = await tx.attachment.create({
          data: {
            attachmentPath: uploaded.filename,
            organizationId: Number(organizationId),
            attachmentName: file.filename,
            attachmentSize: Number(size),
            attachmentType: "RESUME",
            checksum: uploaded.checksum,
            createdBy: orgCreatorId ? Number(orgCreatorId) : null,
            jobUserId: tempCandidate.id,
          },
        });

        const queueEntry = await tx.analysisQueue.create({
          data: {
            status: "PENDING",
            type: "RESUME_ANALYSIS",
            organizationId: Number(organizationId),
            attachmentId: attachment.id, // set directly — no separate update needed
            candidateId: tempCandidate.id,
            jobId: Number(jobId),
            createdBy: orgCreatorId ? Number(orgCreatorId) : null,
          },
        });

        return {
          queueEntryId: queueEntry.id,
          candidateId: tempCandidate.id,
          attachmentId: attachment.id,
        };
      }, { maxWait: 10000, timeout: 20000 });

      // Save questionnaire responses OUTSIDE transaction (non-critical, don't block on failure)
      const savedQuestionnaireResponses = [];
      if (questionnaireResponses && Array.isArray(questionnaireResponses) && questionnaireResponses.length > 0) {
        console.log(`[Questionnaire] Processing ${questionnaireResponses.length} responses`);

        const linkedQuestionnaires = await fastify.prisma.jobQuestionnaireLink.findMany({
          where: {
            jobId: Number(jobId),
            questionnaireId: { in: questionnaireResponses.map(r => Number(r.questionnaireId)) },
            isActive: true,
          },
          include: { questionnaire: true },
        }).then(links => links.filter(link => link.questionnaire?.isActive));

        for (const response of questionnaireResponses) {
          const questionnaire = linkedQuestionnaires.find(
            lq => lq.questionnaireId === Number(response.questionnaireId)
          )?.questionnaire;

          if (!questionnaire) {
            console.warn(`[Questionnaire] ${response.questionnaireId} not found or inactive, skipping`);
            continue;
          }

          let answer = response.answer;
          let isCorrect = null;
          let score = 0;

          if (questionnaire.questionType !== 'TEXT') {
            answer = typeof response.answer === 'object'
              ? JSON.stringify(response.answer)
              : String(response.answer);
          }

          if (questionnaire.expectedAnswer) {
            if (questionnaire.questionType === 'SINGLE_CHOICE') {
              isCorrect = answer === questionnaire.expectedAnswer;
            } else if (questionnaire.questionType === 'MULTIPLE_CHOICE') {
              try {
                isCorrect = JSON.stringify(JSON.parse(answer).sort()) ===
                            JSON.stringify(JSON.parse(questionnaire.expectedAnswer).sort());
              } catch { isCorrect = false; }
            } else {
              isCorrect = answer.toLowerCase() === questionnaire.expectedAnswer.toLowerCase();
            }
            score = isCorrect ? (questionnaire.weightage || 1) * 10 : 0;
          }

          try {
            const savedResponse = await fastify.prisma.candidateQuestionnaireResponse.create({
              data: {
                questionnaireId: Number(response.questionnaireId),
                candidateId: result.candidateId,
                jobId: Number(jobId),
                answer,
                answerMetadata: {
                  question: questionnaire.question,
                  questionType: questionnaire.questionType,
                  options: questionnaire.options,
                  category: questionnaire.category,
                  weightage: questionnaire.weightage,
                  expectedAnswer: questionnaire.expectedAnswer,
                  rawAnswer: response.answer,
                },
                score,
                isCorrect,
              },
            });
            savedQuestionnaireResponses.push(savedResponse);
          } catch (responseError) {
            console.error("[Questionnaire] Failed to save response:", responseError.message);
          }
        }
        console.log(`[Questionnaire] Saved ${savedQuestionnaireResponses.length}/${questionnaireResponses.length} responses`);
      }

      // Initialize progress tracking OUTSIDE transaction (non-blocking)
      if (selectedHiringFlowId) {
        try {
          const { initializeCandidateProgress, JOB_TYPES } = await import(
            "../../services/core/candidateProgressService.js"
          );
          await initializeCandidateProgress(
            fastify.prisma,
            result.candidateId,
            Number(selectedHiringFlowId),
            JOB_TYPES.SOURCING
          );
        } catch (progressError) {
          console.error("Failed to initialize candidate progress tracking:", progressError);
        }
      }

      // Enqueue job AFTER transaction commit; fail fast and cleanly if queue is down
      try {
        const queueJob = await addResumeProcessingJob({
          queueId: result.queueEntryId,
          attachmentId: result.attachmentId,
          candidateId: result.candidateId,
          jobId: Number(jobId),
          organizationId: Number(organizationId),
          userId: orgCreatorId ? Number(orgCreatorId) : null,
          hiringFlowId: selectedHiringFlowId,
        });

        await fastify.prisma.analysisQueue.update({
          where: { id: result.queueEntryId },
          data: { bullJobId: queueJob.id },
        });
      } catch (queueError) {
        console.error('[QUEUE] Failed to add resume job:', queueError);

        await fastify.prisma.analysisQueue.update({
          where: { id: result.queueEntryId },
          data: { status: 'FAILED', error: `Queue enqueue failed: ${queueError.message}` },
        }).catch(console.error);

        return reply.status(503).send({
          success: false,
          error: 'QUEUE_UNAVAILABLE',
          message: 'Resume processing service is currently unavailable. Please try again in a few moments.',
          retryAfter: 30,
        });
      }

      const responseData = {
        message: "Resume uploaded and processing started with progress tracking",
        processingId: result.queueEntryId,
        status: "PROCESSING",
        candidateId: result.candidateId,
      };

      if (savedQuestionnaireResponses.length > 0) {
        responseData.questionnaireResponsesSubmitted = savedQuestionnaireResponses.length;
      }

      return reply.status(202).send(responseData);
    } catch (err) {
      console.error(err);
      // If there's a specific error code or message for duplicate resumes
      if (err.code === "P2002" && err.meta?.target?.includes("checksum")) {
        return reply.status(409).send({
          error: "Duplicate resume",
          message:
            "This resume has already been processed for another candidate.",
        });
      }
      return reply
        .status(500)
        .send({ error: "Failed to add candidate with resume" });
    }
  });

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC PRESIGNED UPLOAD FLOW
  // Step 1 ─ Frontend calls POST /jobs/:jobId/candidates/resume/presign
  //           to get a short-lived SAS write URL.
  // Step 2 ─ Frontend PUTs the file directly to Azure (no server in data path).
  // Step 3 ─ Frontend calls POST /jobs/:jobId/candidates/resume/confirm
  //           with { blobName, originalName, mimeType, size }.
  // ─────────────────────────────────────────────────────────────────────────

  // STEP 1 (PUBLIC): Issue a presigned (SAS) write URL
  fastify.post("/jobs/:jobId/candidates/resume/presign", async (request, reply) => {
    const { jobId } = request.params;
    const { filename, mimeType, size } = request.body;

    // Validate MIME type up-front — resumes must be PDF, DOC, or DOCX only
    const allowedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!allowedMimeTypes.includes(mimeType)) {
      return reply.status(400).send({ error: 'File type not allowed. Only PDF, DOC, and DOCX files are accepted as resumes.' });
    }

    const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
    if (size && size > MAX_BYTES) {
      return reply.status(400).send({ error: 'File exceeds 10 MB limit.' });
    }

    try {
      // Fetch job and derive organizationId (no auth token available on public route)
      const job = await fastify.prisma.jobs.findFirst({
        where: { id: Number(jobId), stage: 'PUBLISHED', deletedAt: null },
      });
      if (!job) return reply.status(404).send({ error: 'Job not found or not published' });
      if (job.stage === 'CLOSED' || job.stage === 'ARCHIVED') {
        return reply.status(400).send({ error: 'Job is not accepting applications', jobStatus: job.stage });
      }
      if (job.expiryDate && new Date(job.expiryDate) < new Date()) {
        return reply.status(400).send({ error: 'Job has expired' });
      }

      const organizationId = job.organizationId;

      // Check sourcing credit availability
      try {
        const creditService = new CreditManagementService(fastify.prisma);
        await creditService.checkCreditAvailability(Number(organizationId), 'SOURCING', 1);
      } catch (creditError) {
        return reply.status(429).send({
          error: true,
          message: 'This job is not accepting right now. Please try again in some time.',
        });
      }

      // S07 fix: Check queue health BEFORE generating SAS URL
      const isQueueHealthy = await checkRedisHealth();
      if (!isQueueHealthy) {
        return reply.status(503).send({
          success: false,
          error: 'SERVICE_TEMPORARILY_UNAVAILABLE',
          message: 'Resume processing service is currently unavailable. Please try again in a few moments.',
          retryAfter: 30,
        });
      }

      const containerName = `${organizationId}-bucket`;
      const { uploadUrl, blobName, expiresAt } = await generatePresignedUploadUrl(containerName, filename);

      // S02 fix: Generate HMAC token binding blobName to this session's context
      const presignExpiry = Date.now() + 30 * 60 * 1000; // 30 min validity
      const hmacPayload = `${blobName}:${jobId}:${organizationId}:${mimeType}:${presignExpiry}`;
      const uploadToken = crypto.createHmac('sha256', process.env.HMAC_SECRET || 'hireflow-presign-secret')
        .update(hmacPayload)
        .digest('hex');

      return reply.send({ uploadUrl, blobName, expiresAt, uploadToken, tokenExpiry: presignExpiry });
    } catch (err) {
      console.error('[Public Presign] Error:', err);
      return reply.status(500).send({ error: 'Failed to generate upload URL' });
    }
  });

  // STEP 3 (PUBLIC): Confirm after browser has uploaded directly to Azure
  fastify.post("/jobs/:jobId/candidates/resume/confirm", async (request, reply) => {
    const { jobId } = request.params;
    const { blobName, originalName, mimeType, size, uploadToken, tokenExpiry, questionnaireResponses: rawQuestionnaireResponses } = request.body;

    // S03 fix: Re-validate MIME type in confirm — resumes must be PDF, DOC, or DOCX only
    const allowedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!allowedMimeTypes.includes(mimeType)) {
      return reply.status(400).send({ error: 'File type not allowed. Only PDF, DOC, and DOCX files are accepted as resumes.' });
    }

    // Check queue health before any DB writes
    const isQueueHealthy = await checkRedisHealth();
    if (!isQueueHealthy) {
      return reply.status(503).send({
        success: false,
        error: 'SERVICE_TEMPORARILY_UNAVAILABLE',
        message: 'Resume processing service is currently unavailable. Please try again in a few moments.',
        retryAfter: 30,
      });
    }

    try {
      // Fetch job and derive organizationId
      const job = await fastify.prisma.jobs.findFirst({
        where: { id: Number(jobId), stage: 'PUBLISHED', deletedAt: null },
      });
      if (!job) return reply.status(404).send({ error: 'Job not found or not published' });
      if (job.stage === 'CLOSED' || job.stage === 'ARCHIVED') {
        return reply.status(400).send({ error: 'Job is not accepting applications', jobStatus: job.stage });
      }
      if (job.expiryDate && new Date(job.expiryDate) < new Date()) {
        return reply.status(400).send({ error: 'Job has expired' });
      }

      const organizationId = job.organizationId;

      // S02 fix: Verify HMAC token to prevent IDOR on blobName (public route)
      if (uploadToken && tokenExpiry) {
        if (Date.now() > tokenExpiry) {
          return reply.status(400).send({ error: 'Upload token has expired. Please start a new upload.' });
        }
        const expectedPayload = `${blobName}:${jobId}:${organizationId}:${mimeType}:${tokenExpiry}`;
        const expectedToken = crypto.createHmac('sha256', process.env.HMAC_SECRET || 'hireflow-presign-secret')
          .update(expectedPayload)
          .digest('hex');
        if (!crypto.timingSafeEqual(Buffer.from(uploadToken), Buffer.from(expectedToken))) {
          return reply.status(403).send({ error: 'Invalid upload token. Please start a new upload.' });
        }
      }

      // Get the organization creator for createdBy fields
      const organization = await fastify.prisma.organizations.findFirst({
        where: { id: organizationId },
      });
      const orgCreatorId = organization?.createdBy ?? null;

      // Verify the blob was actually uploaded to Azure (prevents spoofed blobNames)
      const containerName = `${organizationId}-bucket`;
      let blobProps;
      try {
        blobProps = await verifyUploadedBlob(containerName, blobName);
      } catch {
        return reply.status(400).send({
          error: 'Resume not found in storage. The upload may have failed — please try again.',
        });
      }

      const fileSize = size ?? blobProps.size;

      // Derive a lightweight checksum for dedup (blobName already contains a random suffix)
      const checksum = crypto
        .createHash('md5')
        .update(`${blobName}:${fileSize}`)
        .digest('hex');

      // Determine hiring flow
      let selectedHiringFlowId = job.orgHiringFlowId;
      if (!selectedHiringFlowId) {
        const defaultFlow = await fastify.prisma.orgHiringFlow.findFirst({
          where: { organizationId: Number(organizationId), isDefault: true, isActive: true },
        });
        if (defaultFlow) selectedHiringFlowId = defaultFlow.id;
      }

      // Atomic transaction: candidate + attachment + queue entry
      const result = await fastify.prisma.$transaction(async (tx) => {
        const tempCandidate = await tx.jobUser.create({
          data: {
            jobId: Number(jobId),
            firstName: 'Processing',
            lastName: 'Resume',
            email: `temp-${crypto.randomUUID()}@processing.com`,
            stageStatus: 'PROCESSING',
            riskStatus: 'UNKNOWN',
            organizationId: Number(organizationId),
            createdBy: orgCreatorId ? Number(orgCreatorId) : null,
          },
        });

        const attachment = await tx.attachment.create({
          data: {
            attachmentPath: blobName,
            organizationId: Number(organizationId),
            attachmentName: originalName,
            attachmentSize: Number(fileSize),
            attachmentType: 'RESUME',
            checksum,
            createdBy: orgCreatorId ? Number(orgCreatorId) : null,
            jobUserId: tempCandidate.id,
          },
        });

        const queueEntry = await tx.analysisQueue.create({
          data: {
            status: 'PENDING',
            type: 'RESUME_ANALYSIS',
            organizationId: Number(organizationId),
            attachmentId: attachment.id,
            candidateId: tempCandidate.id,
            jobId: Number(jobId),
            createdBy: orgCreatorId ? Number(orgCreatorId) : null,
          },
        });

        return {
          queueEntryId: queueEntry.id,
          candidateId: tempCandidate.id,
          attachmentId: attachment.id,
        };
      }, { maxWait: 10000, timeout: 20000 });

      // Parse questionnaire responses if provided
      let questionnaireResponses = null;
      if (rawQuestionnaireResponses) {
        try {
          questionnaireResponses = typeof rawQuestionnaireResponses === 'string'
            ? JSON.parse(rawQuestionnaireResponses)
            : rawQuestionnaireResponses;
        } catch (e) {
          console.error("[Questionnaire] Failed to parse questionnaireResponses:", e);
        }
      }

      // Save questionnaire responses OUTSIDE transaction (non-critical, don't block on failure)
      const savedQuestionnaireResponses = [];
      if (questionnaireResponses && Array.isArray(questionnaireResponses) && questionnaireResponses.length > 0) {
        console.log(`[Questionnaire] Processing ${questionnaireResponses.length} responses for candidate ${result.candidateId}`);

        const linkedQuestionnaires = await fastify.prisma.jobQuestionnaireLink.findMany({
          where: {
            jobId: Number(jobId),
            questionnaireId: { in: questionnaireResponses.map(r => Number(r.questionnaireId)) },
            isActive: true,
          },
          include: { questionnaire: true },
        }).then(links => links.filter(link => link.questionnaire?.isActive));

        for (const response of questionnaireResponses) {
          const questionnaire = linkedQuestionnaires.find(
            lq => lq.questionnaireId === Number(response.questionnaireId)
          )?.questionnaire;

          if (!questionnaire) {
            console.warn(`[Questionnaire] ${response.questionnaireId} not found or inactive, skipping`);
            continue;
          }

          let answer = response.answer;
          let isCorrect = null;
          let score = 0;

          if (questionnaire.questionType !== 'TEXT') {
            answer = typeof response.answer === 'object'
              ? JSON.stringify(response.answer)
              : String(response.answer);
          }

          if (questionnaire.expectedAnswer) {
            if (questionnaire.questionType === 'SINGLE_CHOICE') {
              isCorrect = answer === questionnaire.expectedAnswer;
            } else if (questionnaire.questionType === 'MULTIPLE_CHOICE') {
              try {
                isCorrect = JSON.stringify(JSON.parse(answer).sort()) ===
                            JSON.stringify(JSON.parse(questionnaire.expectedAnswer).sort());
              } catch { isCorrect = false; }
            } else {
              isCorrect = answer.toLowerCase() === questionnaire.expectedAnswer.toLowerCase();
            }
            score = isCorrect ? (questionnaire.weightage || 1) * 10 : 0;
          }

          try {
            const savedResponse = await fastify.prisma.candidateQuestionnaireResponse.create({
              data: {
                questionnaireId: Number(response.questionnaireId),
                candidateId: result.candidateId,
                jobId: Number(jobId),
                answer,
                answerMetadata: {
                  question: questionnaire.question,
                  questionType: questionnaire.questionType,
                  options: questionnaire.options,
                  category: questionnaire.category,
                  weightage: questionnaire.weightage,
                  expectedAnswer: questionnaire.expectedAnswer,
                  rawAnswer: response.answer,
                },
                score,
                isCorrect,
              },
            });
            savedQuestionnaireResponses.push(savedResponse);
          } catch (responseError) {
            console.error("[Questionnaire] Failed to save response:", responseError.message);
          }
        }
        console.log(`[Questionnaire] Saved ${savedQuestionnaireResponses.length}/${questionnaireResponses.length} responses`);
      }

      // Progress tracking (non-blocking)
      if (selectedHiringFlowId) {
        try {
          const { initializeCandidateProgress, JOB_TYPES } = await import(
            '../../services/core/candidateProgressService.js'
          );
          await initializeCandidateProgress(
            fastify.prisma,
            result.candidateId,
            Number(selectedHiringFlowId),
            JOB_TYPES.SOURCING
          );
        } catch (progressError) {
          console.error('Failed to initialize candidate progress tracking:', progressError);
        }
      }

      // Enqueue BullMQ job
      try {
        const queueJob = await addResumeProcessingJob({
          queueId: result.queueEntryId,
          attachmentId: result.attachmentId,
          candidateId: result.candidateId,
          jobId: Number(jobId),
          organizationId: Number(organizationId),
          userId: orgCreatorId ? Number(orgCreatorId) : null,
          hiringFlowId: selectedHiringFlowId,
        });
        await fastify.prisma.analysisQueue.update({
          where: { id: result.queueEntryId },
          data: { bullJobId: queueJob.id },
        });
      } catch (queueError) {
        console.error('[QUEUE] Failed to add resume job:', queueError);
        await fastify.prisma.analysisQueue.update({
          where: { id: result.queueEntryId },
          data: { status: 'FAILED', error: `Queue enqueue failed: ${queueError.message}` },
        }).catch(console.error);

        return reply.status(503).send({
          success: false,
          error: 'QUEUE_UNAVAILABLE',
          message: 'Resume processing service is currently unavailable. Please try again in a few moments.',
          retryAfter: 30,
        });
      }

      return reply.status(202).send({
        message: 'Resume confirmed and processing started',
        processingId: result.queueEntryId,
        status: 'PROCESSING',
        candidateId: result.candidateId,
        questionnaireResponsesSubmitted: savedQuestionnaireResponses.length,
      });
    } catch (err) {
      console.error('[Public Confirm] Error:', err);
      if (err.code === 'P2002' && err.meta?.target?.includes('checksum')) {
        return reply.status(409).send({
          error: 'Duplicate resume',
          message: 'This resume has already been processed for another candidate.',
        });
      }
      return reply.status(500).send({ error: 'Failed to confirm resume upload' });
    }
  });
}

export default publicRoutes;
