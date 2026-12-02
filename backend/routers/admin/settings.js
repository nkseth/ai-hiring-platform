export default async function settingsRoutes(fastify) {
  // Ensure the settings table exists
  fastify.get("/settings", async (request, reply) => {
    try {
      let settings = await fastify.prisma.settings.findUnique({
        where: { id: 1 },
      });

      if (!settings) {
        settings = await fastify.prisma.settings.create({
          data: {
            id: 1,
            quote: "",
            quotedBy: "",
            terms: "",
            privacy: "",
            termsUpdatedAt: new Date(),
            privacyUpdatedAt: new Date(),
          },
        });
      }

      reply.send(settings);
    } catch (error) {
      console.error(error);
      if (!reply.sent)
        reply.status(500).send({ error: "Failed to fetch settings" });
    }
  });

  // Create or update settings in one unified route
  fastify.put(
    "/settings",
    { preValidation: [fastify.authenticate, fastify.checkAdmin] },
    async (request, reply) => {
      try {
        const { quote, quotedBy, terms, privacy } = request.body;

        const updateData = {};
        if (quote !== undefined) updateData.quote = quote;
        if (quotedBy !== undefined) updateData.quotedBy = quotedBy;
        if (terms !== undefined) {
          updateData.terms = terms;
          updateData.termsUpdatedAt = new Date();
        }
        if (privacy !== undefined) {
          updateData.privacy = privacy;
          updateData.privacyUpdatedAt = new Date();
        }

        const settings = await fastify.prisma.settings.upsert({
          where: { id: 1 },
          update: updateData,
          create: {
            id: 1,
            quote: quote || "",
            quotedBy: quotedBy || "",
            terms: terms || "",
            privacy: privacy || "",
            termsUpdatedAt: new Date(),
            privacyUpdatedAt: new Date(),
          },
        });

        reply.send(settings);
      } catch (error) {
        console.error(error);
        if (error.code === "P2002") {
          reply.status(400).send({ error: "QuotedBy must be unique" });
        } else {
          reply.status(500).send({ error: "Failed to update settings" });
        }
      }
    }
  );
}
