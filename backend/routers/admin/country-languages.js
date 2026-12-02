import {
  successWithData,
  successCreated,
  successUpdated,
  successDeleted,
  badRequestError,
  notFoundError,
  conflictError,
  internalServerError,
  paginatedResponse
} from "../../services/utils/responseHandler.js";


async function countryLanguagesRoutes(fastify, options) {
  // Get all country language mappings with pagination, filtering, and sorting
  fastify.get(
    "/languages",
    {
     
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      fastify.log.info(
        { query: request.query },
        "Admin: Get all country language mappings"
      );

      const {
        page = 1,
        pageSize = 10,
        search = "",
        countryCode,
        languageCode,
        isNative,
        isPrimary,
        isActive,
        proficiency,
        region,
        sortBy = "createdAt",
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
            { country: { contains: search, mode: "insensitive" } },
            { languageName: { contains: search, mode: "insensitive" } },
            { countryCode: { contains: search, mode: "insensitive" } },
            { languageCode: { contains: search, mode: "insensitive" } },
            { region: { contains: search, mode: "insensitive" } },
            { dialectVariant: { contains: search, mode: "insensitive" } }
          ];
        }

        // Filters
        if (countryCode) {
          whereClause.countryCode = countryCode;
        }

        if (languageCode) {
          whereClause.languageCode = languageCode;
        }

        if (isNative !== undefined) {
          whereClause.isNative = isNative === "true";
        }

        if (isPrimary !== undefined) {
          whereClause.isPrimary = isPrimary === "true";
        }

        if (isActive !== undefined) {
          whereClause.isActive = isActive === "true";
        }

        if (proficiency) {
          whereClause.proficiency = proficiency;
        }

        if (region) {
          whereClause.region = { contains: region, mode: "insensitive" };
        }

        // Build orderBy clause
        const orderBy = {};
        orderBy[sortBy] = sortOrder;

        const [countryLanguages, total] = await Promise.all([
          fastify.prisma.countryLanguageMapping.findMany({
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
          fastify.prisma.countryLanguageMapping.count({
            where: whereClause,
          }),
        ]);

        return paginatedResponse(reply, {
          data: countryLanguages,
          total,
          page,
          pageSize,
          message: "Country language mappings retrieved successfully"
        });
      } catch (err) {
        fastify.log.error(err, "Failed to fetch country language mappings");
        return internalServerError(reply, "Failed to fetch country language mappings");
      }
    }
  );

  // Get country language mapping by ID
  fastify.get(
    "/languages/:id",
    {

      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      fastify.log.info(
        { params: request.params },
        "Admin: Get country language mapping by ID"
      );

      const { id } = request.params;

      try {
        const countryLanguage = await fastify.prisma.countryLanguageMapping.findUnique({
          where: { id: Number(id) },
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

        if (!countryLanguage) {
          return notFoundError(reply, "Country language mapping not found");
        }

        return successWithData(reply, countryLanguage, "Country language mapping retrieved successfully");
      } catch (err) {
        fastify.log.error(err, "Failed to fetch country language mapping");
        return internalServerError(reply, "Failed to fetch country language mapping");
      }
    }
  );

  // Create new country language mapping
  fastify.post(
    "/languages",
    {

      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      fastify.log.info(
        { body: request.body },
        "Admin: Create country language mapping"
      );

      const {
        countryCode,
        country,
        languageName,
        isNative = false,
        isPrimary = false,
        isActive = true,
        priority = 1,
        metadata
      } = request.body;

      // Input validation
      if (!countryCode || countryCode.length > 5) {
        return badRequestError(reply, "Invalid country code");
      }

      if (!country || country.length > 100) {
        return badRequestError(reply, "Invalid country name");
      }

      if (!languageName || languageName.length > 100) {
        return badRequestError(reply, "Invalid language name");
      }

      // Generate language code from language name (lowercase, spaces to underscores)
      const languageCode = languageName.toLowerCase().replace(/\s+/g, '_');

      if (languageCode.length > 10) {
        return badRequestError(reply, "Generated language code is too long (max 10 characters)");
      }

      try {
        const countryLanguage = await fastify.prisma.countryLanguageMapping.create({
          data: {
            countryCode: countryCode.toUpperCase(),
            country,
            languageCode,
            languageName,
            isNative,
            isPrimary,
            isActive,
            priority,
            metadata,
            createdBy: request.user.id,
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
          { countryLanguageId: countryLanguage.id },
          "Country language mapping created"
        );

        return successCreated(reply, countryLanguage, "Country language mapping created successfully");
      } catch (err) {
        fastify.log.error(err, "Failed to create country language mapping");
        
        if (err.code === "P2002") {
          return conflictError(reply, "Country language mapping already exists for this country and language combination");
        }
        
        return internalServerError(reply, "Failed to create country language mapping");
      }
    }
  );

  // Update country language mapping
  fastify.put(
    "/languages/:id",
    {
    
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      fastify.log.info(
        { params: request.params, body: request.body },
        "Admin: Update country language mapping"
      );

      const { id } = request.params;
      const updateData = { ...request.body };

      // Input validation
      if (updateData.countryCode && updateData.countryCode.length > 5) {
        return badRequestError(reply, "Invalid country code");
      }

      if (updateData.country && updateData.country.length > 100) {
        return badRequestError(reply, "Invalid country name");
      }

      if (updateData.languageName && updateData.languageName.length > 100) {
        return badRequestError(reply, "Invalid language name");
      }

      // Generate language code from language name if language name is provided
      if (updateData.languageName) {
        const generatedLanguageCode = updateData.languageName.toLowerCase().replace(/\s+/g, '_');
        
        if (generatedLanguageCode.length > 10) {
          return badRequestError(reply, "Generated language code is too long (max 10 characters)");
        }
        
        updateData.languageCode = generatedLanguageCode;
      }

      // Remove languageCode from request body if it was sent (we generate it)
      if (request.body.languageCode) {
        delete updateData.languageCode;
        if (updateData.languageName) {
          updateData.languageCode = updateData.languageName.toLowerCase().replace(/\s+/g, '_');
        }
      }

      if (updateData.percentage !== undefined && (updateData.percentage < 0 || updateData.percentage > 100)) {
        return badRequestError(reply, "Percentage must be between 0 and 100");
      }

      try {
        // Check if mapping exists
        const existingMapping = await fastify.prisma.countryLanguageMapping.findUnique({
          where: { id: Number(id) },
        });

        if (!existingMapping) {
          return notFoundError(reply, "Country language mapping not found");
        }

        // Normalize data
        if (updateData.countryCode) {
          updateData.countryCode = updateData.countryCode.toUpperCase();
        }

        const countryLanguage = await fastify.prisma.countryLanguageMapping.update({
          where: { id: Number(id) },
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
          },
        });

        fastify.log.info(
          { countryLanguageId: countryLanguage.id },
          "Country language mapping updated"
        );

        return successUpdated(reply, countryLanguage, "Country language mapping updated successfully");
      } catch (err) {
        fastify.log.error(err, "Failed to update country language mapping");
        
        if (err.code === "P2002") {
          return conflictError(reply, "Country language mapping already exists for this country and language combination");
        }
        
        return internalServerError(reply, "Failed to update country language mapping");
      }
    }
  );

  // Delete country language mapping
  fastify.delete(
    "/languages/:id",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      fastify.log.info(
        { params: request.params },
        "Admin: Delete country language mapping"
      );

      const { id } = request.params;

      try {
        // Check if mapping exists
        const existingMapping = await fastify.prisma.countryLanguageMapping.findUnique({
          where: { id: Number(id) },
        });

        if (!existingMapping) {
          return notFoundError(reply, "Country language mapping not found");
        }

        await fastify.prisma.countryLanguageMapping.delete({
          where: { id: Number(id) },
        });

        fastify.log.info({ countryLanguageId: id }, "Country language mapping deleted");

        return successDeleted(reply, "Country language mapping deleted successfully");
      } catch (err) {
        fastify.log.error(err, "Failed to delete country language mapping");
        return internalServerError(reply, "Failed to delete country language mapping");
      }
    }
  );
}

export default countryLanguagesRoutes;