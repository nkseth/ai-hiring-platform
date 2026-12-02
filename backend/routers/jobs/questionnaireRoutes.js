/**
 * Job Questionnaire Routes
 * 
 * Manages reusable screening questions and candidate responses
 * Questions can be shared across multiple jobs
 * Supports filtering candidates based on their questionnaire answers
 */

import {
  successCreated,
  successUpdated,
  successDeleted,
  successWithData,
  paginatedResponse,
  badRequestError,
  notFoundError,
  internalServerError,
} from '../../services/utils/responseHandler.js';

// ============================================
// QUESTIONNAIRE MANAGEMENT ROUTES
// ============================================

export async function registerQuestionnaireRoutes(fastify) {

  /**
   * POST /questionnaires
   * Create a new questionnaire question (reusable across jobs)
   */
  fastify.post(
    '/questionnaires',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const {
        question,
        questionType,
        options,
        expectedAnswer,
        weightage = 1,
        category,
      } = request.body;

      try {
        const organizationId = request.user.organizationId;
        const userId = request.user.id;

        // Validate question type and options
        if (['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(questionType)) {
          if (!options || !Array.isArray(options) || options.length === 0) {
            return badRequestError(
              reply,
              'Options are required for SINGLE_CHOICE and MULTIPLE_CHOICE questions.'
            );
          }
        }

        // Create questionnaire
        const questionnaire = await fastify.prisma.questionnaire.create({
          data: {
            organizationId: Number(organizationId),
            question,
            questionType,
            options: options || null,
            expectedAnswer: expectedAnswer || null,
            weightage,
            category: category || null,
            createdBy: userId,
          },
        });

        return successCreated(reply, questionnaire, 'Question created successfully.');
      } catch (err) {
        console.error('Error creating questionnaire:', err);
        return internalServerError(reply, 'Failed to create question.');
      }
    }
  );

  /**
   * GET /questionnaires
   * Get all questionnaires (optionally filter by jobId)
   * If jobId is provided, adds isInJob field to indicate if question is linked to that job
   * showOnlyLinked filter: when true, shows only questions linked to the jobId
   * Otherwise, returns all questions for the organization
   */
  fastify.get(
    '/questionnaires',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const {
        jobId,
        category,
        isActive,
        showOnlyLinked = false,
        page = 1,
        pageSize = 10,
        search,
        questionType,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = request.query;

      console.log('Query params:', request.query);

      try {
        const organizationId = request.user.organizationId;
        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        // Verify job exists if jobId is provided
        if (jobId) {
          const job = await fastify.prisma.jobs.findFirst({
            where: {
              id: Number(jobId),
              organizationId: Number(organizationId),
              deletedAt: null,
            },
          });

          if (!job) {
            return notFoundError(reply, 'Job not found.');
          }
        }

        // Build where clause for questionnaires
        const whereClause = {
          organizationId: Number(organizationId),
        };

        // Add isActive filter only if explicitly provided
        if (isActive !== undefined) {
          whereClause.isActive = isActive === 'true' || isActive === true;
        }

        // Category filter
        if (category) {
          whereClause.category = category;
        }

        // Question type filter
        if (questionType) {
          whereClause.questionType = questionType;
        }

        // Search filter - search in question text
        if (search) {
          whereClause.question = {
            contains: search,
            mode: 'insensitive',
          };
        }

        // Fetch questionnaires with pagination and filters
        const [questionnaires, total] = await Promise.all([
          fastify.prisma.questionnaire.findMany({
            where: whereClause,
            skip,
            take,
            include: {
              jobLinks: jobId ? {
                where: {
                  jobId: Number(jobId),
                  isActive: true,
                },
              } : false,
              _count: {
                select: {
                  jobLinks: true,
                  responses: true,
                },
              },
            },
            orderBy: {
              [sortBy]: sortOrder.toLowerCase(),
            },
          }),
          fastify.prisma.questionnaire.count({ where: whereClause }),
        ]);

        // If jobId is provided, add isInJob field and optionally filter
        let result = questionnaires;

        if (jobId) {
          result = questionnaires.map(q => ({
            ...q,
            isInJob: q.jobLinks && q.jobLinks.length > 0,
            jobLinkDetails: q.jobLinks && q.jobLinks.length > 0 ? q.jobLinks[0] : null,
          }));

          // Filter to show only linked questions if showOnlyLinked is true
          if (showOnlyLinked === 'true' || showOnlyLinked === true) {
            result = result.filter(q => q.isInJob);
          }
        }

        return paginatedResponse(reply, {
          data: result,
          total: showOnlyLinked ? result.length : total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          message: 'Questionnaires fetched successfully.',
        });
      } catch (err) {
        console.error('Error fetching questionnaires:', err);
        return internalServerError(reply, 'Failed to fetch questions.');
      }
    }
  );

  /**
   * GET /questionnaires/:questionnaireId
   * Get a specific questionnaire by ID
   */
  fastify.get(
    '/questionnaires/:questionnaireId',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { questionnaireId } = request.params;

      try {
        const organizationId = request.user.organizationId;

        const questionnaire = await fastify.prisma.questionnaire.findFirst({
          where: {
            id: Number(questionnaireId),
            organizationId: Number(organizationId),
          },
          include: {
            jobLinks: {
              include: {
                job: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
              },
            },
            _count: {
              select: {
                responses: true,
              },
            },
          },
        });

        if (!questionnaire) {
          return notFoundError(reply, 'Question not found.');
        }

        return successWithData(reply, questionnaire);
      } catch (err) {
        console.error('Error fetching questionnaire:', err);
        return internalServerError(reply, 'Failed to fetch question.');
      }
    }
  );

  /**
   * PUT /questionnaires/:questionnaireId
   * Update a questionnaire question
   */
  fastify.put(
    '/questionnaires/:questionnaireId',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { questionnaireId } = request.params;
      const updateData = { ...request.body };

      try {
        const organizationId = request.user.organizationId;

        // Verify questionnaire exists and belongs to organization
        const existingQuestionnaire = await fastify.prisma.questionnaire.findFirst({
          where: {
            id: Number(questionnaireId),
            organizationId: Number(organizationId),
          },
        });

        if (!existingQuestionnaire) {
          return notFoundError(reply, 'Question not found.');
        }

        // Update questionnaire
        const updatedQuestionnaire = await fastify.prisma.questionnaire.update({
          where: { id: Number(questionnaireId) },
          data: updateData,
        });

        return successUpdated(reply, updatedQuestionnaire, 'Question updated successfully.');
      } catch (err) {
        console.error('Error updating questionnaire:', err);
        return internalServerError(reply, 'Failed to update question.');
      }
    }
  );

  /**
   * DELETE /questionnaires/:questionnaireId
   * Delete a questionnaire question (soft delete by setting isActive to false)
   */
  fastify.delete(
    '/questionnaires/:questionnaireId',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { questionnaireId } = request.params;

      try {
        const organizationId = request.user.organizationId;

        // Verify questionnaire exists and belongs to organization
        const questionnaire = await fastify.prisma.questionnaire.findFirst({
          where: {
            id: Number(questionnaireId),
            organizationId: Number(organizationId),
          },
        });

        if (!questionnaire) {
          return notFoundError(reply, 'Question not found.');
        }

        // Check if this question is linked to any active jobs
        const activeJobLinks = await fastify.prisma.jobQuestionnaireLink.count({
          where: {
            questionnaireId: Number(questionnaireId),
            isActive: true,
          },
        });

        if (activeJobLinks > 0) {
          return badRequestError(
            reply,
            'This question cannot be deleted because it is currently being used in one or more jobs.'
          );
        }

        // Soft delete by setting isActive to false
        await fastify.prisma.questionnaire.update({
          where: { id: Number(questionnaireId) },
          data: { isActive: false },
        });

        return successDeleted(reply, 'Question deleted successfully.');
      } catch (err) {
        console.error('Error deleting questionnaire:', err);
        return internalServerError(reply, 'Failed to delete question.');
      }
    }
  );

  /**
   * POST /questionnaires/bulk
   * Create multiple questionnaire questions at once
   */
  fastify.post(
    '/questionnaires/bulk',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { questions } = request.body;

      if (!Array.isArray(questions) || questions.length === 0) {
        return badRequestError(reply, 'Questions array is required and must not be empty.');
      }

      try {
        const organizationId = request.user.organizationId;
        const userId = request.user.id;

        // Prepare questions data
        const questionsData = questions.map((q) => ({
          organizationId: Number(organizationId),
          question: q.question,
          questionType: q.questionType,
          options: q.options || null,
          expectedAnswer: q.expectedAnswer || null,
          weightage: q.weightage || 1,
          category: q.category || null,
          createdBy: userId,
        }));

        // Create all questions
        const result = await fastify.prisma.questionnaire.createMany({
          data: questionsData,
        });

        return successCreated(
          reply,
          { count: result.count },
          `${result.count} questions created successfully.`
        );
      } catch (err) {
        console.error('Error creating bulk questionnaires:', err);
        return internalServerError(reply, 'Failed to create questions.');
      }
    }
  );

  // ============================================
  // JOB-QUESTIONNAIRE LINK ROUTES
  // ============================================

  /**
   * POST /jobs/:jobId/questionnaires/link
   * Link existing questionnaire(s) to a job
   */
  fastify.post(
    '/jobs/:jobId/questionnaires/link',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;
      const { questionnaireIds, isRequired = true, order } = request.body;

      try {
        const organizationId = request.user.organizationId;
        const userId = request.user.id;

        // Verify job exists and belongs to organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });

        if (!job) {
          return notFoundError(reply, 'Job not found.');
        }

        // Validate questionnaireIds
        if (!Array.isArray(questionnaireIds) || questionnaireIds.length === 0) {
          return badRequestError(reply, 'questionnaireIds must be a non-empty array.');
        }

        // Verify all questionnaires exist and belong to organization
        const questionnaires = await fastify.prisma.questionnaire.findMany({
          where: {
            id: { in: questionnaireIds.map(Number) },
            organizationId: Number(organizationId),
            isActive: true,
          },
        });

        if (questionnaires.length !== questionnaireIds.length) {
          return badRequestError(reply, 'One or more questionnaires not found or inactive.');
        }

        // Create links (using upsert to handle duplicates)
        const links = await Promise.all(
          questionnaireIds.map((qId, index) =>
            fastify.prisma.jobQuestionnaireLink.upsert({
              where: {
                jobId_questionnaireId: {
                  jobId: Number(jobId),
                  questionnaireId: Number(qId),
                },
              },
              update: {
                isActive: true,
                isRequired,
                order: order !== undefined ? order + index : index,
              },
              create: {
                jobId: Number(jobId),
                questionnaireId: Number(qId),
                isRequired,
                order: order !== undefined ? order + index : index,
                linkedBy: userId,
              },
            })
          )
        );

        return successCreated(reply, links, 'Questions linked to job successfully.');
      } catch (err) {
        console.error('Error linking questionnaires:', err);
        return internalServerError(reply, 'Failed to link questions.');
      }
    }
  );

  /**
   * GET /jobs/:jobId/questionnaires
   * Get all questionnaires linked to a specific job
   */
  fastify.get(
    '/jobs/:jobId/questionnaires',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;
      const {
        page = 1,
        pageSize = 100,
        category,
        questionType,
        isRequired,
        sortBy = 'order',
        sortOrder = 'asc',
      } = request.query;

      try {
        const organizationId = request.user.organizationId;
        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        // Verify job exists and belongs to organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });

        if (!job) {
          return notFoundError(reply, 'Job not found.');
        }

        // Build where clause for job questionnaire links
        const whereClause = {
          jobId: Number(jobId),
          isActive: true,
        };

        // Add isRequired filter if provided
        if (isRequired !== undefined) {
          whereClause.isRequired = isRequired === 'true' || isRequired === true;
        }

        // Build questionnaire filter for nested queries
        const questionnaireWhere = {};
        if (category) {
          questionnaireWhere.category = category;
        }
        if (questionType) {
          questionnaireWhere.questionType = questionType;
        }

        // Add questionnaire filters to where clause if any exist
        if (Object.keys(questionnaireWhere).length > 0) {
          whereClause.questionnaire = questionnaireWhere;
        }

        // Fetch linked questionnaires with pagination
        const [links, total] = await Promise.all([
          fastify.prisma.jobQuestionnaireLink.findMany({
            where: whereClause,
            skip,
            take,
            include: {
              questionnaire: {
                include: {
                  _count: {
                    select: {
                      responses: {
                        where: {
                          jobId: Number(jobId),
                        },
                      },
                    },
                  },
                },
              },
            },
            orderBy: sortBy === 'order' ? {
              order: sortOrder.toLowerCase(),
            } : {
              questionnaire: {
                [sortBy]: sortOrder.toLowerCase(),
              },
            },
          }),
          fastify.prisma.jobQuestionnaireLink.count({ where: whereClause }),
        ]);

        // Format response
        const questions = links.map(link => ({
          ...link.questionnaire,
          linkId: link.id,
          isRequired: link.isRequired,
          order: link.order,
          linkedAt: link.linkedAt,
          responsesCount: link.questionnaire._count.responses,
        }));

        return paginatedResponse(reply, {
          data: questions,
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          message: 'Job questionnaires fetched successfully.',
        });
      } catch (err) {
        console.error('Error fetching job questionnaires:', err);
        return internalServerError(reply, 'Failed to fetch job questionnaires.');
      }
    }
  );

  /**
   * DELETE /jobs/:jobId/questionnaires/:questionnaireId/unlink
   * Unlink a questionnaire from a job
   */
  fastify.delete(
    '/jobs/:jobId/questionnaires/:questionnaireId/unlink',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId, questionnaireId } = request.params;

      try {
        const organizationId = request.user.organizationId;

        // Verify job exists and belongs to organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });

        if (!job) {
          return notFoundError(reply, 'Job not found.');
        }

        // Soft delete by setting isActive to false
        const link = await fastify.prisma.jobQuestionnaireLink.updateMany({
          where: {
            jobId: Number(jobId),
            questionnaireId: Number(questionnaireId),
          },
          data: {
            isActive: false,
          },
        });

        if (link.count === 0) {
          return notFoundError(reply, 'Question link not found.');
        }

        return successDeleted(reply, 'Question unlinked from job successfully.');
      } catch (err) {
        console.error('Error unlinking questionnaire:', err);
        return internalServerError(reply, 'Failed to unlink question.');
      }
    }
  );

  /**
   * PUT /jobs/:jobId/questionnaires/:questionnaireId/settings
   * Update link settings (isRequired, order) for a specific job-questionnaire link
   */
  fastify.put(
    '/jobs/:jobId/questionnaires/:questionnaireId/settings',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId, questionnaireId } = request.params;
      const { isRequired, order, isActive } = request.body;

      try {
        const organizationId = request.user.organizationId;

        // Verify job exists and belongs to organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });

        if (!job) {
          return notFoundError(reply, 'Job not found.');
        }

        // Update link settings
        const updateData = {};
        if (isRequired !== undefined) updateData.isRequired = isRequired;
        if (order !== undefined) updateData.order = order;
        if (isActive !== undefined) updateData.isActive = isActive;

        const updatedLink = await fastify.prisma.jobQuestionnaireLink.updateMany({
          where: {
            jobId: Number(jobId),
            questionnaireId: Number(questionnaireId),
          },
          data: updateData,
        });

        if (updatedLink.count === 0) {
          return notFoundError(reply, 'Question link not found.');
        }

        return successUpdated(reply, { count: updatedLink.count }, 'Link settings updated successfully.');
      } catch (err) {
        console.error('Error updating link settings:', err);
        return internalServerError(reply, 'Failed to update link settings.');
      }
    }
  );

  // ============================================
  // CANDIDATE RESPONSE ROUTES
  // ============================================

  /**
   * POST /jobs/:jobId/candidates/:candidateId/responses
   * Submit candidate's response to a questionnaire question
   */
  fastify.post(
    '/jobs/:jobId/candidates/:candidateId/responses',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId, candidateId } = request.params;
      const { questionnaireId, answer, answerMetadata } = request.body;

      try {
        const organizationId = request.user.organizationId;

        // Verify job and candidate
        const [job, candidate] = await Promise.all([
          fastify.prisma.jobs.findFirst({
            where: {
              id: Number(jobId),
              organizationId: Number(organizationId),
              deletedAt: null,
            },
          }),
          fastify.prisma.jobUser.findFirst({
            where: {
              id: Number(candidateId),
              jobId: Number(jobId),
              deletedAt: null,
            },
          }),
        ]);

        if (!job) {
          return notFoundError(reply, 'Job not found.');
        }

        if (!candidate) {
          return notFoundError(reply, 'Candidate not found.');
        }

        // Get questionnaire details
        const questionnaire = await fastify.prisma.questionnaire.findFirst({
          where: {
            id: Number(questionnaireId),
            organizationId: Number(organizationId),
            isActive: true,
          },
        });

        if (!questionnaire) {
          return notFoundError(reply, 'Question not found or inactive.');
        }

        // Verify the question is linked to this job
        const link = await fastify.prisma.jobQuestionnaireLink.findFirst({
          where: {
            jobId: Number(jobId),
            questionnaireId: Number(questionnaireId),
            isActive: true,
          },
        });

        if (!link) {
          return badRequestError(reply, 'Question is not linked to this job.');
        }

        // Calculate if answer is correct (if expectedAnswer exists)
        let isCorrect = null;
        let score = 0;

        if (questionnaire.expectedAnswer) {
          isCorrect = answer.toLowerCase().trim() === questionnaire.expectedAnswer.toLowerCase().trim();
          score = isCorrect ? 100 : 0;
        }

        // Create or update response
        const response = await fastify.prisma.candidateQuestionnaireResponse.upsert({
          where: {
            questionnaireId_candidateId_jobId: {
              questionnaireId: Number(questionnaireId),
              candidateId: Number(candidateId),
              jobId: Number(jobId),
            },
          },
          update: {
            answer,
            answerMetadata: answerMetadata || {
              question: questionnaire.question,
              questionType: questionnaire.questionType,
              options: questionnaire.options,
              category: questionnaire.category,
              weightage: questionnaire.weightage,
              expectedAnswer: questionnaire.expectedAnswer,
              rawAnswer: answer,
            },
            score,
            isCorrect,
            respondedAt: new Date(),
          },
          create: {
            questionnaireId: Number(questionnaireId),
            candidateId: Number(candidateId),
            jobId: Number(jobId),
            answer,
            answerMetadata: answerMetadata || {
              question: questionnaire.question,
              questionType: questionnaire.questionType,
              options: questionnaire.options,
              category: questionnaire.category,
              weightage: questionnaire.weightage,
              expectedAnswer: questionnaire.expectedAnswer,
              rawAnswer: answer,
            },
            score,
            isCorrect,
          },
        });

        return successCreated(reply, response, 'Response submitted successfully.');
      } catch (err) {
        console.error('Error submitting response:', err);
        return internalServerError(reply, 'Failed to submit response.');
      }
    }
  );

  /**
   * GET /jobs/:jobId/candidates/:candidateId/responses
   * Get all responses from a candidate for a job
   * Returns only candidateId and array of answerMetadata for frontend consumption
   */
  fastify.get(
    '/jobs/:jobId/candidates/:candidateId/responses',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId, candidateId } = request.params;

      try {
        const organizationId = request.user.organizationId;

        // Verify job belongs to organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });

        if (!job) {
          return notFoundError(reply, 'Job not found.');
        }

        // Check if questionnaire is enabled for this job
        if (!job.questionnaireEnabled) {
          return badRequestError(reply, 'Pre-screening questions are not enabled for this job.');
        }

        // Fetch all responses with their questionnaire data
        const responses = await fastify.prisma.candidateQuestionnaireResponse.findMany({
          where: {
            jobId: Number(jobId),
            candidateId: Number(candidateId),
          },
          include: {
            questionnaire: {
              select: {
                question: true,
                questionType: true,
                options: true,
                category: true,
                weightage: true,
                expectedAnswer: true,
              },
            },
          },
          orderBy: {
            respondedAt: 'asc',
          },
        });

        // Build answerMetadata, reconstructing from questionnaire data when null
        const answerMetadataArray = responses.map(r => {
          if (r.answerMetadata) return r.answerMetadata;

          // Reconstruct answerMetadata from questionnaire + response data
          return {
            question: r.questionnaire?.question || '',
            questionType: r.questionnaire?.questionType || 'TEXT',
            options: r.questionnaire?.options || null,
            category: r.questionnaire?.category || '',
            weightage: r.questionnaire?.weightage || 0,
            expectedAnswer: r.questionnaire?.expectedAnswer || undefined,
            rawAnswer: r.answer || '',
          };
        });

        return successWithData(reply, {
          candidateId: Number(candidateId),
          answerMetadata: answerMetadataArray,
        });
      } catch (err) {
        console.error('Error fetching responses:', err);
        return internalServerError(reply, 'Failed to fetch responses.');
      }
    }
  );

  /**
   * GET /jobs/:jobId/candidates/filter
   * Filter candidates based on questionnaire responses
   */
  fastify.get(
    '/jobs/:jobId/candidates/filter',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;
      const {
        page = 1,
        pageSize = 10,
        minScore,
        questionnaireId,
        correctOnly = false,
        category,
      } = request.query;

      try {
        const organizationId = request.user.organizationId;
        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        // Verify job belongs to organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });

        if (!job) {
          return notFoundError(reply, 'Job not found.');
        }

        // Build filter conditions
        const whereClause = {
          jobId: Number(jobId),
        };

        if (questionnaireId) {
          whereClause.questionnaireId = Number(questionnaireId);
        }

        if (correctOnly === 'true' || correctOnly === true) {
          whereClause.isCorrect = true;
        }

        if (minScore) {
          whereClause.score = {
            gte: Number(minScore),
          };
        }

        // If filtering by category, need to join with questionnaire
        if (category) {
          whereClause.questionnaire = {
            category: category,
          };
        }

        // Get unique candidate IDs that match filters
        const responses = await fastify.prisma.candidateQuestionnaireResponse.findMany({
          where: whereClause,
          select: {
            candidateId: true,
            score: true,
          },
          distinct: ['candidateId'],
        });

        const candidateIds = responses.map(r => r.candidateId);

        // Fetch full candidate details
        const [candidates, total] = await Promise.all([
          fastify.prisma.jobUser.findMany({
            where: {
              id: { in: candidateIds },
              deletedAt: null,
            },
            skip,
            take,
            include: {
              questionnaireResponses: {
                where: whereClause,
                include: {
                  questionnaire: true,
                },
              },
            },
          }),
          candidateIds.length,
        ]);

        return paginatedResponse(reply, {
          data: candidates,
          total,
          page,
          pageSize,
          message: 'Candidates filtered successfully.',
        });
      } catch (err) {
        console.error('Error filtering candidates:', err);
        return internalServerError(reply, 'Failed to filter candidates.');
      }
    }
  );

  /**
   * GET /jobs/:jobId/questionnaires/analytics
   * Get analytics for questionnaire questions linked to a job
   */
  fastify.get(
    '/jobs/:jobId/questionnaires/analytics',
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { jobId } = request.params;

      try {
        const organizationId = request.user.organizationId;

        // Verify job belongs to organization
        const job = await fastify.prisma.jobs.findFirst({
          where: {
            id: Number(jobId),
            organizationId: Number(organizationId),
            deletedAt: null,
          },
        });

        if (!job) {
          return notFoundError(reply, 'Job not found.');
        }

        // Get all linked questions with response counts and average scores
        const links = await fastify.prisma.jobQuestionnaireLink.findMany({
          where: {
            jobId: Number(jobId),
            isActive: true,
          },
          include: {
            questionnaire: {
              include: {
                responses: {
                  where: {
                    jobId: Number(jobId),
                  },
                  select: {
                    score: true,
                    isCorrect: true,
                  },
                },
                _count: {
                  select: {
                    responses: {
                      where: {
                        jobId: Number(jobId),
                      },
                    },
                  },
                },
              },
            },
          },
        });

        // Calculate analytics for each question
        const analytics = links.map(link => {
          const q = link.questionnaire;
          const responses = q.responses;
          const totalResponses = responses.length;
          const avgScore = totalResponses > 0
            ? responses.reduce((sum, r) => sum + (r.score || 0), 0) / totalResponses
            : 0;
          const correctCount = responses.filter(r => r.isCorrect === true).length;

          return {
            questionnaireId: q.id,
            question: q.question,
            questionType: q.questionType,
            category: q.category,
            isRequired: link.isRequired,
            order: link.order,
            totalResponses,
            averageScore: Math.round(avgScore),
            correctPercentage: totalResponses > 0
              ? Math.round((correctCount / totalResponses) * 100)
              : 0,
            weightage: q.weightage,
          };
        });

        return successWithData(reply, {
          questions: analytics,
          summary: {
            totalQuestions: links.length,
            totalResponses: analytics.reduce((sum, a) => sum + a.totalResponses, 0),
          },
        });
      } catch (err) {
        console.error('Error fetching analytics:', err);
        return internalServerError(reply, 'Failed to fetch analytics.');
      }
    }
  );
}

export default registerQuestionnaireRoutes;
