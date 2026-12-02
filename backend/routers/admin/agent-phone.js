import {
  internalServerError,
  paginatedResponse,
  successResponse,
  badRequestError,
  notFoundError
} from "../../services/utils/responseHandler.js";


async function agentPhoneRoutes(fastify, options) {
  // Get all agent phone mappings with pagination, filtering, and sorting
  fastify.get(
    "/agent-phone",
    {
     
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      fastify.log.info(
        { query: request.query },
        "Admin: Get all agent phone mappings"
      );

      const {
        page = 1,
        pageSize = 10,
        search = "",
        countryCode,
        agentId,
        provider,
        isActive,
        timezone,
        sortBy = "priority",
        sortOrder = "desc"
      } = request.query;

      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const take = parseInt(pageSize);

      try {
        // Build where clause for filtering
        let whereClause = {};

        // Search functionality
        if (search) {
          whereClause.OR = [
            { agentId: { contains: search, mode: "insensitive" } },
            { phoneNoId: { contains: search, mode: "insensitive" } },
            { country: { contains: search, mode: "insensitive" } },
            { countryCode: { contains: search, mode: "insensitive" } },
            { phoneNumber: { contains: search, mode: "insensitive" } },
            { provider: { contains: search, mode: "insensitive" } },
            { timezone: { contains: search, mode: "insensitive" } }
          ];
        }

        // Filters
        if (countryCode) {
          whereClause.countryCode = countryCode.toUpperCase();
        }

        if (agentId) {
          whereClause.agentId = { contains: agentId, mode: "insensitive" };
        }

        if (provider) {
          whereClause.provider = { contains: provider, mode: "insensitive" };
        }

        if (isActive !== undefined) {
          whereClause.isActive = isActive === "true";
        }

        if (timezone) {
          whereClause.timezone = { contains: timezone, mode: "insensitive" };
        }

        // Build orderBy clause
        const orderBy = {};
        orderBy[sortBy] = sortOrder;

        const [agentPhoneMappings, total] = await Promise.all([
          fastify.prisma.agentPhoneMapping.findMany({
            skip,
            take,
            where: whereClause,
            orderBy,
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
          }),
          fastify.prisma.agentPhoneMapping.count({
            where: whereClause,
          }),
        ]);

        return paginatedResponse(reply, {
          data: agentPhoneMappings,
          total,
          page,
          pageSize,
          message: "Agent phone mappings retrieved successfully"
        });
      } catch (err) {
        fastify.log.error(err, "Failed to fetch agent phone mappings");
        return internalServerError(reply, "Failed to fetch agent phone mappings");
      }
    }
  );

  // Get agent phone mapping by ID
  fastify.get(
    "/agent-phone/:id",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const { id } = request.params;

      fastify.log.info(
        { agentPhoneMappingId: id },
        "Admin: Get agent phone mapping by ID"
      );

      try {
        const agentPhoneMapping = await fastify.prisma.agentPhoneMapping.findUnique({
          where: { id: parseInt(id) },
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

        if (!agentPhoneMapping) {
          return notFoundError(reply, "Agent phone mapping not found");
        }

        return successResponse(reply, {
          data: agentPhoneMapping,
          message: "Agent phone mapping retrieved successfully"
        });
      } catch (err) {
        fastify.log.error(err, "Failed to fetch agent phone mapping");
        return internalServerError(reply, "Failed to fetch agent phone mapping");
      }
    }
  );

  // Create new agent phone mapping
  fastify.post(
    "/agent-phone",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const {
        agentId,
        phoneNoId,
        countryCode,
        country,
        phoneNumber,
        provider = "Twilio",
        isActive = true,
        priority = 1,
        maxConcurrentCalls = 5,
        timezone,
        firstMessage,
        metadata
      } = request.body;

      fastify.log.info(
        { agentId, phoneNoId, countryCode },
        "Admin: Create agent phone mapping"
      );

      try {
        // Check if agent-phone combination already exists
        const existingMapping = await fastify.prisma.agentPhoneMapping.findFirst({
          where: {
            agentId: agentId,
            phoneNoId: phoneNoId
          }
        });

        if (existingMapping) {
          return badRequestError(reply, "Agent phone mapping already exists for this agent and phone number");
        }

        const agentPhoneMapping = await fastify.prisma.agentPhoneMapping.create({
          data: {
            agentId,
            phoneNoId,
            countryCode: countryCode.toUpperCase(),
            country,
            phoneNumber,
            provider,
            isActive,
            priority,
            maxConcurrentCalls,
            timezone,
            firstMessage,
            metadata,
            createdBy: request.user.id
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

        fastify.log.info(
          { agentPhoneMappingId: agentPhoneMapping.id },
          "Agent phone mapping created successfully"
        );

        return successResponse(reply, {
          data: agentPhoneMapping,
          message: "Agent phone mapping created successfully"
        }, 201);
      } catch (err) {
        fastify.log.error(err, "Failed to create agent phone mapping");
        return internalServerError(reply, "Failed to create agent phone mapping");
      }
    }
  );

  // Update agent phone mapping
  fastify.put(
    "/agent-phone/:id",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
  
    },
    async (request, reply) => {
      const { id } = request.params;
      const updateData = request.body;

      fastify.log.info(
        { agentPhoneMappingId: id, updateData },
        "Admin: Update agent phone mapping"
      );

      try {
        // Check if mapping exists
        const existingMapping = await fastify.prisma.agentPhoneMapping.findUnique({
          where: { id: parseInt(id) }
        });

        if (!existingMapping) {
          return notFoundError(reply, "Agent phone mapping not found");
        }

        // If updating agentId or phoneNoId, check for duplicates
        if (updateData.agentId || updateData.phoneNoId) {
          const agentId = updateData.agentId || existingMapping.agentId;
          const phoneNoId = updateData.phoneNoId || existingMapping.phoneNoId;

          const duplicateMapping = await fastify.prisma.agentPhoneMapping.findFirst({
            where: {
              agentId,
              phoneNoId,
              NOT: {
                id: parseInt(id)
              }
            }
          });

          if (duplicateMapping) {
            return badRequestError(reply, "Agent phone mapping already exists for this agent and phone number");
          }
        }

        // Prepare update data
        const dataToUpdate = { ...updateData };
        if (dataToUpdate.countryCode) {
          dataToUpdate.countryCode = dataToUpdate.countryCode.toUpperCase();
        }

        const updatedMapping = await fastify.prisma.agentPhoneMapping.update({
          where: { id: parseInt(id) },
          data: dataToUpdate,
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

        fastify.log.info(
          { agentPhoneMappingId: id },
          "Agent phone mapping updated successfully"
        );

        return successResponse(reply, {
          data: updatedMapping,
          message: "Agent phone mapping updated successfully"
        });
      } catch (err) {
        fastify.log.error(err, "Failed to update agent phone mapping");
        return internalServerError(reply, "Failed to update agent phone mapping");
      }
    }
  );

  // Delete agent phone mapping
  fastify.delete(
    "/agent-phone/:id",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const { id } = request.params;

      fastify.log.info(
        { agentPhoneMappingId: id },
        "Admin: Delete agent phone mapping"
      );

      try {
        // Check if mapping exists
        const existingMapping = await fastify.prisma.agentPhoneMapping.findUnique({
          where: { id: parseInt(id) }
        });

        if (!existingMapping) {
          return notFoundError(reply, "Agent phone mapping not found");
        }

        await fastify.prisma.agentPhoneMapping.delete({
          where: { id: parseInt(id) }
        });

        fastify.log.info(
          { agentPhoneMappingId: id },
          "Agent phone mapping deleted successfully"
        );

        return successResponse(reply, {
          message: "Agent phone mapping deleted successfully"
        });
      } catch (err) {
        fastify.log.error(err, "Failed to delete agent phone mapping");
        return internalServerError(reply, "Failed to delete agent phone mapping");
      }
    }
  );

  // Bulk operations for agent phone mappings
  fastify.post(
    "/agent-phone/bulk",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        body: {
          type: "object",
          required: ["mappings"],
          properties: {
            mappings: {
              type: "array",
              minItems: 1,
              maxItems: 100,
              items: {
                type: "object",
                required: ["agentId", "phoneNoId", "countryCode", "country"],
                properties: {
                  agentId: { type: "string", minLength: 1, maxLength: 100 },
                  phoneNoId: { type: "string", minLength: 1, maxLength: 100 },
                  countryCode: { type: "string", minLength: 2, maxLength: 5 },
                  country: { type: "string", minLength: 1, maxLength: 100 },
                  phoneNumber: { type: "string", maxLength: 20 },
                  provider: { type: "string", maxLength: 50 },
                  isActive: { type: "boolean" },
                  priority: { type: "integer", minimum: 1, maximum: 10 },
                  maxConcurrentCalls: { type: "integer", minimum: 1, maximum: 100 },
                  timezone: { type: "string", maxLength: 50 },
                  firstMessage: { type: "string", maxLength: 1000 },
                  metadata: { type: "object" }
                }
              }
            }
          }
        }
      }
    },
    async (request, reply) => {
      const { mappings } = request.body;

      fastify.log.info(
        { count: mappings.length },
        "Admin: Bulk create agent phone mappings"
      );

      try {
        const results = {
          created: [],
          skipped: [],
          errors: []
        };

        for (const mapping of mappings) {
          try {
            // Check if mapping already exists
            const existingMapping = await fastify.prisma.agentPhoneMapping.findFirst({
              where: {
                agentId: mapping.agentId,
                phoneNoId: mapping.phoneNoId
              }
            });

            if (existingMapping) {
              results.skipped.push({
                agentId: mapping.agentId,
                phoneNoId: mapping.phoneNoId,
                reason: "Mapping already exists"
              });
              continue;
            }

            const createdMapping = await fastify.prisma.agentPhoneMapping.create({
              data: {
                ...mapping,
                countryCode: mapping.countryCode.toUpperCase(),
                provider: mapping.provider || "Twilio",
                isActive: mapping.isActive !== undefined ? mapping.isActive : true,
                priority: mapping.priority || 1,
                maxConcurrentCalls: mapping.maxConcurrentCalls || 5,
                createdBy: request.user.id
              }
            });

            results.created.push(createdMapping);
          } catch (err) {
            results.errors.push({
              agentId: mapping.agentId,
              phoneNoId: mapping.phoneNoId,
              error: err.message
            });
          }
        }

        fastify.log.info(
          { 
            created: results.created.length,
            skipped: results.skipped.length,
            errors: results.errors.length
          },
          "Bulk agent phone mapping operation completed"
        );

        return successResponse(reply, {
          data: results,
          message: `Bulk operation completed: ${results.created.length} created, ${results.skipped.length} skipped, ${results.errors.length} errors`
        });
      } catch (err) {
        fastify.log.error(err, "Failed to bulk create agent phone mappings");
        return internalServerError(reply, "Failed to bulk create agent phone mappings");
      }
    }
  );

  // Get agent phone mappings by country
  fastify.get(
    "/agent-phone/country/:countryCode",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const { countryCode } = request.params;
      const { isActive = true } = request.query;

      fastify.log.info(
        { countryCode, isActive },
        "Admin: Get agent phone mappings by country"
      );

      try {
        const whereClause = {
          countryCode: countryCode.toUpperCase()
        };

        if (isActive !== undefined) {
          whereClause.isActive = isActive === "true";
        }

        const mappings = await fastify.prisma.agentPhoneMapping.findMany({
          where: whereClause,
          orderBy: [
            { priority: "asc" },
            { createdAt: "desc" }
          ],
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

        return successResponse(reply, {
          data: mappings,
          message: `Agent phone mappings for ${countryCode.toUpperCase()} retrieved successfully`
        });
      } catch (err) {
        fastify.log.error(err, "Failed to fetch agent phone mappings by country");
        return internalServerError(reply, "Failed to fetch agent phone mappings by country");
      }
    }
  );

  // Get agent phone mappings by agent ID
  fastify.get(
    "/agent-phone/agent/:agentId",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const { agentId } = request.params;
      const { isActive = true } = request.query;

      fastify.log.info(
        { agentId, isActive },
        "Admin: Get agent phone mappings by agent ID"
      );

      try {
        const whereClause = {
          agentId: agentId
        };

        if (isActive !== undefined) {
          whereClause.isActive = isActive === "true";
        }

        const mappings = await fastify.prisma.agentPhoneMapping.findMany({
          where: whereClause,
          orderBy: [
            { priority: "asc" },
            { createdAt: "desc" }
          ],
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

        return successResponse(reply, {
          data: mappings,
          message: `Agent phone mappings for agent ${agentId} retrieved successfully`
        });
      } catch (err) {
        fastify.log.error(err, "Failed to fetch agent phone mappings by agent ID");
        return internalServerError(reply, "Failed to fetch agent phone mappings by agent ID");
      }
    }
  );

  // Toggle active status
  fastify.patch(
    "/agent-phone/:id/toggle-active",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const { id } = request.params;

      fastify.log.info(
        { agentPhoneMappingId: id },
        "Admin: Toggle agent phone mapping active status"
      );

      try {
        const existingMapping = await fastify.prisma.agentPhoneMapping.findUnique({
          where: { id: parseInt(id) }
        });

        if (!existingMapping) {
          return notFoundError(reply, "Agent phone mapping not found");
        }

        const updatedMapping = await fastify.prisma.agentPhoneMapping.update({
          where: { id: parseInt(id) },
          data: { isActive: !existingMapping.isActive },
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

        fastify.log.info(
          { agentPhoneMappingId: id, newStatus: updatedMapping.isActive },
          "Agent phone mapping status toggled successfully"
        );

        return successResponse(reply, {
          data: updatedMapping,
          message: `Agent phone mapping ${updatedMapping.isActive ? 'activated' : 'deactivated'} successfully`
        });
      } catch (err) {
        fastify.log.error(err, "Failed to toggle agent phone mapping status");
        return internalServerError(reply, "Failed to toggle agent phone mapping status");
      }
    }
  );
  
}

export default agentPhoneRoutes;