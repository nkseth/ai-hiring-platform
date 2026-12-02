import { createAssessmentAttempt, updateAttemptCreation } from "../../../services/utils/attemptService.js";
import { makeCodexRequest, makeCodexFileRequest } from "../codex-request.js";
import { completeAttemptWithSuccess, completeAttemptWithFailure } from "../../../services/utils/attemptService.js";
import fastifyMultipart from "@fastify/multipart";

async function assessmentRoutes(fastify, options) {
  // Register multipart support for file uploads in this route
  fastify.register(fastifyMultipart, {
    limits: { 
      fileSize: 50 * 1024 * 1024, // 50MB limit
    }
  });
  // Get all assessments
  fastify.get(
    "/assessments",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      const {
        page = 1,
        pageSize = 10,
        cursor,
        search,
        assessment_type,
        assessment_status,
        is_active,
        is_proctored,
        show_result,
        assessment_start_time_from,
        assessment_start_time_to,
        assessment_end_time_from,
        assessment_end_time_to,
        ordering,
      } = request.query;

      try {
        // Validate organization exists
        if (!request.user?.currentOrganizationId) {
          return reply
            .status(400)
            .send({ error: "No organization ID found for user" });
        }

        // Build query parameters for Codex API
        const params = new URLSearchParams();
        params.append("page_no", page.toString());
        params.append("page_size", pageSize.toString());

        if (cursor) {
          params.append("cursor", cursor);
        }

        // Add search filter
        if (search) {
          params.append("search", search);
        }

        // Add assessment type filter
        if (assessment_type) {
          params.append("assessment_type", assessment_type.toString());
        }

        // Add assessment status filter
        if (assessment_status) {
          params.append("assessment_status", assessment_status.toString());
        }

        // Add active status filter
        if (is_active !== undefined) {
          params.append("is_active", is_active.toString());
        }

        // Add proctored filter
        if (is_proctored !== undefined) {
          params.append("is_proctored", is_proctored.toString());
        }

        // Add show result filter
        if (show_result !== undefined) {
          params.append("show_result", show_result.toString());
        }

        // Add date range filters for start time
        if (assessment_start_time_from) {
          try {
            // Convert to YYYY-MM-DD HH:mm:ss format instead of ISO
            const startTimeFrom = new Date(assessment_start_time_from).toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '');
            params.append(
              "assessment_start_time_from",
              startTimeFrom
            );
          } catch (error) {
            request.log.warn({ assessment_start_time_from }, "Invalid start time format");
          }
        }

        if (assessment_start_time_to) {
          try {
            // Convert to YYYY-MM-DD HH:mm:ss format instead of ISO
            const startTimeTo = new Date(assessment_start_time_to).toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '');
            params.append("assessment_start_time_to", startTimeTo);
          } catch (error) {
            request.log.warn({ assessment_start_time_to }, "Invalid start time to format");
          }
        }

        // Add date range filters for end time
        if (assessment_end_time_from) {
          try {
            // Convert to YYYY-MM-DD HH:mm:ss format instead of ISO
            const endTimeFrom = new Date(assessment_end_time_from).toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '');
            params.append("assessment_end_time_from", endTimeFrom);
          } catch (error) {
            request.log.warn({ assessment_end_time_from }, "Invalid end time from format");
          }
        }

        if (assessment_end_time_to) {
          try {
            // Convert to YYYY-MM-DD HH:mm:ss format instead of ISO
            const endTimeTo = new Date(assessment_end_time_to).toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '');
            params.append("assessment_end_time_to", endTimeTo);
          } catch (error) {
            request.log.warn({ assessment_end_time_to }, "Invalid end time to format");
          }
        }

        // Add ordering
        if (ordering) {
          params.append("ordering", ordering);
        }

        const endpoint = `assessments?${params.toString()}`;
        const organizationId = request.user.currentOrganizationId;

        const data = await makeCodexRequest(fastify, endpoint, organizationId);

        // Validate response structure
        if (!data || typeof data !== "object") {
          throw new Error("Invalid response format from Codex API");
        }

        const results = data.data?.results || [];
        const count = data.data?.count || 0;

        return reply.send({
          assessments: results,
          pagination: {
            total: count,
            page: parseInt(page),
            pageSize: parseInt(pageSize),
            nextCursor: data.data?.next_cursor || null,
            previousCursor: data.data?.previous_cursor || null,
          },
        });
      } catch (err) {
        request.log.error(
          {
            error: err.message,
            stack: err.stack,
            organizationId: request.user?.currentOrganizationId,
            endpoint: `/assessments`,
          },
          "Failed to fetch assessments"
        );

        // Return different status codes based on error type
        if (
          err.message.includes("Organization") &&
          err.message.includes("not found")
        ) {
          return reply.status(404).send({ error: "Organization not found" });
        } else if (
          err.message.includes("does not have a Codex organization ID")
        ) {
          return reply
            .status(400)
            .send({ error: "Organization not configured for assessments" });
        } else if (err.message.includes("Network error")) {
          return reply
            .status(503)
            .send({ error: "Service temporarily unavailable" });
        } else {
          return reply
            .status(500)
            .send({ error: "Failed to fetch assessments" });
        }
      }
    }
  );

  fastify.get(
    "/assessments/active",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      const { page = 1, pageSize = 10, search } = request.query;

      try {
        // Validate organization exists
        if (!request.user?.currentOrganizationId) {
          return reply
            .status(400)
            .send({ error: "No organization ID found for user" });
        }

        // Build query parameters for Codex API
        const params = new URLSearchParams();
        params.append("page_no", page.toString());
        params.append("page_size", pageSize.toString());

        // Add search filter
        if (search) {
          params.append("search", search);
        }

        const endpoint = `assessments?${params.toString()}&assessment_status=2,3`;
        const organizationId = request.user.currentOrganizationId;

        const data = await makeCodexRequest(fastify, endpoint, organizationId);

        // Validate response structure
        if (!data || typeof data !== "object") {
          throw new Error("Invalid response format from Codex API");
        }

        const results = data.data?.results || [];
        const count = data.data?.count || 0;

        return reply.send({
          assessments: results,
          pagination: {
            total: count,
            page: parseInt(page),
            pageSize: parseInt(pageSize),
            nextCursor: data.data?.next_cursor || null,
            previousCursor: data.data?.previous_cursor || null,
          },
        });
      } catch (err) {
        request.log.error(
          {
            error: err.message,
            stack: err.stack,
            organizationId: request.user?.currentOrganizationId,
            endpoint: `/assessments`,
          },
          "Failed to fetch assessments"
        );
      }
    }
  );
  // Get assessment details
  fastify.get(
    "/assessments/:id/details",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const endpoint = `assessments/${request.params.id}/details`;
        const organizationId = request.user.currentOrganizationId;

        const data = await makeCodexRequest(fastify, endpoint, organizationId);
        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch assessment details" });
      }
    }
  );

  // Get assessment candidates
  fastify.get(
    "/assessments/candidates/:assessmentId",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      const {
        page = 1,
        pageSize = 10,
        search,
        status,
        score_from,
        score_to,
        submission_time_from,
        submission_time_to,
        sortBy,
        sortOrder = "asc",
      } = request.query;

      try {
        // Get data from Codex API (limited to 3 params)
        const params = new URLSearchParams();
        params.append("page_no", page);
        params.append("page_size", pageSize);

        const endpoint = `assessments/${
          request.params.assessmentId
        }/candidates?${params.toString()}`;
        const data = await makeCodexRequest(endpoint);

        let candidates = data.data?.results || data.data || [];

        // Apply server-side filtering for candidates
        const candidateFilters = {
          search,
          status,
          score_from: score_from ? parseFloat(score_from) : null,
          score_to: score_to ? parseFloat(score_to) : null,
          submission_time_from,
          submission_time_to,
        };

        // candidates = applyCandidateFilters(candidates, candidateFilters);

        // // Apply sorting
        // if (sortBy) {
        //   candidates = applySorting(candidates, sortBy, sortOrder);
        // }

        return reply.send({
          candidates,
          pagination: {
            total: candidates.length,
            page: parseInt(page),
            pageSize: parseInt(pageSize),
          },
        });
      } catch (err) {
        request.log.error(err);
        return reply.status(500).send({ error: "Failed to fetch candidates" });
      }
    }
  );

  fastify.get(
    "/assessments/:assessmentId/candidates/:candidateId/details",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const { assessmentId, candidateId } = request.params;
        const endpoint = `assessments/${assessmentId}/${candidateId}/details`;
        const data = await makeCodexRequest(endpoint);
        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch assessment candidate details" });
      }
    }
  );

  // Get assessment questions
  fastify.get(
    "/assessments/:id/questions",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      const { page = 1, pageSize = 10 } = request.query;

      try {
        const params = new URLSearchParams();
        params.append("page_no", page);
        params.append("assessment_id", request.params.id);
        if (pageSize) params.append("page_size", pageSize);
        const organizationId = request.user.currentOrganizationId;
        const endpoint = `assessments/questions?${params.toString()}`;
        const data = await makeCodexRequest(fastify, endpoint, organizationId);
        let questions = data.data?.results || data.data || [];

        return reply.send({
          questions,
          pagination: {
            total: data.data?.count || questions.length,
            page: parseInt(page),
            pageSize: parseInt(pageSize),
          },
        });
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch assessment questions" });
      }
    }
  );

  // Add candidate to assessment
  fastify.post(
    "/assessments/add-candidate",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const endpoint = "candidates/add-candidate";
        const organizationId = request.user.currentOrganizationId;
        const userId = null;
        console.log(request.body);

        const { candidateId } = request.body;
        if (!candidateId) {
          return reply.status(400).send({ error: " Candidate ID is required" });
        }

        const candidate = await fastify.prisma.jobUser.findUnique({
          where: { id: Number(candidateId) },
          select: {
            email: true, // Fetch the email if needed
            jobId: true, // Fetch the jobId if needed
          },
        });
        console.log(candidate);

        const assessmentJobSetting = await fastify.prisma.jobSettings.findFirst(
          {
            where: {
              jobId: candidate.jobId,
              settingType: "ASSESSMENT",
            },
            select: {
              metadata: true,
            },
          }
        );

        if (
          !assessmentJobSetting ||
          !assessmentJobSetting.metadata?.assessment_id
        ) {
          return reply
            .status(404)
            .send({ error: "Assessment not found for this job" });
        }

        const assessmentId = assessmentJobSetting?.metadata?.assessment_id;
        console.log("Assessment ID from jobSettings:", assessmentId);

        // Create assessment attempt using generic service
        const newLevelAttempt = await createAssessmentAttempt(fastify.prisma, {
          candidateId: candidateId.toString(),
          jobId: candidate.jobId,
          organizationId,
          stageType: 'ASSESSMENT',
          assessmentId,
          candidateEmail: candidate.email,
          assessmentDetails: assessmentJobSetting.metadata,
          endpoint
        });

        const bodyData = {
          email: candidate.email,
          assessment_id: assessmentId,
           metadata: {
              jobId: candidate.jobId,
              candidateId: Number(candidateId),
              organizationId: organizationId,
              assessmentId: assessmentId,
              attemptId: newLevelAttempt.id
            }
        };
        
        
        try {
          const data = await makeCodexRequest(
            fastify,
            endpoint,
            organizationId,
            userId,
            "POST",
            bodyData,
            "form"
          );

          // Check if Codex API returned an error
          if (data && (data.status === false || data.error || data.statusCode >= 400)) {
            const failureSummary = "We are unable to send the assessment at this time. We are working on fixing it soon.";
            await completeAttemptWithFailure(fastify.prisma, newLevelAttempt.id, new Error(data.error), failureSummary);
            
            return reply.status(200).send({
              success: false,
              message: failureSummary,
              attemptId: newLevelAttempt.id,
              candidateId: candidateId,
              assessmentId: assessmentId,
              attemptStatus: 'FAILED'
            });
          }

          // Handle successful response
          if (data?.candidate_details?.[0]?.id) {
            await fastify.prisma.jobUser.update({
              where: { id: Number(candidateId) },
              data: { assessmentCandidateId: data.candidate_details[0].id },
            });

            const successSummary = `Assessment invitation sent successfully. Candidate has been registered for assessment.`;
            await updateAttemptCreation(fastify.prisma, newLevelAttempt.id, data, successSummary);
          } else {
            // Unexpected response format - still mark as success but with warning
            const warningSummary = "Assessment sent but response format was unexpected. Manual verification may be required.";
            await updateAttemptCreation(fastify.prisma, newLevelAttempt.id, data, warningSummary);
          }

          return reply.status(201).send({
            success: true,
            message: "Assessment invitation processed successfully",
            attemptId: newLevelAttempt.id,
            candidateId: candidateId,
            assessmentId: assessmentId,
            attemptStatus: 'COMPLETED'
          });

        } catch (apiError) {
          const failureSummary = "We are unable to send the assessment at this time. We are working on fixing it soon.";
          await completeAttemptWithFailure(fastify.prisma, newLevelAttempt.id, apiError, failureSummary);
          
          return reply.status(200).send({
            success: false,
            message: failureSummary,
            attemptId: newLevelAttempt.id,
            candidateId: candidateId,
            assessmentId: assessmentId,
            attemptStatus: 'FAILED'
          });
        }
      } catch (err) {
        request.log.error({
          error: err.message,
          candidateId: request.body.candidateId,
          endpoint: "assessments/add-candidate"
        }, "Failed to add candidate to assessment");
        
        return reply.status(500).send({ 
          success: false,
          message: "Internal server error occurred",
          error: err.message 
        });
      }
    }
  );

  // Remove candidate from assessment
  fastify.delete(
    "/assessments/remove-candidate",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const endpoint = "candidates/remove-candidate";
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;

        const { candidateId, codexCandidateId } = request.body;
        
        if (!candidateId) {
          return reply.status(400).send({ error: "Candidate ID is required" });
        }

        // Fetch candidate details
        const candidate = await fastify.prisma.jobUser.findUnique({
          where: { id: Number(candidateId) },
          select: {
            email: true,
            jobId: true,
            assessmentCandidateId: true,
          },
        });

        if (!candidate) {
          return reply.status(404).send({ error: "Candidate not found" });
        }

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

        if (!assessmentJobSetting || !assessmentJobSetting.metadata?.assessment_id) {
          return reply.status(404).send({ error: "Assessment not found for this job" });
        }

        const assessmentId = assessmentJobSetting.metadata.assessment_id;

        // Use codexCandidateId from request body or fallback to stored assessmentCandidateId
        const candidateIdToRemove = codexCandidateId || candidate.assessmentCandidateId;

        if (!candidateIdToRemove) {
          return reply.status(400).send({ 
            error: "No Codex candidate ID found. Candidate may not be registered in the assessment." 
          });
        }

        // Prepare body data for Codex API
        const bodyData = {
          candidate_ids: [Number(candidateIdToRemove)],
          assessment_id: Number(assessmentId)
        };

        try {
          const data = await makeCodexRequest(
            fastify,
            endpoint,
            organizationId,
            userId,
            "DELETE",
            bodyData
          );

          // Check if Codex API returned an error
          if (data && (data.status === false || data.error || data.statusCode >= 400)) {
            return reply.status(400).send({
              success: false,
              message: "Failed to remove candidate from assessment",
              error: data.error || "Unknown error",
              candidateId: candidateId,
              assessmentId: assessmentId
            });
          }

          // Clear the assessmentCandidateId from our database
          await fastify.prisma.jobUser.update({
            where: { id: Number(candidateId) },
            data: { assessmentCandidateId: null },
          });

          return reply.status(200).send({
            success: true,
            message: "Candidate removed from assessment successfully",
            candidateId: candidateId,
            assessmentId: assessmentId,
            data: data
          });

        } catch (apiError) {
          return reply.status(500).send({
            success: false,
            message: "Failed to remove candidate from assessment",
            error: apiError.message,
            candidateId: candidateId,
            assessmentId: assessmentId
          });
        }
      } catch (err) {
        request.log.error({
          error: err.message,
          candidateId: request.body.candidateId,
          endpoint: "assessments/remove-candidate"
        }, "Failed to remove candidate from assessment");
        
        return reply.status(500).send({ 
          success: false,
          message: "Internal server error occurred",
          error: err.message 
        });
      }
    }
  );

  // Get candidate details
  fastify.get(
    "/assessments/:assessmentId/:candidateId/details", // Fixed route structure
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      const { assessmentId, candidateId } = request.params;

      try {
        const endpoint = `/assessments/${assessmentId}/${candidateId}/details`;
        const organizationId = request.user.currentOrganizationId;
        const data = await makeCodexRequest(fastify, endpoint, organizationId);

        return reply.send({
          candidate: data.data,
        });
      } catch (err) {
        request.log.error(err);
        if (err.message.includes("404")) {
          return reply.status(404).send({ error: "Candidate not found" });
        }
        return reply
          .status(500)
          .send({ error: "Failed to fetch candidate details" });
      }
    }
  );


  // Create assessment
  fastify.post(
    "/assessments",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const endpoint = "assessments/create-assessment";
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "POST",
          request.body
        );
        return reply.status(201).send(data);
      } catch (err) {
        request.log.error(err);
        return reply.status(500).send({ error: "Failed to create assessment" });
      }
    }
  );

  // Update assessment
  fastify.put(
    "/assessments/:id",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      console.log(request.body);
      try {
        const endpoint = "assessments/update-assessment";
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "PUT",
          request.body
        );
        console.log(data);
        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        console.log(err);
        return reply.status(500).send({ error: "Failed to update assessment" });
      }
    }
  );

  // Clone assessment
  fastify.post(
    "/assessments/clone-assessment/:id",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const endpoint = `assessments/clone-assessment/${request.params.id}`;
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "POST"
        );
        return reply.status(201).send(data);
      } catch (err) {
        request.log.error(err);
        return reply.status(500).send({ error: "Failed to clone assessment" });
      }
    }
  );

  // Delete assessment
  fastify.delete(
    "/assessments/:id",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const endpoint = `assessments/delete-assessment/${request.params.id}`;
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "DELETE"
        );
        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        return reply.status(500).send({ error: "Failed to delete assessment" });
      }
    }
  );

  // Add questions to assessment
  fastify.post(
    "/assessments/add-questions",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const endpoint = "assessments/add-questions";
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;
        console.log(request.body);
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "POST",
          request.body
        );
        console.log(data);
        return reply.status(201).send(data);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to add questions to assessment" });
      }
    }
  );

  // Add random questions to assessment
  fastify.post(
    "/assessments/:id/questions/random",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        console.log(request.body);

        const endpoint = "assessments/add-random-questions";
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "POST",
          request.body
        );
        console.log(data);
        return reply.status(201).send(data);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to add random questions to assessment" });
      }
    }
  );

  // Remove questions from assessment
  fastify.delete(
    "/assessments/remove-questions",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const endpoint = "assessments/remove-questions";
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;
        console.log(request.body, userId);
        
        // Use makeCodexRequest with proper JSON content type (default)
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "DELETE",
          request.body
        );
        console.log(data);
        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to remove questions from assessment" });
      }
    }
  );

  // Get candidate results (file download)
  fastify.post(
    "/assessments/:assessmentId/:candidateId/result",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      const { assessmentId, candidateId } = request.params;
      const { currentOrgId } = request.query;

      try {
        const endpoint = `submission/candidate/result`;
        // Use query parameter if provided, otherwise fall back to user's current organization
        const organizationId = parseInt(currentOrgId) 

        // Validate organizationId
        if (!organizationId) {
          return reply.status(400).send({ 
            error: "Organization ID is required" 
          });
        }
        
        // Create JSON body for the request
        const bodyData = {
          assessment_id: parseInt(assessmentId), 
          candidate_id: parseInt(candidateId),
          format_type: 1
        };
        
        // Use makeCodexFileRequest for file download
        const result = await makeCodexFileRequest(
          fastify,
          endpoint,
          organizationId,
          request.user.id,
          "POST",
          bodyData,
          true, // isDownload = true
          "application/json"
        );

        if (!result.status) {
          return reply.status(500).send({ 
            error: "Failed to fetch candidate results",
            details: result.error 
          });
        }

        // Set headers for file download
        if (result.headers) {
          Object.keys(result.headers).forEach(key => {
            if (result.headers[key]) {
              reply.header(key, result.headers[key]);
            }
          });
        }
        
        // Send the file buffer
        return reply.send(result.buffer);
      } catch (err) {
        request.log.error(err);
        if (err.message.includes("404")) {
          return reply.status(404).send({ error: "Candidate not found" });
        }
        return reply
          .status(500)
          .send({ error: "Failed to fetch candidate results" });
      }
    }
  );

  // Bulk upload questions from Excel file
  fastify.post(
    "/questions/bulk-upload",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
           const { currentOrgId } = request.query;
      try {
         const organizationId = parseInt(currentOrgId) 
        const parts = request.parts();
        let fileBuffer = null;
        let filename = null;
        let mimetype = null;
        const fields = {};
        
        for await (const part of parts) {
          if (part.type === 'file' && part.fieldname === 'question_excel') {
            fileBuffer = await part.toBuffer();
            filename = part.filename;
            mimetype = part.mimetype;
          } else if (part.type === 'field') {
            fields[part.fieldname] = part.value;
          }
        }
        
        if (!fileBuffer) {
          return reply.status(400).send({ 
            error: "No Excel file uploaded. Please upload a file with field name 'question_excel'" 
          });
        }

        // Create FormData for file upload
        const formData = new FormData();
        const blob = new Blob([fileBuffer], { type: mimetype });
        
        formData.append('question_excel', blob, filename);
        formData.append('question_type', fields.question_type || '2');
        formData.append('create_group', fields.create_group || 'true');
        formData.append('group_name', fields.group_name || 'Codex_MCQ_Question_Template');

        const endpoint = "questions/bulk-upload";
        const userId = request.user.id;

        const result = await makeCodexFileRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "POST",
          formData,
          false // isDownload = false
        );

        if (!result.status) {
          return reply.status(500).send({ 
            error: "Failed to upload questions",
            details: result.error 
          });
        }

        return reply.status(201).send({
          message: "Questions uploaded successfully",
          data: "Questions uploaded successfully"
        });
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ 
            error: "Failed to upload questions", 
            details: err.message 
          });
      }
    }
  );

  // Add a question to a favorite question list
  fastify.post(
    "/assessments/favorite-question/add",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;

        const endpoint = "assessments/favorite-question/add";
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "POST",
          request.body
        );
        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to add question to favorite list" });
      }
    }
  );

  // Remove a question from a favorite question list
  fastify.post(
    "/assessments/favorite-question/remove",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;

        const endpoint = "assessments/favorite-question/remove";
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "POST",
          request.body
        );
        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to remove question from favorite list" });
      }
    }
  );
}
export default assessmentRoutes;