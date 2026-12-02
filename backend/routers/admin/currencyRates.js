import {
  getCurrencyRatesSchema,
  createCurrencyRateSchema,
  updateCurrencyRateSchema,
  deleteCurrencyRateSchema
} from "./schema.js";

/**
 * Currency Rates Admin Routes
 * Handles CRUD for currency rates.
 * Production-ready: error handling, logging, input validation, DB schema alignment.
 */
export default async function currencyRatesRoutes(fastify) {
  // Get all currency rates
  fastify.get("/currency-rates", {
    schema: getCurrencyRatesSchema,
    preValidation: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const { currency, isActive, page = 1, pageSize = 10 } = request.query;
      const filter = {};
      if (currency) {
        filter.currency = { contains: currency, mode: "insensitive" };
      }
      if (isActive !== undefined) {
        filter.isActive = isActive === "true";
      }
      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const take = parseInt(pageSize);
      const [currencyRates, total] = await Promise.all([
        fastify.prisma.currencyRates.findMany({
          where: filter,
          orderBy: { currency: "asc" },
          skip,
          take
        }),
        fastify.prisma.currencyRates.count({ where: filter })
      ]);
      reply.send({
        data: currencyRates,
        pagination: {
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          totalPages: Math.ceil(total / parseInt(pageSize))
        }
      });
    } catch (error) {
      fastify.log.error(error, "Failed to fetch currency rates");
      reply.status(500).send({ error: "Failed to fetch currency rates" });
    }
  });

  // Create currency rate
  fastify.post("/currency-rates", {
    schema: createCurrencyRateSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const { currency, credits } = request.body;
      if (!currency || credits === undefined) {
        return reply.status(400).send({ error: "Currency and credits are required" });
      }
      const currencyRate = await fastify.prisma.currencyRates.create({
        data: { currency, defaultRate: credits }
      });
      reply.status(201).send(currencyRate);
    } catch (error) {
      fastify.log.error(error, "Failed to create currency rate");
      if (error.code === "P2002") {
        return reply.status(400).send({ error: "Currency rate already exists" });
      }
      reply.status(500).send({ error: "Failed to create currency rate" });
    }
  });

  // Update currency rate
  fastify.put("/currency-rates/:id", {
    schema: updateCurrencyRateSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { currency, credits, isActive } = request.body;
      const data = {};
      if (currency !== undefined) data.currency = currency;
      if (credits !== undefined) data.defaultRate = credits;
      if (isActive !== undefined) data.isActive = isActive;
      const updated = await fastify.prisma.currencyRates.update({
        where: { currencyId: Number(id) },
        data
      });
      reply.send(updated);
    } catch (error) {
      fastify.log.error(error, "Failed to update currency rate");
      reply.status(500).send({ error: "Failed to update currency rate" });
    }
  });

  // Delete currency rate
  fastify.delete("/currency-rates/:id", {
    schema: deleteCurrencyRateSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      await fastify.prisma.currencyRates.delete({
        where: { currencyId: Number(id) }
      });
      reply.status(204).send();
    } catch (error) {
      fastify.log.error(error, "Failed to delete currency rate");
      reply.status(500).send({ error: "Failed to delete currency rate" });
    }
  });
}
