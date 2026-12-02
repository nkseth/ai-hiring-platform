import {
  addCandidateSchema,
  addCandidateWithResumeSchema,
  getResumeProcessingStatusSchema,
  getCandidatesSchema,
  getCandidateSchema,
  updateCandidateSchema,
  updateCandidateContactSchema,
  getCandidateProgressSchema,
  getCandidatesByStageSchema,
  getCandidateStatisticsSchema,
  checkEmailExistsSchema,
  advanceCandidateSchema,
  viewCandidateResumeSchema,
  presignResumeUploadSchema,
  confirmResumeUploadSchema,
} from "./schema.js";

import { uploadSingleFile, getFileAccessUrl, generatePresignedUploadUrl, verifyUploadedBlob } from "../../services/integration/uploadService.js";
import crypto from "crypto";
import { checkRedisHealth } from "../../lib/redis/connectionManager.js";
import { getJobStatus, addResumeProcessingJob } from "../../scripts/bullQueueService.js";
import { makeCodexRequest } from "../codex/codex-request.js";
import offerRoutes from "./offerRouter.js";
import screeningManagementRoutes from "./screening-management.js";
import registerJobCandidatesFilterRoute from "./jobCandidatesFilterRoute.js";
import { advanceCandidateStage } from "../../services/core/advanceCandidateStage.js";

import fastifyMultipart from "@fastify/multipart";

