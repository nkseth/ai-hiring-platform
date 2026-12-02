/**
 * Job Request Routes - Request-Based Job Creation (Integrated with Jobs Table)
 * 
 * Uses Jobs table with isJobRequest=true for request workflow
 * Creator/Maintainer sets auto-progression settings during review
 */

import {
  successCreated,
  successUpdated,
  successWithData,
  badRequestError,
  notFoundError,
  internalServerError,
  validationError,
  forbiddenError,
} from '../../services/utils/responseHandler.js';

import { makeCodexRequest } from '../codex/codex-request.js';

// Utility functions
function generateJobUniqueId(orgId) {
  return `JOB-ORG${orgId}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`.toUpperCase();
}

function generateJobEmail(uniqueId) {
  return `${uniqueId.toLowerCase()}@hireflow.example.com`;
}

function canReviewJobRequests(userRoles, dataScope) {
  // RBAC scope takes priority — 'all' scope means the user has been granted broad access
  if (dataScope === 'all') return true;
  // 'own' scope means user has RBAC role but only for their own requests
  if (dataScope === 'own') return false;
  // Legacy fallback (dataScope is null — no RBAC role assigned): creator or maintainer can review
  return userRoles?.isCreator || userRoles?.isMaintainer;
}

function isRequester(job, userId) {
  return Number(job.requestedBy || job.createdBy) === Number(userId);
}

function formatJobRequestResponse(job) {
  return {
    id: job.id,
    uniqueId: job.uniqueId,
    jobEmail: job.jobEmail,
    title: job.title,
    description: job.description,
    location: job.location,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    skills: Array.isArray(job.skills) ? job.skills : Array.isArray(job.skills?.skills) ? job.skills.skills : [],
    maxEducation: job.maxEducation,
    joiningDate: job.joiningDate?.toISOString()?.split('T')[0],
    expiryDate: job.expiryDate?.toISOString()?.split('T')[0],
    totalOpening: job.totalOpening,
    jobType: job.jobType,
    jobCategory: job.jobCategory,
    jobIndustry: job.jobIndustry,
    jobCurrency: job.jobCurrency,
    jobLanguage: job.jobLanguage,
    criticalInstructions: job.criticalInstructions,
    questionnaireEnabled: job.questionnaireEnabled,
    orgHiringFlowId: job.orgHiringFlowId,
    assessmentId: job.assessmentId,
    stage: job.stage,
    isJobRequest: job.isJobRequest,
    requestStatus: job.requestStatus,
    requestNote: job.requestNote,
    reviewNote: job.reviewNote,
    rejectionReason: job.rejectionReason,
    reviewedAt: job.reviewedAt?.toISOString(),
    requestedBy: job.requestedBy,
    reviewedBy: job.reviewedBy,
    createdBy: job.createdBy,
    createdAt: job.createdAt?.toISOString(),
    updatedAt: job.updatedAt?.toISOString(),
    requester: job.requester,
    reviewer: job.reviewer,
    creator: job.creator,
    OrgHiringFlow: job.OrgHiringFlow,
    jobSettings: job.jobSettings,
  };
}

function validateJobRequestForSubmission(job) {
  const requiredFields = [
    { field: 'title', label: 'Job Title' },
    { field: 'description', label: 'Job Description' },
    { field: 'location', label: 'Location' },
    { field: 'jobType', label: 'Job Type' },
    { field: 'jobCategory', label: 'Job Category' },
    { field: 'joiningDate', label: 'Joining Date' },
    { field: 'expiryDate', label: 'Expiry Date' },
    { field: 'orgHiringFlowId', label: 'Hiring Flow' },
  ];

  const missingFields = [];

  for (const { field, label } of requiredFields) {
    const value = job[field];

    // Check if field is missing, null, undefined, or empty
    if (value === null || value === undefined || value === '') {
      missingFields.push(label);
    }
  }

  // Additional business logic validations
  if (job.joiningDate && job.expiryDate && new Date(job.joiningDate) > new Date(job.expiryDate)) {
    missingFields.push('Valid Date Range (Joining date should be before expiry date)');
  }

  return { isValid: missingFields.length === 0, missingFields };
}

