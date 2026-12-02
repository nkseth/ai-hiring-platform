export default async function jobTitleAdminRoutes(fastify) {
  // Get all job titles
  fastify.get(
    "/job-titles",
    {
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      try {
        const { name, isActive, page = 1, pageSize = 10 } = request.query;

        // Build filter object
        const filter = {};
        if (name) {
          filter.name = {
            contains: name,
            mode: "insensitive",
          };
        }

        if (isActive !== undefined) {
          filter.isActive = isActive === "true";
        }

        // Calculate pagination
        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        // Get total count for pagination
        const [jobTitles, total] = await Promise.all([
          fastify.prisma.jobTitles.findMany({
            where: filter,
            orderBy: {  createdAt: "desc" },
            skip,
            take,
          }),
          fastify.prisma.jobTitles.count({
            where: filter,
          }),
        ]);

        // Return with pagination metadata
        reply.send({
          data: jobTitles,
          pagination: {
            total,
            page: parseInt(page),
            pageSize: parseInt(pageSize),
            totalPages: Math.ceil(total / parseInt(pageSize)),
          },
        });
      } catch (error) {
        if (reply.sent) return;
        console.error(error);
        reply.status(500).send({ error: "Failed to fetch job titles" });
      }
    }
  );

  // Create job title
  fastify.post(
    "/job-titles",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { name } = request.body;
        if (!name) {
          return reply.status(400).send({ error: "Name is required" });
        }

        const jobTitle = await fastify.prisma.jobTitles.create({
          data: { name },
        });
        reply.status(201).send(jobTitle);
      } catch (error) {
        if (reply.sent) return;
        console.error(error);
        if (error.code === "P2002") {
          return reply.status(400).send({ error: "Job title already exists" });
        }
        reply.status(500).send({ error: "Failed to create job title" });
      }
    }
  );

  // Update job title
  fastify.put(
    "/job-titles/:id",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;

        await fastify.prisma.jobTitles.update({
          where: { id: Number(id) },
          data: request.body,
        });

        const updated = await fastify.prisma.jobTitles.findUnique({
          where: { id: Number(id) },
        });

        reply.send(updated);
      } catch (error) {
        if (reply.sent) return;
        console.error(error);
        reply.status(500).send({ error: "Failed to update job title" });
      }
    }
  );

  // Delete job title
  fastify.delete(
    "/job-titles/:id",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;

        await fastify.prisma.jobTitles.delete({
          where: { id: Number(id) },
        });

        reply.status(204).send();
      } catch (error) {
        if (reply.sent) return;
        console.error(error);
        reply.status(500).send({ error: "Failed to delete job title" });
      }
    }
  );
}
