import { makeCodexRequest } from "../codex-request.js";

async function questionsRoutes(fastify, options) {
  fastify.get(
    "/questions",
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
        page_no = 1,
        pageSize = 10,
        page_size = 10,
        question_type,
        assessment_id,
        is_public,
        level,
        category,
        use_count,
        search,
      } = request.query;
      console.log("Query Params:", request.query);
      try {
        // Get organization and user context
        const organizationId = request.user.currentOrganizationId;

        // Build search parameters properly
        const params = new URLSearchParams();

        // Handle pagination (prefer page_no over page)
        const currentPageNo = page_no || page;
        const currentPageSize = page_size || pageSize;

        params.append("page_no", currentPageNo);
        params.append("page_size", currentPageSize);

        // Handle other single value parameters
        if (search) params.append("search", search);
        if (question_type) params.append("question_type", question_type);
        if (assessment_id) params.append("assessment_id", assessment_id);
        if (is_public !== undefined) params.append("is_public", is_public);
        if (category) params.append("category", category);

        // Handle level - always send as array parameter with []
        if (level !== undefined && level !== null && level !== "") {
          const levels = Array.isArray(level) ? level : [level];
          levels.forEach((l) => params.append("level[]", l.toString()));
        }
 

        // Handle use_count - always send as array parameter with []
        if (use_count !== undefined && use_count !== null && use_count !== "") {
          const uses = Array.isArray(use_count) ? use_count : [use_count];
          uses.forEach((u) => params.append("use_count[]", u.toString()));
        }

        console.log(params.toString());
        const endpoint = `assessments/questions?${params.toString()}`;
        const response = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId
        );

        // Check if the API call was successful
        if (!response.status) {
          return reply.status(400).send({
            error: "Failed to fetch questions from assessment service",
            details: response,
          });
        }

        // Extract data from the response structure as per API documentation
        const data = response.data;
        const questions = data?.results || [];
        const totalCount = data?.count || 0;

        // Calculate total pages using the current page size
        const totalPages = Math.ceil(totalCount / parseInt(currentPageSize));

        return reply.send({
          questions,
          pagination: {
            total: totalCount,
            page: parseInt(currentPageNo),
            pageSize: parseInt(currentPageSize),
            totalPages: totalPages,
            next_cursor: data?.next_cursor || null,
            previous_cursor: data?.previous_cursor || null,
          },
        });
      } catch (err) {
        request.log.error(err);
        return reply.status(500).send({
          error: "Failed to fetch questions",
          message: err.message,
        });
      }
    }
  );

  // Create general question
  fastify.post(
    "/questions",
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

        const endpoint = "questions/create-question";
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
        return reply.status(500).send({ error: "Failed to create question" });
      }
    }
  );

  // Get random questions by type with duration
  fastify.get(
    "/questions/:questionType/random",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      const { duration = "1:00", count, difficulty } = request.query;

      try {
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;

        const params = new URLSearchParams();
        params.append("duration", duration);
        if (count) params.append("count", count);
        if (difficulty) params.append("difficulty", difficulty);

        const endpoint = `questions/${
          request.params.questionType
        }/random-questions?${params.toString()}`;
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId
        );

        return reply.send({
          questions: data.data?.results || data.data || data,
          metadata: {
            questionType: request.params.questionType,
            duration,
            count,
            difficulty,
          },
        });
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch random questions" });
      }
    }
  );

  // Get MCQ categories
  fastify.get(
    "/questions/mcq-categories",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      const { question_type = 2 } = request.query;

      try {
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;

        const params = new URLSearchParams();
        params.append("question_type", question_type);

        const endpoint = `questions/mcq-categories?${params.toString()}`;
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId
        );

        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch MCQ categories" });
      }
    }
  );

  // Download questions by type
  fastify.get(
    "/questions/download/:questionType",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      const { questionType } = request.params;
      const { format = "csv", filters } = request.query;

      try {
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;

        const endpoint = `questions/download-questions/${questionType}`;
        const response = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId
        );

        // Set appropriate headers for file download
        reply.header("Content-Type", "application/octet-stream");
        reply.header(
          "Content-Disposition",
          `attachment; filename="questions_${questionType}.${format}"`
        );

        return reply.send(response);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to download questions" });
      }
    }
  );

  // Mark question as answered for a specific candidate
  fastify.post(
    "/questions/:questionId/candidates/:candidateId/answered",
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
        const { questionId, candidateId } = request.params;

        const endpoint = `questions/${questionId}/${candidateId}/answered`;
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
          .send({ error: "Failed to mark question as answered" });
      }
    }
  );

  // Get question details
  fastify.get(
    "/questions/:id",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;

        const endpoint = `questions/${request.params.id}`;
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId
        );
        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch question details" });
      }
    }
  );

  // Update question
  fastify.put(
    "/questions/:id",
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

        const endpoint = `questions/${request.params.id}`;
        const data = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId,
          "PUT",
          request.body
        );
        return reply.send(data);
      } catch (err) {
        request.log.error(err);
        return reply.status(500).send({ error: "Failed to update question" });
      }
    }
  );

  // Delete question
  fastify.delete(
    "/questions/:id",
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

        const endpoint = `questions/delete/${request.params.id}/`;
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
        return reply.status(500).send({ error: "Failed to delete question" });
      }
    }
  );

  // List favorite question lists
  fastify.get(
    "/questions/favorite-question-lists",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('assessments', 'read'),
      ],
    },
    async (request, reply) => {
      try {
        const organizationId = request.user.currentOrganizationId;
        const userId = request.user.id;

        const endpoint = "questions/favorite-question-lists";
        const response = await makeCodexRequest(
          fastify,
          endpoint,
          organizationId,
          userId
        );

        // Fix mapping issue: Codex may wrap the list in a data key
        const lists = Array.isArray(response)
          ? response
          : response?.data || response?.results || [];

        return reply.send(lists);
      } catch (err) {
        request.log.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch favorite question lists" });
      }
    }
  );

  // Create favorite question list
  fastify.post(
    "/questions/favorite-question-lists/create",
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

        const endpoint = "questions/favorite-question-lists/create";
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
        return reply
          .status(500)
          .send({ error: "Failed to create favorite question list" });
      }
    }
  );
}

export default questionsRoutes;