export async function registerJobRequestRoutes(fastify) {

  // POST /job-requests/draft
  fastify.post('/job-requests/draft', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('jobs', 'write')],
  }, async (request, reply) => {
    const {
      title,
      location,
      jobType,
      orgHiringFlowId,
      assessmentId,
      requestNote,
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
      const uniqueId = generateJobUniqueId(organizationId);
      const jobEmail = generateJobEmail(uniqueId);
      const oneMonthLater = new Date();
      oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);

      const job = await fastify.prisma.jobs.create({
        data: {
          uniqueId,
          jobEmail,
          title: title || null,
          location: location || null,
          jobType: jobType || null,
          orgHiringFlowId: orgHiringFlowId ? Number(orgHiringFlowId) : null,
          assessmentId: assessmentId ? Number(assessmentId) : null,
          joiningDate: oneMonthLater,
          expiryDate: oneMonthLater,
          stage: 'REQUEST_DRAFT', // Use REQUEST_DRAFT stage for job requests
          isJobRequest: true,
          requestStatus: 'DRAFT',
          requestNote: requestNote || null,
          requestedBy: userId,
          organizationId,
          createdBy: userId,
          jobLanguage: 'English',
        },
        include: { requester: { select: { id: true, firstName: true, lastName: true, email: true } } },
      });

      // Create job settings if hiring flow is provided (same as normal draft creation)
      if (orgHiringFlowId) {
        const hiringFlowStages = await fastify.prisma.hiringFlowStages.findMany({
          where: { orgHiringFlowId: Number(orgHiringFlowId) },
          orderBy: { stageOrder: 'asc' },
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

      return successCreated(reply, formatJobRequestResponse(job), 'Job request draft created. Complete details and submit for approval.');
    } catch (err) {
      console.error('Error creating job request:', err);
      return internalServerError(reply, 'Failed to create job request draft.');
    }
  });

  // PUT /job-requests/:id/details - Requester updates details
  fastify.put('/job-requests/:id/details', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('jobs', 'write')],
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.user.id;
    const organizationId = request.user.organizationId;
    const updateData = { ...request.body };

    // Remove fields user cannot update
    delete updateData.stage;
    delete updateData.isJobRequest;
    delete updateData.requestStatus;
    delete updateData.reviewedBy;
    delete updateData.reviewedAt;
    delete updateData.reviewNote;
    delete updateData.rejectionReason;
    delete updateData.requestedBy;
    delete updateData.createdBy;
    delete updateData.jobSettings; // jobSettings is a relation and cannot be updated directly

    if (updateData.joiningDate) updateData.joiningDate = new Date(updateData.joiningDate);
    if (updateData.expiryDate) updateData.expiryDate = new Date(updateData.expiryDate);
    if (updateData.hasOwnProperty('orgHiringFlowId')) updateData.orgHiringFlowId = updateData.orgHiringFlowId ? Number(updateData.orgHiringFlowId) : null;
    if (updateData.hasOwnProperty('assessmentId')) updateData.assessmentId = updateData.assessmentId ? Number(updateData.assessmentId) : null;

    try {
      // Fetch assessment details if assessmentId is being updated
      let assessmentDetails = null;
      if (updateData.assessmentId) {
        try {
          const endpoint = `assessments/${updateData.assessmentId}/details`;
          const assessmentResponse = await makeCodexRequest(fastify, endpoint, organizationId);
          assessmentDetails = assessmentResponse?.assessment || null;
        } catch (err) {
          console.error('Error fetching assessment details:', err);
        }
      }

      const existingJob = await fastify.prisma.jobs.findFirst({
        where: { id: Number(id), organizationId: Number(organizationId), isJobRequest: true, deletedAt: null },
      });

      if (!existingJob) return notFoundError(reply, 'Job request not found.');
      if (!isRequester(existingJob, userId)) return forbiddenError(reply, 'Only requester can update job request details.');
      if (!['DRAFT', 'REJECTED'].includes(existingJob.requestStatus)) {
        return badRequestError(reply, `Cannot update. Status is ${existingJob.requestStatus}. Only DRAFT or REJECTED can be updated.`);
      }

      if (existingJob.requestStatus === 'REJECTED') {
        updateData.requestStatus = 'DRAFT';
        updateData.stage = 'REQUEST_DRAFT'; // Reset stage to REQUEST_DRAFT
        updateData.rejectionReason = null;
      }

      const updatedJob = await fastify.prisma.jobs.update({
        where: { id: Number(id) },
        data: updateData,
        include: {
          requester: { select: { id: true, firstName: true, lastName: true, email: true } },
          OrgHiringFlow: { select: { id: true, name: true, description: true } },
        },
      });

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

      return successUpdated(reply, formatJobRequestResponse(updatedJob), 'Job request updated.');
    } catch (err) {
      console.error('Error updating job request:', err);
      return internalServerError(reply, 'Failed to update job request.');
    }
  });

  // PUT /job-requests/:id/creator-edit - Creator/Maintainer can edit any job request
  fastify.put('/job-requests/:id/creator-edit', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('job-request', 'write')],
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    const userRoles = request.userRoles || {};
    const dataScope = fastify.getDataScope ? await fastify.getDataScope(request, 'job-request') : null;
    const updateData = { ...request.body };

    try {
      if (!canReviewJobRequests(userRoles, dataScope)) {
        return forbiddenError(reply, 'Only organization creators and maintainers can edit job requests.');
      }

      const existingJob = await fastify.prisma.jobs.findFirst({
        where: { id: Number(id), organizationId: Number(organizationId), isJobRequest: true, deletedAt: null },
      });

      if (!existingJob) return notFoundError(reply, 'Job request not found.');

      if (existingJob.requestStatus === 'PUBLISHED') {
        return badRequestError(reply, 'Cannot edit published job requests. Edit the actual job instead.');
      }

      // Extract jobSettings from updateData for separate processing
      const jobSettings = updateData.jobSettings;
      delete updateData.jobSettings;

      // Remove protected fields that should not be updated via this route
      delete updateData.stage;
      delete updateData.isJobRequest;
      delete updateData.requestStatus;
      delete updateData.reviewedBy;
      delete updateData.reviewedAt;
      delete updateData.reviewNote;
      delete updateData.rejectionReason;
      delete updateData.requestedBy;
      delete updateData.deletedAt;

      if (updateData.joiningDate) updateData.joiningDate = new Date(updateData.joiningDate);
      if (updateData.expiryDate) updateData.expiryDate = new Date(updateData.expiryDate);
      if (updateData.hasOwnProperty('orgHiringFlowId')) updateData.orgHiringFlowId = updateData.orgHiringFlowId ? Number(updateData.orgHiringFlowId) : null;
      if (updateData.hasOwnProperty('assessmentId')) updateData.assessmentId = updateData.assessmentId ? Number(updateData.assessmentId) : null;

      const updatedJob = await fastify.prisma.jobs.update({
        where: { id: Number(id) },
        data: updateData,
        include: {
          requester: { select: { id: true, firstName: true, lastName: true, email: true } },
          reviewer: { select: { id: true, firstName: true, lastName: true, email: true } },
          OrgHiringFlow: { select: { id: true, name: true, description: true } },
        },
      });

      // Handle job settings updates if provided (same as normal job edit)
      if (jobSettings && Array.isArray(jobSettings) && jobSettings.length > 0) {
        for (const setting of jobSettings) {
          const { settingType, autoStartProgress, autoPassScore, metadata } = setting;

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
            if (metadata !== undefined) {
              updates.metadata = metadata;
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

      return successUpdated(reply, formatJobRequestResponse(updatedJob), 'Job request updated by creator/maintainer.');
    } catch (err) {
      console.error('Error updating job request (creator/maintainer):', err);
      return internalServerError(reply, 'Failed to update job request.');
    }
  });

  // POST /job-requests/:id/submit
  fastify.post('/job-requests/:id/submit', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('jobs', 'write')],
  }, async (request, reply) => {
    const { id } = request.params;
    const { requestNote } = request.body;
    const userId = request.user.id;
    const organizationId = request.user.organizationId;

    try {
      const job = await fastify.prisma.jobs.findFirst({
        where: { id: Number(id), organizationId: Number(organizationId), isJobRequest: true, deletedAt: null },
        include: { OrgHiringFlow: { include: { hiringFlowStages: { orderBy: { stageOrder: 'asc' } } } } },
      });

      if (!job) return notFoundError(reply, 'Job request not found.');
      if (!isRequester(job, userId)) return forbiddenError(reply, 'Only requester can submit.');
      if (!['DRAFT', 'REJECTED'].includes(job.requestStatus)) {
        return badRequestError(reply, `Already ${job.requestStatus}. Only DRAFT or REJECTED can be submitted.`);
      }

      const validation = validateJobRequestForSubmission(job);
      if (!validation.isValid) {
        const missingFieldsList = validation.missingFields.join(', ');
        return validationError(
          reply,
          `Please complete the following required fields: ${missingFieldsList}`,
          validation.missingFields.map(f => ({ field: f, message: `${f} is required` }))
        );
      }

      const hasAssessmentStage = job.OrgHiringFlow?.hiringFlowStages?.some(s => s.stageType === 'ASSESSMENT');
      if (hasAssessmentStage && !job.assessmentId) {
        return badRequestError(reply, 'Assessment stage configured but no assessment selected.');
      }

      const updatedJob = await fastify.prisma.jobs.update({
        where: { id: Number(id) },
        data: {
          requestStatus: 'PENDING',
          stage: 'REQUEST_PENDING', // Update stage to REQUEST_PENDING
          requestNote: requestNote || job.requestNote
        },
        include: {
          requester: { select: { id: true, firstName: true, lastName: true, email: true } },
          OrgHiringFlow: { select: { id: true, name: true, description: true } },
        },
      });

      return successUpdated(reply, formatJobRequestResponse(updatedJob), 'Job request submitted! Waiting for creator/maintainer approval.');
    } catch (err) {
      console.error('Error submitting job request:', err);
      return internalServerError(reply, 'Failed to submit job request.');
    }
  });

  // POST /job-requests/:id/review - Creator/Maintainer reviews job request
  fastify.post('/job-requests/:id/review', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('job-request', 'write')],
  }, async (request, reply) => {
    const { id } = request.params;
    const { action, reviewNote, rejectionReason } = request.body;
    const organizationId = request.user.organizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles || {};
    const dataScope = fastify.getDataScope ? await fastify.getDataScope(request, 'job-request') : null;

    try {
      if (!canReviewJobRequests(userRoles, dataScope)) {
        return forbiddenError(reply, 'Only organization creators and maintainers can review job requests.');
      }

      const job = await fastify.prisma.jobs.findFirst({
        where: { id: Number(id), organizationId: Number(organizationId), isJobRequest: true, deletedAt: null },
        include: {
          requester: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      });

      if (!job) return notFoundError(reply, 'Job request not found.');
      if (!['PENDING', 'UNDER_REVIEW'].includes(job.requestStatus)) {
        return badRequestError(reply, `Job request cannot be reviewed. Current status is ${job.requestStatus}.`);
      }
      if (!['approve', 'reject'].includes(action)) {
        return badRequestError(reply, 'Invalid action. Must be either "approve" or "reject".');
      }

      let updateData = {
        reviewedBy: userId,
        reviewedAt: new Date(),
        reviewNote: reviewNote || null,
      };

      if (action === 'approve') {
        // When approving, publish the job directly
        updateData.requestStatus = 'PUBLISHED';
        updateData.stage = 'PUBLISHED';
        updateData.rejectionReason = null;
      } else {
        if (!rejectionReason) {
          return badRequestError(reply, 'Rejection reason is required when rejecting a job request.');
        }
        updateData.requestStatus = 'REJECTED';
        updateData.stage = 'REQUEST_REJECTED';
        updateData.rejectionReason = rejectionReason;
      }

      const reviewedJob = await fastify.prisma.jobs.update({
        where: { id: Number(id) },
        data: updateData,
        include: {
          requester: { select: { id: true, firstName: true, lastName: true, email: true } },
          reviewer: { select: { id: true, firstName: true, lastName: true, email: true } },
          OrgHiringFlow: {
            select: {
              id: true,
              name: true,
              description: true,
              hiringFlowStages: {
                include: {  },
                orderBy: { stageOrder: 'asc' },
              },
            },
          },
          jobSettings: { orderBy: { settingType: 'asc' } },
        },
      });

      const message = action === 'approve'
        ? 'Job request approved and published successfully! Candidates can now apply.'
        : 'Job request rejected. The requester will be notified.';

      return successUpdated(reply, formatJobRequestResponse(reviewedJob), message);
    } catch (err) {
      console.error('Error reviewing job request:', err);
      return internalServerError(reply, 'Failed to review job request.');
    }
  });

  // POST /job-requests/:id/publish - Publish approved job request
  fastify.post('/job-requests/:id/publish', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('jobs', 'write')],
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    const userId = request.user.id;
    console.log('Publishing job request ID:', id, organizationId, userId);
    try {
      const jobRequest = await fastify.prisma.jobs.findFirst({
        where: { id: Number(id), organizationId: Number(organizationId), isJobRequest: true, deletedAt: null },
        include: {
          requester: { select: { id: true, firstName: true, lastName: true, email: true } },
          OrgHiringFlow: { include: { hiringFlowStages: { orderBy: { stageOrder: 'asc' } } } },
        },
      });

      if (!jobRequest) return notFoundError(reply, 'Job request not found.');
      if (!isRequester(jobRequest, userId)) {
        return forbiddenError(reply, 'Only the requester can publish this job request.');
      }
      if (jobRequest.requestStatus !== 'APPROVED') {
        return badRequestError(reply, `Job request cannot be published. Current status is ${jobRequest.requestStatus}.`);
      }
      if (jobRequest.requestStatus === 'PUBLISHED') {
        return badRequestError(reply, 'Job request has already been published.');
      }

      // Job settings are already created during draft creation and can be edited by creator/maintainer
      // No need to create them again here

      // Update job to published
      const publishedJob = await fastify.prisma.jobs.update({
        where: { id: Number(id) },
        data: {
          stage: 'PUBLISHED',
          requestStatus: 'PUBLISHED',
          updatedAt: new Date(),
        },
        include: {
          creator: { select: { id: true, firstName: true, lastName: true, email: true } },
          OrgHiringFlow: {
            select: {
              id: true,
              name: true,
              description: true,
              hiringFlowStages: {
                include: {  },
                orderBy: { stageOrder: 'asc' },
              },
            },
          },
          jobSettings: { orderBy: { settingType: 'asc' } },
        },
      });

      return successCreated(reply, formatJobRequestResponse(publishedJob), 'Job request published successfully! Candidates can now apply.');
    } catch (err) {
      console.error('Error publishing job request:', err);
      return internalServerError(reply, 'Failed to publish job request.');
    }
  });

  // GET /job-requests - List job requests with filtering
  fastify.get('/job-requests', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('job-request', 'read')],
  }, async (request, reply) => {
    const {
      page = 1,
      pageSize = 10,
      status = 'ALL',
      search = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      orgHiringFlowId,
      location,
      jobType,
      jobCategory,
      expiryDateFrom,
      expiryDateTo,
    } = request.query;
    const organizationId = request.user.organizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles || {};
    const dataScope = fastify.getDataScope ? await fastify.getDataScope(request, 'job-request') : null;

    try {
      const where = {
        organizationId: Number(organizationId),
        isJobRequest: true,
        deletedAt: null,
        // Only show jobs that were requested by users (have requestedBy field)
        requestedBy: { not: null },
        // Filter by request-specific stages
        stage: {
          in: ['REQUEST_PENDING', 'REQUEST_APPROVED', 'REQUEST_REJECTED']
        }
      };

      // If not creator/maintainer, show only own requests
      if (!canReviewJobRequests(userRoles, dataScope)) {
        where.AND = [
          {
            OR: [
              { requestedBy: userId },
              { createdBy: userId },
            ]
          }
        ];
      }

      if (status !== 'ALL') {
        where.requestStatus = status;
      }

      // Add hiring flow filter if provided
      if (orgHiringFlowId) {
        where.orgHiringFlowId = Number(orgHiringFlowId);
      }

      // Add location filter if provided
      if (location && location.trim() !== "") {
        where.location = {
          contains: location.trim(),
          mode: "insensitive",
        };
      }

      // Add job type filter if provided
      if (jobType && jobType.trim() !== "") {
        where.jobType = {
          contains: jobType.trim(),
          mode: "insensitive",
        };
      }

      // Add job category filter if provided
      if (jobCategory && jobCategory.trim() !== "") {
        where.jobCategory = {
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

        where.expiryDate = expiryDateFilter;
      }

      if (search) {
        where.AND = where.AND || [];
        where.AND.push({
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
            { location: { contains: search, mode: 'insensitive' } },
          ]
        });
      }

      const total = await fastify.prisma.jobs.count({ where });
      const jobRequests = await fastify.prisma.jobs.findMany({
        where,
        skip: (Number(page) - 1) * Number(pageSize),
        take: Number(pageSize),
        orderBy: { [sortBy]: sortOrder },
        include: {
          requester: { select: { id: true, firstName: true, lastName: true, email: true } },
          reviewer: { select: { id: true, firstName: true, lastName: true, email: true } },
          OrgHiringFlow: { select: { id: true, name: true } },
        },
      });

      return successWithData(reply, {
        jobRequests: jobRequests.map(formatJobRequestResponse),
        pagination: {
          total,
          page: Number(page),
          pageSize: Number(pageSize),
          totalPages: Math.ceil(total / Number(pageSize)),
        },
      });
    } catch (err) {
      console.error('Error listing job requests:', err);
      return internalServerError(reply, 'Failed to retrieve job requests.');
    }
  });

  // GET /job-requests/:id - Get single job request details
  fastify.get('/job-requests/:id', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('job-request', 'read')],
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles || {};
    const dataScope = fastify.getDataScope ? await fastify.getDataScope(request, 'job-request') : null;

    try {
      const jobRequest = await fastify.prisma.jobs.findFirst({
        where: { id: Number(id), organizationId: Number(organizationId), isJobRequest: true, deletedAt: null },
        include: {
          requester: { select: { id: true, firstName: true, lastName: true, email: true } },
          reviewer: { select: { id: true, firstName: true, lastName: true, email: true } },
          creator: { select: { id: true, firstName: true, lastName: true, email: true } },
          OrgHiringFlow: {
            select: {
              id: true,
              name: true,
              description: true,
              hiringFlowStages: {
                include: {  },
                orderBy: { stageOrder: 'asc' },
              },
            },
          },
          jobSettings: { orderBy: { settingType: 'asc' } },
        },
      });

      if (!jobRequest) return notFoundError(reply, 'Job request not found.');

      // Check permissions - only requester or creator/maintainer can view
      if (!canReviewJobRequests(userRoles, dataScope) && !isRequester(jobRequest, userId)) {
        return forbiddenError(reply, 'You do not have permission to view this job request.');
      }

      return successWithData(reply, formatJobRequestResponse(jobRequest));
    } catch (err) {
      console.error('Error fetching job request:', err);
      return internalServerError(reply, 'Failed to retrieve job request.');
    }
  });

  // GET /job-requests/:id/status - Get validation status and available actions
  fastify.get('/job-requests/:id/status', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('job-request', 'read')],
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles || {};
    const dataScope = fastify.getDataScope ? await fastify.getDataScope(request, 'job-request') : null;

    try {
      const jobRequest = await fastify.prisma.jobs.findFirst({
        where: { id: Number(id), organizationId: Number(organizationId), isJobRequest: true, deletedAt: null },
        include: { OrgHiringFlow: { include: { hiringFlowStages: true } } },
      });

      if (!jobRequest) return notFoundError(reply, 'Job request not found.');

      const validation = validateJobRequestForSubmission(jobRequest);
      const isRequesterUser = isRequester(jobRequest, userId);
      const isReviewer = canReviewJobRequests(userRoles, dataScope);

      const status = {
        status: jobRequest.requestStatus,
        canSubmit: isRequesterUser && ['DRAFT', 'REJECTED'].includes(jobRequest.requestStatus) && validation.isValid,
        canPublish: isRequesterUser && jobRequest.requestStatus === 'APPROVED',
        canEdit: isRequesterUser && ['DRAFT', 'REJECTED'].includes(jobRequest.requestStatus),
        canReview: isReviewer && ['PENDING', 'UNDER_REVIEW'].includes(jobRequest.requestStatus),
        canDelete: (isRequesterUser && ['DRAFT', 'REJECTED'].includes(jobRequest.requestStatus)) ||
          (isReviewer && jobRequest.requestStatus !== 'PUBLISHED'),
        missingFields: validation.missingFields,
        isPublished: jobRequest.requestStatus === 'PUBLISHED',
      };

      return successWithData(reply, status);
    } catch (err) {
      console.error('Error fetching job request status:', err);
      return internalServerError(reply, 'Failed to retrieve job request status.');
    }
  });

  // DELETE /job-requests/:id - Soft delete (cancel) job request
  fastify.delete('/job-requests/:id', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('job-request', 'write')],
  }, async (request, reply) => {
    const { id } = request.params;
    const organizationId = request.user.organizationId;
    const userId = request.user.id;
    const userRoles = request.userRoles || {};
    const dataScope = fastify.getDataScope ? await fastify.getDataScope(request, 'job-request') : null;

    try {
      const jobRequest = await fastify.prisma.jobs.findFirst({
        where: { id: Number(id), organizationId: Number(organizationId), isJobRequest: true, deletedAt: null },
      });

      if (!jobRequest) return notFoundError(reply, 'Job request not found.');

      const isRequesterUser = isRequester(jobRequest, userId);
      const isCreatorOrMaintainer = canReviewJobRequests(userRoles, dataScope);

      // Permission check
      if (jobRequest.requestStatus === 'PUBLISHED') {
        return forbiddenError(reply, 'Cannot delete published job requests.');
      }

      if (!isCreatorOrMaintainer && !isRequesterUser) {
        return forbiddenError(reply, 'You do not have permission to delete this job request.');
      }

      if (isRequesterUser && !['DRAFT', 'REJECTED'].includes(jobRequest.requestStatus)) {
        return forbiddenError(reply, 'You can only delete DRAFT or REJECTED job requests.');
      }

      await fastify.prisma.jobs.update({
        where: { id: Number(id) },
        data: {
          deletedAt: new Date(),
          requestStatus: 'CANCELLED',
        },
      });

      return successWithData(reply, { message: 'Job request deleted successfully.' });
    } catch (err) {
      console.error('Error deleting job request:', err);
      return internalServerError(reply, 'Failed to delete job request.');
    }
  });

  console.log('✅ Job request routes registered (complete)');
}

export default registerJobRequestRoutes;