async function candidateRoutes(fastify, options) {
  fastify.register(fastifyMultipart, {
    limits: {
      fileSize: 10000000, // 10MB
    },
  });


  fastify.post(
    "/jobs/:jobId/candidates",
    {
      schema: addCandidateSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;
      const {
        firstName,
        lastName,
        email,
        phone,
        skills,
        education,
        currentCompany,
        currentPosition,
        expectedSalary,
        notes,
        hiringFlowId, // Extract hiringFlowId if provided
      } = request.body;
      const organizationId = request.user.organizationId;

      try {
        // Check if job exists and belongs to the organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
          include: {
            OrgHiringFlow: true, // Include hiring flow data if available
          },
        });

        if (!job) {
          return reply.status(404).send({
            error: "Job not found or you do not have access to this job",
          });
        }

        // Check if job is closed or archived
        if (job.stage === 'CLOSED' || job.stage === 'ARCHIVED') {
          return reply.status(400).send({
            error: "Job is not accepting applications",
            message: "Cannot add candidates to a closed or archived job. Please reopen the job to continue adding candidates.",
            jobStatus: job.stage
          });
        }

        // Additional check for expired jobs
        const currentDate = new Date();
        if (job.expiryDate && new Date(job.expiryDate) < currentDate) {
          return reply.status(400).send({
            error: "Job has expired",
            message: "Cannot add candidates to an expired job. Please extend the expiry date to continue adding candidates.",
            expiryDate: job.expiryDate
          });
        }

        // Before creating the candidate, check if one with the same email already exists for this job
        // Exclude soft-deleted candidates to allow re-adding them
        const existingCandidate = await fastify.prisma.jobUser.findFirst({
          where: {
            jobId: Number(jobId),
            email: email,
            organizationId: Number(organizationId),
            deletedAt: null, // Only check for active (non-deleted) candidates
          },
        });

        if (existingCandidate) {
          return reply.status(409).send({
            error: "Duplicate candidate",
            message: "A candidate with this email already exists for this job",
          });
        }

        // Add user as a candidate for the job
        const candidate = await fastify.prisma.jobUser.create({
          data: {
            jobId: Number(jobId),
            firstName,
            lastName,
            email,
            phone,
            stageStatus: "APPLIED",
            riskStatus: "LOW",
            skills,
            education,
            currentCompany,
            currentPosition,
            expectedSalary,
            organizationId: Number(organizationId),
          },
        });

        let candidateProgress = null;

        // Initialize progress tracking if a hiring flow is available
        if (selectedHiringFlowId) {
          try {
            // Import the candidate progress service
            const { initializeCandidateProgress, JOB_TYPES } = await import(
              "../../services/core/candidateProgressService.js"
            );

            // Use our new helper function to create the complete progress structure
            candidateProgress = await initializeCandidateProgress(
              fastify.prisma,
              candidate.id,
              Number(selectedHiringFlowId),
              JOB_TYPES.SOURCING // Default job type, can be made dynamic
            );
          } catch (progressError) {
            console.error(
              "Failed to initialize candidate progress tracking:",
              progressError
            );
            // We don't fail the whole request if progress tracking initialization fails
          }
        }

        return reply.status(201).send({
          message: "Candidate added successfully with progress tracking",
          candidate: {
            ...candidate,
            progress: candidateProgress,
          },
        });
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to add candidate to job" });
      }
    }
  );

  // Add candidate to job with resume
  fastify.post(
    "/jobs/:jobId/candidates/resume",
    {
      schema: addCandidateWithResumeSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.checkSourcingCredit,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;
      let hiringFlowId = 0; // Extract hiringFlowId if provided
      const organizationId = request.user.organizationId;
      
      // CRITICAL: Check queue health BEFORE any database operations
      const isQueueHealthy = await checkRedisHealth();
      
      if (!isQueueHealthy) {
        return reply.status(503).send({
          success: false,
          error: 'SERVICE_TEMPORARILY_UNAVAILABLE',
          message: 'Resume processing service is currently unavailable. Please try again in a few moments.',
          userMessage: 'We are experiencing technical difficulties with our processing system. Your resume cannot be processed right now. Please wait a moment and try again.',
          retryAfter: 30,
          technical: 'Queue connection unhealthy - preventing orphaned records'
        });
      }
      
      try {
        // Check if job exists and belongs to the organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });
        if (!job) {
          return reply.status(404).send({
            error: "Job not found or you do not have access to this job",
          });
        }

        // Check if job is closed or archived
        if (job.stage === 'CLOSED' || job.stage === 'ARCHIVED') {
          return reply.status(400).send({
            error: "Job is not accepting applications",
            message: "Cannot add candidates to a closed or archived job. Please reopen the job to continue adding candidates.",
            jobStatus: job.stage
          });
        }

        // Additional check for expired jobs
        const currentDate = new Date();
        if (job.expiryDate && new Date(job.expiryDate) < currentDate) {
          return reply.status(400).send({
            error: "Job has expired",
            message: "Cannot add candidates to an expired job. Please extend the expiry date to continue adding candidates.",
            expiryDate: job.expiryDate
          });
        }

        hiringFlowId = job.orgHiringFlowId;

        // Parse the multipart form data
        const file = await request.file();
        if (!file) {
          return reply
            .status(400)
            .send({ error: "No file or form data provided" });
        }

        // Upload the resume file to storage first (this is the only slow part, but must be done before DB writes)
        const containerName = `${organizationId}-bucket`;
        const uploaded = await uploadSingleFile(file, containerName);

        // Check if this resume has already been processed for this job
        // Exclude soft-deleted candidates to allow re-adding them
        const existingAttachment = await fastify.prisma.attachment.findFirst({
          where: {
            checksum: uploaded.checksum,
            JobUser: {
              jobId: Number(jobId),
              organizationId: Number(organizationId),
              stageStatus: { not: "PROCESSING" }, // Exclude temporary processing candidates
              deletedAt: null, // Only check for active (non-deleted) candidates
            },
          },
          include: {
            JobUser: true,
          },
        });

        if (existingAttachment && existingAttachment.JobUser.firstName !== "Processing") {
          // Resume already processed for this job
          return reply.status(409).send({
            error: "Resume already processed",
            message: "This resume has already been processed for this job.",
            candidateId: existingAttachment.JobUser?.id,
          });
        }

        // Create candidate, attachment, and queue entry in a SHORT transaction
        const size = Number.isFinite(uploaded?.size) ? uploaded.size : 0;
        const result = await fastify.prisma.$transaction(async (tx) => {
          const tempCandidate = await tx.jobUser.create({
            data: {
              jobId: Number(jobId),
              firstName: "Processing",
              lastName: "Resume",
              email: `temp-${crypto.randomUUID()}@hireflow.example.com`,
              stageStatus: "PROCESSING",
              riskStatus: "UNKNOWN",
              organizationId: Number(organizationId),
              createdBy: request.user.id,
            },
          });

          const attachment = await tx.attachment.upsert({
            where: { id: existingAttachment?.id || 0 },
            create: {
              attachmentPath: uploaded.filename,
              organizationId: Number(organizationId),
              attachmentName: file.filename,
              attachmentSize: Number(size),
              attachmentType: "RESUME",
              checksum: uploaded.checksum,
              createdBy: request.user.id,
              jobUserId: tempCandidate.id,
            },
            update: {
              attachmentPath: uploaded.filename,
              organizationId: Number(organizationId),
              attachmentName: file.filename,
              attachmentSize: Number(size),
              attachmentType: "RESUME",
              checksum: uploaded.checksum,
              createdBy: request.user.id,
              jobUserId: tempCandidate.id,
            },
          });

          const queueEntry = await tx.analysisQueue.create({
            data: {
              status: "PENDING",
              type: "RESUME_ANALYSIS",
              organizationId: Number(organizationId),
              attachmentId: attachment.id,
              candidateId: tempCandidate.id,
              jobId: Number(jobId),
              createdBy: request.user.id,
            },
          });

          // Determine which hiring flow to use
          let selectedHiringFlowId = hiringFlowId || job.orgHiringFlowId;

          if (!selectedHiringFlowId) {
            const defaultFlow = await tx.orgHiringFlow.findFirst({
              where: {
                organizationId: Number(organizationId),
                isDefault: true,
                isActive: true,
              },
            });

            if (defaultFlow) {
              selectedHiringFlowId = defaultFlow.id;
            }
          }

          return {
            queueEntryId: queueEntry.id,
            candidateId: tempCandidate.id,
            attachmentId: attachment.id,
            selectedHiringFlowId,
          };
        }, {
          maxWait: 10000,
          timeout: 20000
        });

        // Initialize progress tracking OUTSIDE the transaction (non-blocking)
        if (result.selectedHiringFlowId) {
          try {
            const { initializeCandidateProgress, JOB_TYPES } = await import(
              "../../services/core/candidateProgressService.js"
            );

            await initializeCandidateProgress(
              fastify.prisma,
              result.candidateId,
              Number(result.selectedHiringFlowId),
              JOB_TYPES.SOURCING
            );
          } catch (progressError) {
            console.error(
              "Failed to initialize candidate progress tracking:",
              progressError
            );
          }
        }

        // Enqueue job AFTER commit; update queue record with Bull job ID
        try {
          const queueJob = await addResumeProcessingJob({
            queueId: result.queueEntryId,
            attachmentId: result.attachmentId,
            candidateId: result.candidateId,
            jobId: Number(jobId),
            organizationId: Number(organizationId),
            userId: request.user.id,
            hiringFlowId: result.selectedHiringFlowId,
          });

          await fastify.prisma.analysisQueue.update({
            where: { id: result.queueEntryId },
            data: { bullJobId: queueJob.id },
          });
        } catch (queueError) {
          console.error('[QUEUE] Failed to add resume job:', queueError);

          await fastify.prisma.analysisQueue.update({
            where: { id: result.queueEntryId },
            data: {
              status: "FAILED",
              error: `Queue enqueue failed: ${queueError.message}`,
            },
          }).catch(console.error);
        }

        return reply.status(202).send({
          message:
            "Resume uploaded and processing started with progress tracking",
          processingId: result.queueEntryId,
          status: "PROCESSING",
          candidateId: result.candidateId,
        });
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
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // PRESIGNED UPLOAD FLOW  (browser uploads directly to Azure, server stays
  // out of the data path)
  //
  // Step 1 ─ Frontend calls POST /jobs/:jobId/candidates/resume/presign
  //           to get a short-lived write URL.
  // Step 2 ─ Frontend PUTs the file directly to that URL (no server involved).
  // Step 3 ─ Frontend calls POST /jobs/:jobId/candidates/resume/confirm
  //           with { blobName, originalName, mimeType, size }.
  // Step 4 ─ Server verifies the blob exists, then runs the same pipeline
  //           as the direct-upload route (DB + BullMQ).
  // ─────────────────────────────────────────────────────────────────────────

  // STEP 1: Issue a presigned (SAS) write URL
  fastify.post(
    "/jobs/:jobId/candidates/resume/presign",
    {
      schema: presignResumeUploadSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.checkSourcingCredit,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;
      const { filename, mimeType, size } = request.body;
      const organizationId = request.user.organizationId;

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
      if (size > MAX_BYTES) {
        return reply.status(400).send({ error: 'File exceeds 10 MB limit.' });
      }

      // Validate job exists and is open
      const job = await fastify.prisma.jobs.findFirst({
        where: { id: Number(jobId), organizationId: Number(organizationId), deletedAt: null },
      });
      if (!job) return reply.status(404).send({ error: 'Job not found' });
      if (job.stage === 'CLOSED' || job.stage === 'ARCHIVED') {
        return reply.status(400).send({ error: 'Job is not accepting applications', jobStatus: job.stage });
      }
      if (job.expiryDate && new Date(job.expiryDate) < new Date()) {
        return reply.status(400).send({ error: 'Job has expired' });
      }

      // S07 fix: Check queue health BEFORE generating SAS URL to prevent orphaned blobs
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
    }
  );

  // STEP 3: Confirm after browser has finished uploading directly to Azure
  fastify.post(
    "/jobs/:jobId/candidates/resume/confirm",
    {
      schema: confirmResumeUploadSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;
      const { blobName, originalName, mimeType, size, uploadToken, tokenExpiry } = request.body;
      const organizationId = request.user.organizationId;

      // S03 fix: Re-validate MIME type in confirm (don't trust client after presign) — resumes only
      const allowedMimeTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ];
      if (!allowedMimeTypes.includes(mimeType)) {
        return reply.status(400).send({ error: 'File type not allowed. Only PDF, DOC, and DOCX files are accepted as resumes.' });
      }

      // S02 fix: Verify HMAC token to prevent IDOR on blobName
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
        // Validate job
        const job = await fastify.prisma.jobs.findFirst({
          where: { id: Number(jobId), organizationId: Number(organizationId), deletedAt: null },
        });
        if (!job) return reply.status(404).send({ error: 'Job not found' });
        if (job.stage === 'CLOSED' || job.stage === 'ARCHIVED') {
          return reply.status(400).send({ error: 'Job is not accepting applications', jobStatus: job.stage });
        }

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

        // Compute checksum from Azure (MD5 is stored as blob metadata if Azure calculated it)
        // We derive a lightweight checksum from blobName + size for dedup purposes here.
        // Full MD5 would require downloading the blob; blobName already contains a random suffix
        // so collisions are practically impossible.
        const checksum = crypto
          .createHash('md5')
          .update(`${blobName}:${fileSize}`)
          .digest('hex');

        const hiringFlowId = job.orgHiringFlowId;

        // Create temp candidate + attachment + queue entry in one short transaction
        const result = await fastify.prisma.$transaction(async (tx) => {
          const tempCandidate = await tx.jobUser.create({
            data: {
              jobId: Number(jobId),
              firstName: 'Processing',
              lastName: 'Resume',
              email: `temp-${crypto.randomUUID()}@hireflow.example.com`,
              stageStatus: 'PROCESSING',
              riskStatus: 'UNKNOWN',
              organizationId: Number(organizationId),
              createdBy: request.user.id,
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
              createdBy: request.user.id,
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
              createdBy: request.user.id,
            },
          });

          let selectedHiringFlowId = hiringFlowId;
          if (!selectedHiringFlowId) {
            const defaultFlow = await tx.orgHiringFlow.findFirst({
              where: { organizationId: Number(organizationId), isDefault: true, isActive: true },
            });
            if (defaultFlow) selectedHiringFlowId = defaultFlow.id;
          }

          return { queueEntryId: queueEntry.id, candidateId: tempCandidate.id, attachmentId: attachment.id, selectedHiringFlowId };
        }, { maxWait: 10000, timeout: 20000 });

        // Progress tracking (non-blocking)
        if (result.selectedHiringFlowId) {
          try {
            const { initializeCandidateProgress, JOB_TYPES } = await import(
              '../../services/core/candidateProgressService.js'
            );
            await initializeCandidateProgress(
              fastify.prisma,
              result.candidateId,
              Number(result.selectedHiringFlowId),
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
            userId: request.user.id,
            hiringFlowId: result.selectedHiringFlowId,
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
        }

        return reply.status(202).send({
          message: 'Resume confirmed and processing started',
          processingId: result.queueEntryId,
          status: 'PROCESSING',
          candidateId: result.candidateId,
        });
      } catch (err) {
        console.error(err);
        return reply.status(500).send({ error: 'Failed to confirm resume upload' });
      }
    }
  );

  // Get candidate by ID with progress (updated for consistent response structure)
  fastify.get(
    "/:id",
    {
      schema: getCandidateSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const candidateId = Number(request.params.id);
      const organizationId = request.user.organizationId;

      // Use the same includeOptions as /jobs/:jobId/candidates
      const includeOptions = {
        candidateProgress: {
          include: {
            stageProgressItems: {
              select: {
                id: true,
                name: true,
                description: true,
                stageType: true,
                status: true,
                startedAt: true,
                completedAt: true,
                stageScore: true,
                attempts: {
                  orderBy: { createdAt: "desc" },
                  take: 1,
                  select: {
                        id: true,
                        status: true,
                        queueId: true,
                        startedAt: true,
                        timeSpentSeconds: true,
                        attemptScore: true,
                        summaryFeedback: true,
                        feedbackVisibility: true,
                        completedAt: true,
                        processedData: true,
                      }
                },
              },
              orderBy: [{ stage: { stageOrder: "asc" } }],
            },
          },
        },
      };

      try {
        const candidate = await fastify.prisma.jobUser.findFirst({
          where: { id: candidateId, organizationId: Number(organizationId) },
          include: includeOptions,
        });
        if (!candidate) {
          return reply.status(404).send({ error: "Candidate not found" });
        }
        return { candidate };
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to retrieve candidate" });
      }
    }
  );

  fastify.put(
    "/:id",
    {
      schema: updateCandidateSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      try {
        const candidateId = Number(request.params.id);
        const {
          progressStatus, // Status for progress tracking (e.g., 'COMPLETED', 'FAILED')
          stageId, // Optional stage ID to update specifically
          levelId, // Optional level ID to update specifically
          stageScore, // Optional score for the stage
          feedbackNotes, // Optional feedback
          rejectionReason, // Optional reason for rejection
          autoAdvance = true, // Whether to auto-advance to next stage
          ...candidateData // Other candidate data to update
        } = request.body;

        // Import the candidate progress service
        const { advanceCandidateProgress, JOB_TYPES } = await import(
          "../../services/core/candidateProgressService.js"
        );

        // First, update the candidate data
        const updatedCandidate = await fastify.prisma.jobUser.update({
          where: { id: candidateId },
          data: candidateData,
        });

        let updatedProgress = null;

        // If progressStatus is provided, update the candidate's progress
        if (progressStatus) {
          try {
            updatedProgress = await advanceCandidateProgress(
              fastify.prisma,
              candidateId,
              progressStatus,
              {
                stageId,
                levelId,
                stageScore,
                feedbackNotes,
                rejectionReason,
                autoAdvance,
                jobType: JOB_TYPES.SOURCING // Default to sourcing, can be made dynamic based on job type
              },
              fastify // Pass fastify instance for auto-progression
            );
          } catch (progressError) {
            console.error("Error updating candidate progress:", progressError);
            // Continue with the response even if progress update fails
          }
        } else if (!progressStatus && (stageId || levelId)) {
          // If no progress status but stage or level ID provided, fetch the progress
          updatedProgress = await fastify.prisma.candidateProgress.findUnique({
            where: { jobUserId: candidateId },
            include: {
              currentStage: true,
              stageProgressItems: {
                include: {
                  stage: true,
                  attempts: {
                        select: {
                          id: true,
                          status: true,
                          attemptScore: true,
                          summaryFeedback: true,
                          feedbackVisibility: true,
                          startedAt: true,
                          completedAt: true,
                        },
                        orderBy: { createdAt: "desc" },
                        take: 1,
                      },
                },
              },
            },
          });
        }

        // Return the updated candidate with progress information if available
        return {
          ...updatedCandidate,
          progress: updatedProgress,
        };
      } catch (e) {
        if (e.code === "P2025") {
          return reply.code(404).send({ message: "Candidate not found" });
        }
        console.error("Error updating candidate:", e);
        throw e;
      }
    }
  );

  // Update candidate contact information (phone and email only)
  fastify.patch(
    "/:id/contact",
    {
      schema: updateCandidateContactSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      try {
        const candidateId = Number(request.params.id);
        const { email, phone } = request.body;

        // Validate that the candidate exists and get their jobId
        const existingCandidate = await fastify.prisma.jobUser.findUnique({
          where: { id: candidateId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            jobId: true, // Add jobId to the selection
            organizationId: true // Add organizationId to verify ownership
          },
        });

        if (!existingCandidate) {
          return reply.code(404).send({ error: "Candidate not found" });
        }

        // Verify the candidate belongs to the user's organization
        if (existingCandidate.organizationId !== request.user.organizationId) {
          return reply.code(403).send({ error: "Access denied to this candidate" });
        }

        // Prepare the data to update - only include fields that were provided
        const updateData = {};
        if (email !== undefined) updateData.email = email;
        if (phone !== undefined) updateData.phone = phone;

        // Check if email is unique (if being updated)
        // Exclude soft-deleted candidates to allow reusing their email
        if (email && email !== existingCandidate.email) {
          const emailExists = await fastify.prisma.jobUser.findFirst({
            where: {
              email: email,
              jobId: existingCandidate.jobId, // Use jobId from existing candidate
              organizationId: request.user.organizationId,
              id: { not: candidateId }, // Exclude current candidate
              deletedAt: null, // Only check for active (non-deleted) candidates
            },
          });

          if (emailExists) {
            return reply.code(400).send({
              error: "Email address is already in use by another candidate for this job"
            });
          }
        }

        // Check if phone number is unique (if being updated)
        // Exclude soft-deleted candidates to allow reusing their phone number
        if (phone && phone !== existingCandidate.phone) {
          const phoneExists = await fastify.prisma.jobUser.findFirst({
            where: {
              phone: phone,
              jobId: existingCandidate.jobId, // Use jobId from existing candidate
              organizationId: request.user.organizationId,
              id: { not: candidateId }, // Exclude current candidate
              deletedAt: null, // Only check for active (non-deleted) candidates
            },
          });

          if (phoneExists) {
            return reply.code(400).send({
              error: "Phone number is already in use by another candidate for this job"
            });
          }
        }

        // Update the candidate's contact information
        const updatedCandidate = await fastify.prisma.jobUser.update({
          where: { id: candidateId },
          data: updateData,
          select: {
            id: true,
            email: true,
            phone: true,
            firstName: true,
            lastName: true,
            updatedAt: true,
          },
        });

        return {
          ...updatedCandidate,
          message: "Contact information updated successfully",
        };
      } catch (error) {
        console.error("Error updating candidate contact information:", error);

        if (error.code === "P2025") {
          return reply.code(404).send({ error: "Candidate not found" });
        }

        return reply.code(500).send({
          error: "Failed to update candidate contact information"
        });
      }
    }
  );

  // Delete a candidate
  fastify.delete(
    "/:id",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const candidateId = Number(request.params.id);
      const organizationId = request.user.organizationId;

      try {
        // Check if the candidate exists and belongs to the organization
        const candidate = await fastify.prisma.jobUser.findFirst({
          where: {
            id: candidateId,
            organizationId: Number(organizationId),
            deletedAt: null,
          },
          select: {
            id: true,
            email: true,
            jobId: true,
            assessmentCandidateId: true,
          },
        });

        if (!candidate) {
          return reply.status(404).send({ error: "Candidate not found" });
        }

        // If candidate is registered in an assessment, check if they can be removed
        if (candidate.assessmentCandidateId) {
          // Get assessment ID from job settings
          const assessmentJobSetting = await fastify.prisma.jobSettings.findFirst({
            where: {
              jobId: candidate.jobId,
              settingType: "ASSESSMENT",
            },
            select: {
              metadata: true,
            },
          });

          if (assessmentJobSetting?.metadata?.assessment_id) {
            const assessmentId = assessmentJobSetting.metadata.assessment_id;

            try {
              // Prepare body data for Codex API to remove candidate
              const bodyData = {
                candidate_ids: [Number(candidate.assessmentCandidateId)],
                assessment_id: Number(assessmentId)
              };

              // Try to remove candidate from assessment
              const data = await makeCodexRequest(
                fastify,
                "candidates/remove-candidate",
                organizationId,
                request.user.id,
                "DELETE",
                bodyData
              );

              // Check if Codex API returned an error indicating candidate has started
              if (data && data.message === "All selected candidates have started") {
                // Only block deletion if candidate has actually started the assessment
                return reply.status(400).send({
                  error: "Cannot delete candidate",
                  message: "Candidate has already started their assessment and cannot be deleted",
                  reason: "ASSESSMENT_STARTED"
                });
              } else if (data && (data.status === false || data.error)) {
                // Log other Codex API errors but continue with deletion
                const errorMessage = data.message || data.error || "Unknown error from assessment service";
                console.warn(`Codex API error while removing candidate ${candidateId} from assessment: ${errorMessage}. Continuing with local deletion.`);
              } else {
                console.log(`Candidate ${candidateId} successfully removed from assessment ${assessmentId}`);
              }
            } catch (assessmentError) {
              // Log network or API errors but continue with local deletion
              console.warn(`Failed to communicate with Codex API while removing candidate ${candidateId} from assessment:`, assessmentError.message, ". Continuing with local deletion.");
            }
          }
        }

        // Soft delete the candidate by setting deletedAt timestamp
        await fastify.prisma.jobUser.update({
          where: { id: candidateId },
          data: {
            deletedAt: new Date(), // Set current timestamp for soft delete
            assessmentCandidateId: null, // Clear the assessment candidate ID
          },
        });

        return reply.status(204).send();
      } catch (err) {
        console.error(err);
        return reply.status(500).send({ error: "Failed to delete candidate" });
      }
    }
  );

  // Get candidate progress details (updated for consistent response structure)
  fastify.get(
    "/:id/progress",
    {
      schema: getCandidateProgressSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const candidateId = Number(request.params.id);
      const organizationId = request.user.organizationId;

      // Use the same includeOptions as /jobs/:jobId/candidates and /candidates/:id
      const includeOptions = {
        candidateProgress: {
          include: {
            stageProgressItems: {
              select: {
                id: true,
                name: true,
                description: true,
                stageType: true,
                status: true,
                startedAt: true,
                completedAt: true,
                stageScore: true,
                attempts: {
                  orderBy: { createdAt: "desc" },
                  take: 1,
                  select: {
                        id: true,
                        status: true,
                        queueId: true,
                        startedAt: true,
                        timeSpentSeconds: true,
                        attemptScore: true,
                        summaryFeedback: true,
                        feedbackVisibility: true,
                        completedAt: true,
                      }
                },
              },
              orderBy: [{ stage: { stageOrder: "asc" } }],
            },
          },
        },
      };

      try {
        // Fetch the candidate with progress using the same structure as /candidates/:id
        const candidate = await fastify.prisma.jobUser.findFirst({
          where: { id: candidateId, organizationId: Number(organizationId) },
          include: includeOptions,
        });
        if (!candidate) {
          return reply.code(404).send({
            message: "Candidate not found or not part of this organization",
          });
        }
        // Return the candidate in the same structure as /candidates/:id and /jobs/:jobId/candidates
        return { candidate };
      } catch (error) {
        console.error("Error fetching candidate progress:", error);
        return reply
          .code(500)
          .send({ message: "Failed to fetch candidate progress" });
      }
    }
  );

  // View candidate resume
  fastify.get(
    "/:id/resume",
    {
      schema: viewCandidateResumeSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const candidateId = Number(request.params.id);
      const organizationId = request.user.organizationId;

      try {
        // Fetch the candidate with their resume attachment
        const candidate = await fastify.prisma.jobUser.findFirst({
          where: {
            id: candidateId,
            organizationId: Number(organizationId),
            deletedAt: null,
          },
          include: {
            attachments: {
              where: {
                attachmentType: "RESUME",
              },
              orderBy: {
                createdAt: "desc",
              },
              take: 1,
            },
          },
        });

        if (!candidate) {
          return reply
            .status(404)
            .send({ error: "Candidate not found or access denied" });
        }

        // Check if candidate has a resume
        if (!candidate.attachments || candidate.attachments.length === 0) {
          return reply
            .status(404)
            .send({ error: "No resume found for this candidate" });
        }

        const attachment = candidate.attachments[0];
        const containerName = `${organizationId}-bucket`;

        // Get the file access URL using the attachmentPath
        const resumeUrl = await getFileAccessUrl(
          containerName,
          attachment.attachmentPath
        );

        return {
          candidateId: candidate.id,
          candidateName: `${candidate.firstName} ${candidate.lastName}`,
          resumeUrl,
          attachmentName: attachment.attachmentName,
          attachmentId: attachment.id,
        };
      } catch (error) {
        console.error("Error fetching candidate resume:", error);
        return reply
          .status(500)
          .send({ error: "Failed to retrieve candidate resume" });
      }
    }
  );

  // Get all candidates for a specific job with progress tracking
  fastify.get(
    "/jobs/:jobId/candidates",
    {
      schema: getCandidatesSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;
      const organizationId = request.user.organizationId;

      // Extract query params for filtering, pagination, and sorting
      const {
        search,
        stageStatus,
        riskStatus,
        currentStage,
        hiringStage,
        progressStatus,
        sortBy = "createdAt",
        sortOrder = "desc",
        page = 1,
        limit = 10,
        appliedDateFrom,
        appliedDateTo,
      } = request.query;
      console.log('Request query params:', request.query);
      try {
        console.log('=== GET CANDIDATES FOR JOB OPTIMIZED ===');
        console.log('JobId:', jobId, 'OrganizationId:', organizationId);
        console.log('Query params:', {
          search, stageStatus, riskStatus, currentStage, hiringStage, progressStatus,
          sortBy, sortOrder, page, limit, appliedDateFrom, appliedDateTo,
          includeProgress: request.query.includeProgress,
          includeProcessedData: request.query.includeProcessedData
        });

        // Check if the job exists and belongs to the organization - OPTIMIZED
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
          select: { id: true, title: true } // Only select what we need
        });

        if (!job) {
          console.log('Job not found or access denied');
          return reply.status(404).send({
            error: "Job not found or you do not have access to this job",
          });
        }

        console.log('Job found:', job.title);

        // Build the where clause based on query params
        const where = {
          jobId: Number(jobId),
          organizationId: Number(organizationId),
          deletedAt: null,
        };

        // Add search filter if provided
        if (search) {
          where.OR = [
            { firstName: { contains: search, mode: "insensitive" } },
            { lastName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { currentCompany: { contains: search, mode: "insensitive" } },
            { currentPosition: { contains: search, mode: "insensitive" } },
            { skills: { contains: search, mode: "insensitive" } },
          ];
        }

        // Add stage status filter if provided
        if (stageStatus) {
          where.stageStatus = stageStatus;
        }

        // Add risk status filter if provided
        if (riskStatus) {
          where.riskStatus = riskStatus;
        }

        // Add current stage filter if provided
        if (currentStage) {
          where.currentStage = currentStage;
        }

        if (appliedDateFrom || appliedDateTo) {
          const appliedDateFilter = {};

          if (appliedDateFrom) {
            appliedDateFilter.gte = new Date(appliedDateFrom);
          }

          if (appliedDateTo) {
            appliedDateFilter.lte = new Date(appliedDateTo);
          }

          where.createdAt = appliedDateFilter;
        }

        // Calculate pagination parameters
        const skip = (page - 1) * limit;

        // Prepare the select/include for Prisma query - FULL DATA LIKE BEFORE
        const includeOptions = {
          candidateProgress: {
            include: {
              stageProgressItems: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                  stageType: true,
                  status: true,
                  startedAt: true,
                  completedAt: true,
                  stageScore: true,
                  attempts: {
                  orderBy: { createdAt: "desc" },
                  take: 1,
                  select: {
                    id: true,
                    status: true,
                    queueId: true,
                    startedAt: true,
                    timeSpentSeconds: true,
                    attemptScore: true,
                    summaryFeedback: true,
                    feedbackVisibility: true,
                    completedAt: true,
                  },
                },
                },
                orderBy: [{ stage: { stageOrder: "asc" } }],
              },
            },
          },
        };

        // Handle hiring stage filter
        if (hiringStage) {
          const whereWithHiringStage = {
            ...where,
            candidateProgress: {
              stageProgressItems: {
                some: {
                  stage: {
                    stageType: hiringStage,
                  },
                  status: "IN_PROGRESS",
                },
              },
            },
          };

          console.log('Using hiring stage filter:', hiringStage);

          // Get total count with this filter - OPTIMIZED
          const startCount = Date.now();
          const totalFilteredCandidates = await fastify.prisma.jobUser.count({
            where: whereWithHiringStage,
          });
          console.log(`Hiring stage count query took: ${Date.now() - startCount}ms`);

          // Get filtered and paginated candidates - OPTIMIZED
          const startQuery = Date.now();
          const filteredCandidates = await fastify.prisma.jobUser.findMany({
            where: whereWithHiringStage,
            include: includeOptions,
            orderBy: [
              { [sortBy]: sortOrder },
              // Secondary sort by candidate progress creation date for consistency
              { candidateProgress: { createdAt: "asc" } },
            ],
            skip,
            take: limit,
          });
          console.log(`Hiring stage main query took: ${Date.now() - startQuery}ms`);
          console.log(`Returned ${filteredCandidates.length} candidates out of ${totalFilteredCandidates} total for hiring stage: ${hiringStage}`);

          return {
            total: totalFilteredCandidates,
            page,
            limit,
            candidates: filteredCandidates,
          };
        }

        if (progressStatus) {
          // We can now use a more optimized approach with Prisma's nested filtering
          const whereWithProgress = {
            ...where,
            candidateProgress: {
              status: progressStatus,
            },
          };

          console.log('Using progress status filter:', progressStatus);

          // Get total count with this filter - OPTIMIZED
          const startCount = Date.now();
          const totalFilteredCandidates = await fastify.prisma.jobUser.count({
            where: whereWithProgress,
          });
          console.log(`Count query took: ${Date.now() - startCount}ms`);

          // Get filtered and paginated candidates - OPTIMIZED
          const startQuery = Date.now();
          const filteredCandidates = await fastify.prisma.jobUser.findMany({
            where: whereWithProgress,
            include: includeOptions,
            orderBy: [
              { [sortBy]: sortOrder },
              // Secondary sort by candidate progress creation date for consistency
              { candidateProgress: { createdAt: "asc" } },
            ],
            skip,
            take: limit,
          });
          console.log(`Main query took: ${Date.now() - startQuery}ms`);
          console.log(`Returned ${filteredCandidates.length} candidates out of ${totalFilteredCandidates} total`);

          return {
            total: totalFilteredCandidates,
            page,
            limit,
            candidates: filteredCandidates,
          };
        }

        // Query total count for pagination info - OPTIMIZED
        const startCount = Date.now();
        const totalCandidates = await fastify.prisma.jobUser.count({ where });
        console.log(`Count query took: ${Date.now() - startCount}ms`);

        // Get the candidates with pagination, sorting, and all related data - OPTIMIZED
        const startQuery = Date.now();
        const candidates = await fastify.prisma.jobUser.findMany({
          where,
          include: includeOptions,
          orderBy: [
            { [sortBy]: sortOrder },
            // Secondary sort by candidate progress creation date for consistency
            { candidateProgress: { createdAt: "asc" } },
          ],
          skip,
          take: limit,
        });
        console.log(`Main query took: ${Date.now() - startQuery}ms`);
        console.log(`Returned ${candidates.length} candidates out of ${totalCandidates} total`);

        // Return candidates with pagination info
        return {
          total: totalCandidates,
          page,
          limit,
          candidates,
        };
      } catch (err) {
        console.error("Error fetching candidates:", err);
        return reply
          .status(500)
          .send({ error: "Failed to retrieve candidates" });
      }
    }
  );

  // Get all candidates for a specific stage in a hiring flow
  fastify.get(
    "/hiring-flow/:hiringFlowId/stage/:stageId/candidates",
    {
      schema: getCandidatesByStageSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { hiringFlowId, stageId } = request.params;
      const organizationId = request.user.organizationId;

      // Extract query params for pagination and sorting
      const {
        sortBy = "createdAt",
        sortOrder = "desc",
        page = 1,
        limit = 10,
      } = request.query;

      try {
        // Check if the hiring flow exists and belongs to the organization
        const hiringFlow = await fastify.prisma.orgHiringFlow.findFirst({
          where: {
            id: Number(hiringFlowId),
            organizationId: Number(organizationId),
          },
        });

        if (!hiringFlow) {
          return reply.status(404).send({
            error:
              "Hiring flow not found or you do not have access to this hiring flow",
          });
        }

        // Check if the stage exists in the hiring flow
        const stage = await fastify.prisma.hiringFlowStages.findFirst({
          where: {
            id: Number(stageId),
            orgHiringFlowId: Number(hiringFlowId),
          },
        });

        if (!stage) {
          return reply
            .status(404)
            .send({ error: "Stage not found in the specified hiring flow" });
        }

        // Calculate pagination parameters
        const skip = (page - 1) * limit;

        // Count candidates in this stage
        const totalCandidates = await fastify.prisma.stageProgress.count({
          where: {
            stageId: Number(stageId),
            status: "IN_PROGRESS",
            candidateProgress: {
              hiringFlowId: Number(hiringFlowId),
              jobUser: {
                organizationId: Number(organizationId),
              },
            },
          },
        });

        // Get all candidates currently in this stage
        const stageProgressItems = await fastify.prisma.stageProgress.findMany({
          where: {
            stageId: Number(stageId),
            status: "IN_PROGRESS",
            candidateProgress: {
              hiringFlowId: Number(hiringFlowId),
              jobUser: {
                organizationId: Number(organizationId),
              },
            },
          },
          include: {
            candidateProgress: {
              include: {
                jobUser: {
                  include: {
                    job: {
                      select: {
                        id: true,
                        title: true,
                      },
                    },
                    attachments: true,
                  },
                },
                hiringFlow: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
            attempts: {
                  select: {
                    id: true,
                    status: true,
                    attemptScore: true,
                    summaryFeedback: true,
                    feedbackVisibility: true,
                    completedAt: true,
                  },
                  orderBy: { createdAt: "desc" },
                  take: 1,
                },
          },
          orderBy: [
            { candidateProgress: { jobUser: { [sortBy]: sortOrder } } },
          ],
          skip,
          take: limit,
        });

        // Format the response to focus on candidates
        const candidates = stageProgressItems.map((item) => {
          return {
            stageProgressId: item.id,
            stageStatus: item.status,
            startedAt: item.startedAt,
            completedAt: item.completedAt,
            stageScore: item.stageScore,
            feedbackNotes: item.feedbackNotes,
            candidate: item.candidateProgress.jobUser,
            progressId: item.candidateProgress.id,
            progressStatus: item.candidateProgress.status,
            attempts: item.attempts || [],
          };
        });

        return {
          total: totalCandidates,
          page,
          limit,
          stageName: stage.stageName,
          stageType: stage.stageType,
          stageOrder: stage.stageOrder,
          candidates,
        };
      } catch (err) {
        console.error("Error fetching candidates by stage:", err);
        return reply
          .status(500)
          .send({ error: "Failed to retrieve candidates for this stage" });
      }
    }
  );

  // Get candidate statistics by stage for a job
  fastify.get(
    "/jobs/:jobId/candidate-stats",
    {
      schema: getCandidateStatisticsSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;
      const organizationId = request.user.organizationId;

      try {
        // Check if the job exists and belongs to the organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
          include: {
            OrgHiringFlow: true,
          },
        });

        if (!job) {
          return reply.status(404).send({
            error: "Job not found or you do not have access to this job",
          });
        }

        // Check if job has a hiring flow
        if (!job.OrgHiringFlow) {
          return reply
            .status(404)
            .send({ error: "No hiring flow associated with this job" });
        }

        const hiringFlowId = job.OrgHiringFlow.id;

        // Get all stages in the hiring flow
        const stages = await fastify.prisma.hiringFlowStages.findMany({
          where: {
            orgHiringFlowId: hiringFlowId,
          },
          orderBy: {
            stageOrder: "asc",
          },
        });

        // Get all candidates for this job
        const candidates = await fastify.prisma.jobUser.findMany({
          where: {
            jobId: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
          include: {
            candidateProgress: {
              include: {
                stageProgressItems: true,
              },
            },
          },
        });

        const totalCandidates = candidates.length;

        // Get all stage progress data in a single query to avoid connection pool exhaustion
        const allStageProgresses = await fastify.prisma.stageProgress.findMany({
          where: {
            status: "COMPLETED",
            startedAt: { not: null },
            completedAt: { not: null },
            candidateProgress: {
              jobUser: {
                jobId: Number(jobId),
                organizationId: Number(organizationId),
              },
            },
            stageId: {
              in: stages.map(stage => stage.id)
            }
          },
          select: {
            stageId: true,
            startedAt: true,
            completedAt: true,
          },
        });

        // Group stage progresses by stage ID for efficient lookup
        const stageProgressesByStageId = allStageProgresses.reduce((acc, sp) => {
          if (!acc[sp.stageId]) {
            acc[sp.stageId] = [];
          }
          acc[sp.stageId].push(sp);
          return acc;
        }, {});

        // Calculate stats for each stage using the batched data
        const stageStats = stages.map((stage) => {
          // Count candidates in different statuses for this stage
          const notStartedCount = candidates.filter((c) =>
            c.candidateProgress?.stageProgressItems.some(
              (sp) => sp.stageId === stage.id && sp.status === "NOT_STARTED"
            )
          ).length;

          const inProgressCount = candidates.filter((c) =>
            c.candidateProgress?.stageProgressItems.some(
              (sp) => sp.stageId === stage.id && sp.status === "IN_PROGRESS"
            )
          ).length;

          const completedCount = candidates.filter((c) =>
            c.candidateProgress?.stageProgressItems.some(
              (sp) => sp.stageId === stage.id && sp.status === "COMPLETED"
            )
          ).length;

          const failedCount = candidates.filter((c) =>
            c.candidateProgress?.stageProgressItems.some(
              (sp) => sp.stageId === stage.id && sp.status === "FAILED"
            )
          ).length;

          // Calculate average time spent in stage using the batched data
          const completedStageProgresses = stageProgressesByStageId[stage.id] || [];
          let avgTimeInStageMs = 0;
          if (completedStageProgresses.length > 0) {
            const totalTimeMs = completedStageProgresses.reduce((acc, sp) => {
              return (
                acc + (sp.completedAt.getTime() - sp.startedAt.getTime())
              );
            }, 0);
            avgTimeInStageMs = Math.round(
              totalTimeMs / completedStageProgresses.length
            );
          }

          return {
            stageId: stage.id,
            stageName: stage.stageName,
            stageOrder: stage.stageOrder,
            stageType: stage.stageType,
            counts: {
              notStarted: notStartedCount,
              inProgress: inProgressCount,
              completed: completedCount,
              failed: failedCount,
              total:
                notStartedCount +
                inProgressCount +
                completedCount +
                failedCount,
            },
            percentages: {
              notStarted:
                totalCandidates > 0
                  ? Math.round((notStartedCount / totalCandidates) * 100)
                  : 0,
              inProgress:
                totalCandidates > 0
                  ? Math.round((inProgressCount / totalCandidates) * 100)
                  : 0,
              completed:
                totalCandidates > 0
                  ? Math.round((completedCount / totalCandidates) * 100)
                  : 0,
              failed:
                totalCandidates > 0
                  ? Math.round((failedCount / totalCandidates) * 100)
                  : 0,
            },
            conversionRate:
              inProgressCount > 0
                ? Math.round((completedCount / inProgressCount) * 100)
                : 0,
            avgTimeInStage: {
              ms: avgTimeInStageMs,
              readableTime: formatMilliseconds(avgTimeInStageMs),
            },
          };
        });

        // Calculate overall stats
        const overallStats = {
          totalCandidates,
          completedAllStages: candidates.filter(
            (c) => c.candidateProgress?.status === "COMPLETED"
          ).length,
          inProgress: candidates.filter(
            (c) => c.candidateProgress?.status === "IN_PROGRESS"
          ).length,
          rejected: candidates.filter(
            (c) => c.candidateProgress?.status === "REJECTED"
          ).length,
          completionRate:
            totalCandidates > 0
              ? Math.round(
                (candidates.filter(
                  (c) => c.candidateProgress?.status === "COMPLETED"
                ).length /
                  totalCandidates) *
                100
              )
              : 0,
        };

        return {
          jobId: Number(jobId),
          jobTitle: job.title,
          hiringFlowId,
          hiringFlowName: job.OrgHiringFlow.name,
          overallStats,
          stageStats,
        };
      } catch (err) {
        console.error("Error generating candidate statistics:", err);
        return reply
          .status(500)
          .send({ error: "Failed to generate candidate statistics" });
      }
    }
  );

  // Get resume processing status for a candidate
  fastify.get(
    "/processing/:queueId",
    {
      schema: getResumeProcessingStatusSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { queueId } = request.params;
      const organizationId = request.user.organizationId;

      try {
        // First, check if the queue entry exists and belongs to this organization
        const queueEntry = await fastify.prisma.analysisQueue.findFirst({
          where: {
            id: Number(queueId),
            organizationId: Number(organizationId),
          },
          include: {
            candidate: true,
            attachment: true,
          },
        });

        if (!queueEntry) {
          return reply.status(404).send({
            error:
              "Processing record not found or not part of this organization",
          });
        }

        // Check if this is a duplicate candidate scenario
        if (queueEntry.status === "DUPLICATE") {
          // Try to find the original candidate that caused the duplicate
          let originalCandidate = null;
          if (
            queueEntry.error &&
            queueEntry.error.includes("exists for this job with ID:")
          ) {
            // Extract the candidate ID from the error message
            const match = queueEntry.error.match(/ID: (\d+)/);
            if (match && match[1]) {
              const originalId = Number(match[1]);
              originalCandidate = await fastify.prisma.jobUser.findUnique({
                where: { id: originalId },
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              });
            }
          }

          return reply.status(409).send({
            status: "DUPLICATE",
            message:
              "Resume cannot be processed because a candidate with this email already exists for this job",
            queueId: queueEntry.id,
            candidateId: originalCandidate?.id || null,
            error: queueEntry.error,
          });
        }

        // For jobs with bullJobId, check their status in BullMQ for more real-time info
        if (queueEntry.bullJobId) {
          const bullJobStatus = await getJobStatus(queueEntry.bullJobId);

          if (bullJobStatus) {
            return {
              queueId: queueEntry.id,
              status: queueEntry.status,
              bullJobStatus: bullJobStatus.status,
              progress: bullJobStatus.progress,
              error: queueEntry.error || bullJobStatus.error,
              candidateId: queueEntry.candidateId,
              attachment: queueEntry.attachment
                ? {
                  id: queueEntry.attachment.id,
                  name: queueEntry.attachment.attachmentName,
                }
                : null,
              createdAt: queueEntry.createdAt,
              startedAt: queueEntry.startedAt,
              completedAt: queueEntry.completedAt,
            };
          }
        }

        // Basic response if no Bull job status is available
        return {
          queueId: queueEntry.id,
          status: queueEntry.status,
          candidateId: queueEntry.candidateId,
          error: queueEntry.error,
          attachment: queueEntry.attachment
            ? {
              id: queueEntry.attachment.id,
              name: queueEntry.attachment.attachmentName,
            }
            : null,
          createdAt: queueEntry.createdAt,
          startedAt: queueEntry.startedAt,
          completedAt: queueEntry.completedAt,
        };
      } catch (err) {
        console.error("Error getting resume processing status:", err);
        return reply.status(500).send({
          error: "Failed to get processing status",
          message: err.message,
        });
      }
    }
  );

  // Check if an email is already associated with a job (to prevent duplicates)
  fastify.get(
    "/jobs/:jobId/check-email",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
      schema: checkEmailExistsSchema,
    },
    async (request, reply) => {
      const { jobId } = request.params;
      const { email } = request.query;
      const organizationId = request.user.organizationId;

      try {
        // Check if candidate with this email exists for the job
        // Exclude soft-deleted candidates to allow re-adding them
        const existingCandidate = await fastify.prisma.jobUser.findFirst({
          where: {
            jobId: Number(jobId),
            email: email,
            organizationId: Number(organizationId),
            deletedAt: null, // Only check for active (non-deleted) candidates
          },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            stageStatus: true,
          },
        });

        if (existingCandidate) {
          return {
            exists: true,
            message: `A candidate with the email ${email} already exists for this job`,
            candidate: existingCandidate,
          };
        }

        return {
          exists: false,
          message: "Email is available for this job",
        };
      } catch (err) {
        console.error("Error checking email availability:", err);
        return reply
          .status(500)
          .send({ error: "Failed to check email availability" });
      }
    }
  );

  // Debug endpoint to check candidate progress state
  fastify.get(
    "/:candidateId/debug-progress",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { candidateId } = request.params;

      try {
        const candidateProgress = await fastify.prisma.candidateProgress.findUnique({
          where: { jobUserId: Number(candidateId) },
          include: {
            currentStage: { select: { id: true, stageName: true, stageOrder: true } },
            stageProgressItems: {
              include: {
                stage: { select: { id: true, stageName: true, stageOrder: true } },
                attempts: {
                  orderBy: { startedAt: "desc" },
                  select: { id: true, status: true, startedAt: true, completedAt: true, attemptScore: true }
                }
              },
              orderBy: { stage: { stageOrder: "asc" } }
            }
          }
        });

        if (!candidateProgress) {
          return reply.status(404).send({ error: "Candidate progress not found" });
        }

        return {
          candidateId: Number(candidateId),
          currentStatus: candidateProgress.status,
          currentStage: candidateProgress.currentStage,
          stages: candidateProgress.stageProgressItems.map(sp => ({
            stageId: sp.stageId,
            stageName: sp.stage.stageName,
            stageOrder: sp.stage.stageOrder,
            status: sp.status,
            attempts: (sp.attempts || []).map(a => ({
              attemptId: a.id,
              status: a.status,
              startedAt: a.startedAt,
              completedAt: a.completedAt,
              attemptScore: a.attemptScore
            }))
          }))
        };
      } catch (err) {
        console.error("Debug progress error:", err);
        return reply.status(500).send({ error: err.message });
      }
    }
  );

  // Advance candidate to next hiring-flow stage (flat schema)
  fastify.post(
    "/:candidateId/advance",
    {
      schema: {
        ...advanceCandidateSchema,
        body: {
          type: "object",
          properties: {
            skip: {
              type: "boolean",
              description: "If true, skip the current stage",
            },
            feedbackNotes: {
              type: "string",
              description: "Reason for skipping or feedback",
              nullable: true,
            },
            stageScore: {
              type: "number",
              description: "Score for the stage",
              nullable: true,
            },
          },
          required: [],
        },
      },
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { candidateId } = request.params;
      const { skip, feedbackNotes, levelScore, stageScore } = request.body || {};
      const prisma = request.server.prisma;

      try {
        const result = await advanceCandidateStage(prisma, candidateId, {
          skip: Boolean(skip),
          feedbackNotes,
          levelScore,
          stageScore,
        });
        return reply.send({ success: true, ...result });
      } catch (err) {
        console.error("Advance API error:", err);
        return reply.status(500).send({ error: err.message });
      }
    }
  );



  // Get levels with attempts for a specific stage
  fastify.get(
    "/stage/:stageId/levels",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { stageId } = request.params;
      const organizationId = request.user.organizationId;

      try {
        const stage = await fastify.prisma.stageProgress.findFirst({
          where: {
            id: Number(stageId),
          },
          include: {
            attempts: {
              orderBy: { createdAt: "desc" },
              select: {
                id: true,
                status: true,
                queueId: true,
                startedAt: true,
                timeSpentSeconds: true,
                attemptScore: true,
                summaryFeedback: true,
                feedbackVisibility: true,
                completedAt: true,
                processedData: true,
              },
            },
            stage: true,
          },
        });

        if (!stage) {
          return reply.status(404).send({ error: "Stage not found" });
        }

        return reply.send({ success: true, stage });
      } catch (err) {
        console.error("Error fetching levels with attempts:", err);
        return reply
          .status(500)
          .send({ error: "Failed to retrieve levels and attempts for this stage" });
      }
    }
  );

  await offerRoutes(fastify);
  await screeningManagementRoutes(fastify);
  await registerJobCandidatesFilterRoute(fastify);

}

export default candidateRoutes;

// Helper function to format milliseconds to readable time
function formatMilliseconds(ms) {
  if (ms < 1000) return `${ms}ms`;

  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0) parts.push(`${seconds}s`);

  return parts.join(" ");
}
