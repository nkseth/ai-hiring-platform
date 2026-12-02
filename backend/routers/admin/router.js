import {
  createJobIndustrySchema,
  updateJobIndustrySchema,
  deleteJobIndustrySchema,

  // Max Education
  createMaxEducationSchema,
  updateMaxEducationSchema,
  deleteMaxEducationSchema,

  // Job Type
  createJobTypeSchema,
  updateJobTypeSchema,
  deleteJobTypeSchema,

  // Organization Type
  createOrganizationTypeSchema,
  updateOrganizationTypeSchema,
  deleteOrganizationTypeSchema,
  createJobCategorySchema,
  updateJobCategorySchema,
  deleteJobCategorySchema,

  // Country Documents Schemas
  createCountryDocumentSchema,
  updateCountryDocumentSchema,
  deleteCountryDocumentSchema,
} from "./schema.js";
import currencyRatesRoutes from "./currencyRates.js";
import { getOrCreateDefaultCurrencyId } from "../../services/billing/defaultCurrencyService.js";
import jobTitleAdminRoutes from "./jobTitle.js";
import adminServicesRoutes from "./services.js";

import reschedulingRoutes from "./reschedulingRoutes.js";
import settingsRoutes from "./settings.js";
import timezoneRoutes from "./timezoneRouter.js";
import candidateProgressRepairRoutes from "./candidate-progress-repair.js";
import agentPhoneRoutes from "./agent-phone.js";
import countryLanguagesRoutes from "./country-languages.js";
import elevenlabsAgentRoutes from "./elevenlabsAgents.js";

// Five lookup tables (job categories/industries/types, max education, organization
// types) each had a hand-copied get/post/put/delete block. Consolidated into one
// factory below; per-entity quirks (job-categories' PUT skips checkAdmin and
// returns no body) are preserved via config rather than silently normalized.
function registerLookupTableCrud(fastify, {
  path,
  model,
  entityLabel,
  entityLabelPlural,
  schemas,
  putPreValidation,
  putReturnsUpdated = true,
}) {
  fastify.get(
    `/${path}`,
    { preValidation: [fastify.authenticate] },
    async (request, reply) => {
      try {
        const { name, isActive, page = 1, pageSize = 10 } = request.query;

        const filter = {};
        if (name) {
          filter.name = { contains: name, mode: "insensitive" };
        }
        if (isActive !== undefined) {
          filter.isActive = isActive === "true";
        }

        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        const [items, total] = await Promise.all([
          fastify.prisma[model].findMany({
            where: filter,
            orderBy: { createdAt: "desc" },
            skip,
            take,
          }),
          fastify.prisma[model].count({ where: filter }),
        ]);

        reply.send({
          data: items,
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
        reply.status(500).send({ error: `Failed to fetch ${entityLabelPlural}` });
      }
    }
  );

  fastify.post(
    `/${path}`,
    { schema: schemas.create, preValidation: [fastify.authenticate, fastify.checkAdmin] },
    async (request, reply) => {
      try {
        const { name } = request.body;
        if (!name) {
          return reply.status(400).send({ error: "Name is required" });
        }

        const created = await fastify.prisma[model].create({ data: { name } });
        reply.status(201).send(created);
      } catch (error) {
        if (reply.sent) return;
        console.error(error);
        if (error.code === "P2002") {
          return reply.status(400).send({ error: `${entityLabel} already exists` });
        }
        reply.status(500).send({ error: `Failed to create ${entityLabel.toLowerCase()}` });
      }
    }
  );

  fastify.put(
    `/${path}/:id`,
    { schema: schemas.update, preValidation: putPreValidation },
    async (request, reply) => {
      try {
        const { id } = request.params;

        await fastify.prisma[model].update({
          where: { id: Number(id) },
          data: request.body,
        });

        if (putReturnsUpdated) {
          const updated = await fastify.prisma[model].findUnique({ where: { id: Number(id) } });
          reply.send(updated);
        } else {
          reply.status(204).send();
        }
      } catch (error) {
        if (reply.sent) return;
        console.error(error);
        reply.status(500).send({ error: `Failed to update ${entityLabel.toLowerCase()}` });
      }
    }
  );

  fastify.delete(
    `/${path}/:id`,
    { schema: schemas.delete, preValidation: [fastify.authenticate, fastify.checkAdmin] },
    async (request, reply) => {
      try {
        const { id } = request.params;
        await fastify.prisma[model].delete({ where: { id: Number(id) } });
        reply.status(204).send();
      } catch (error) {
        if (reply.sent) return;
        console.error(error);
        reply.status(500).send({ error: `Failed to delete ${entityLabel.toLowerCase()}` });
      }
    }
  );
}

async function adminRoutes(fastify, options) {
  registerLookupTableCrud(fastify, {
    path: "job-categories",
    model: "jobCategory",
    entityLabel: "Job category",
    entityLabelPlural: "job categories",
    schemas: {
      create: createJobCategorySchema,
      update: updateJobCategorySchema,
      delete: deleteJobCategorySchema,
    },
    // Pre-existing quirk: job-categories PUT never required checkAdmin, and
    // returned 204 instead of the updated record. Kept as-is, not "fixed" here.
    putPreValidation: [fastify.authenticate],
    putReturnsUpdated: false,
  });

  registerLookupTableCrud(fastify, {
    path: "job-industries",
    model: "jobIndustry",
    entityLabel: "Job industry",
    entityLabelPlural: "job industries",
    schemas: {
      create: createJobIndustrySchema,
      update: updateJobIndustrySchema,
      delete: deleteJobIndustrySchema,
    },
    putPreValidation: [fastify.authenticate, fastify.checkAdmin],
  });

  registerLookupTableCrud(fastify, {
    path: "max-educations",
    model: "max_education",
    entityLabel: "Max education option",
    entityLabelPlural: "max education options",
    schemas: {
      create: createMaxEducationSchema,
      update: updateMaxEducationSchema,
      delete: deleteMaxEducationSchema,
    },
    putPreValidation: [fastify.authenticate, fastify.checkAdmin],
  });

  registerLookupTableCrud(fastify, {
    path: "job-types",
    model: "jobType",
    entityLabel: "Job type",
    entityLabelPlural: "job types",
    schemas: {
      create: createJobTypeSchema,
      update: updateJobTypeSchema,
      delete: deleteJobTypeSchema,
    },
    putPreValidation: [fastify.authenticate, fastify.checkAdmin],
  });

  registerLookupTableCrud(fastify, {
    path: "organization-types",
    model: "organizationType",
    entityLabel: "Organization type",
    entityLabelPlural: "organization types",
    schemas: {
      create: createOrganizationTypeSchema,
      update: updateOrganizationTypeSchema,
      delete: deleteOrganizationTypeSchema,
    },
    putPreValidation: [fastify.authenticate, fastify.checkAdmin],
  });

  await currencyRatesRoutes(fastify);

  // Get all countries with their required documents
  fastify.get(
    "/countries/documents",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { country, isActive, page = 1, pageSize = 50 } = request.query;

        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        const whereClause = {};
        if (country) whereClause.country = country;
        if (isActive !== undefined) whereClause.isActive = isActive === "true";

        const [documents, total] = await Promise.all([
          fastify.prisma.countryRequiredDocument.findMany({
            where: whereClause,
            orderBy: [
              { createdAt: "desc" },
              { country: "asc" },
              { displayOrder: "asc" },
              { name: "asc" },
            ],
            skip,
            take,
            include: {
              creator: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          }),
          fastify.prisma.countryRequiredDocument.count({ where: whereClause }),
        ]);

        // Group documents by country
        const countriesMap = new Map();
        documents.forEach((doc) => {
          if (!countriesMap.has(doc.country)) {
            countriesMap.set(doc.country, {
              country: doc.country,
              documents: [],
            });
          }
          countriesMap.get(doc.country).documents.push(doc);
        });

        const countries = Array.from(countriesMap.values());

        return reply.send({
          data: countries,
          totalDocuments: total,
          pagination: {
            page: parseInt(page),
            pageSize: parseInt(pageSize),
            totalPages: Math.ceil(total / parseInt(pageSize)),
          },
        });
      } catch (error) {
        fastify.log.error(error, "Failed to fetch country documents");
        return reply
          .status(500)
          .send({ error: "Failed to fetch country documents" });
      }
    }
  );

  // Get required documents for a specific country
  fastify.get(
    "/countries/:countryCode/documents",
    {
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      try {
        const { countryCode } = request.params;
        const { isActive, isRequired } = request.query;

        // Convert countryCode to uppercase for consistency
        const normalizedCountryCode = countryCode.toUpperCase();

        // Build where clause
        const whereClause = {
          countryCode: normalizedCountryCode,
        };

        // Handle isActive filter (default to true if not provided)
        if (isActive !== undefined) {
          whereClause.isActive = isActive === "true";
        } else {
          whereClause.isActive = true; // Default to active records
        }

        // Handle isRequired filter (optional)
        if (isRequired !== undefined) {
          whereClause.isRequired = isRequired === "true";
        }

        // Debug logging - check what's actually in the database first
        const allDocuments =
          await fastify.prisma.countryRequiredDocument.findMany({
            select: {
              id: true,
              countryCode: true,
              country: true,
              name: true,
              isActive: true,
              isRequired: true,
            },
          });

        fastify.log.info(
          {
            allDocumentsInDB: allDocuments,
            requestedCountryCode: countryCode,
            normalizedCountryCode,
            whereClause,
          },
          "Database contents and query details"
        );

        const documents = await fastify.prisma.countryRequiredDocument.findMany(
          {
            where: whereClause,
            orderBy: [{ createdAt: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
            include: {
              creator: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          }
        );

        fastify.log.info(
          {
            requestedCountryCode: countryCode,
            normalizedCountryCode,
            foundDocuments: documents.length,
            whereClause,
          },
          "Country documents query executed"
        );

        return reply.send({
          countryCode: normalizedCountryCode,
          documents,
        });
      } catch (error) {
        fastify.log.error(error, "Failed to fetch country documents");
        return reply
          .status(500)
          .send({ error: "Failed to fetch country documents" });
      }
    }
  );

  // Create new required document for a country
  fastify.post(
    "/countries/:countryCode/documents",
    {
      schema: createCountryDocumentSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { countryCode } = request.params;
        const {
          country,
          name,
          description,
          allowedFormats,
          isRequired = true,
          displayOrder = 0,
        } = request.body;

        // Convert countryCode to uppercase
        const normalizedCountryCode = countryCode.toUpperCase();

        // Validate allowed formats
        const validFormats = ["jpg", "jpeg", "png", "pdf", "doc", "docx"];
        const invalidFormats = allowedFormats.filter(
          (format) => !validFormats.includes(format.toLowerCase())
        );

        if (invalidFormats.length > 0) {
          return reply.status(400).send({
            error: `Invalid file formats: ${invalidFormats.join(
              ", "
            )}. Allowed: ${validFormats.join(", ")}`,
          });
        }

        const document = await fastify.prisma.countryRequiredDocument.create({
          data: {
            country: country.trim(),
            countryCode: normalizedCountryCode,
            name: name.trim(),
            description: description?.trim(),
            allowedFormats: allowedFormats.map((f) => f.toLowerCase()),
            isRequired,
            displayOrder,
            createdBy: request.user.id,
          },
          include: {
            creator: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        });

        fastify.log.info(
          {
            documentId: document.id,
            country: country.trim(),
            countryCode: normalizedCountryCode,
            name,
            createdBy: request.user.id,
          },
          "Country required document created"
        );

        return reply.status(201).send(document);
      } catch (error) {
        fastify.log.error(error, "Failed to create country document");

        if (reply.sent) return;

        if (error.code === "P2002") {
          return reply.status(400).send({
            error: "Document with this name already exists for this country",
          });
        }

        return reply
          .status(500)
          .send({ error: "Failed to create country document" });
      }
    }
  );

  // Update required document for a country
  fastify.put(
    "/countries/documents/:id",
    {
      schema: updateCountryDocumentSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        const document = await fastify.prisma.countryRequiredDocument.update({
          where: { id: Number(id) },
          data: request.body,
          include: {
            creator: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        });

        fastify.log.info(
          {
            documentId: document.id,
            updatedBy: request.user.id,
          },
          "Country required document updated"
        );

        return reply.send(document);
      } catch (error) {
        if (reply.sent) return;
        fastify.log.error(error, "Failed to update country document");
        return reply
          .status(500)
          .send({ error: "Failed to update country document" });
      }
    }
  );

  // Delete required document for a country
  fastify.delete(
    "/countries/documents/:id",
    {
      schema: deleteCountryDocumentSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        await fastify.prisma.countryRequiredDocument.delete({
          where: { id: Number(id) },
        });

        fastify.log.info(
          {
            documentId: id,
            deletedBy: request.user.id,
          },
          "Country required document deleted"
        );

        return reply.status(204).send();
      } catch (error) {
        if (reply.sent) return;
        fastify.log.error(error, "Failed to delete country document");
        return reply
          .status(500)
          .send({ error: "Failed to delete country document" });
      }
    }
  );

  // Bulk update display order
  fastify.put(
    "/countries/:country/documents/reorder",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        params: {
          type: "object",
          required: ["country"],
          properties: {
            country: { type: "string" },
          },
        },
        body: {
          type: "object",
          required: ["documents"],
          properties: {
            documents: {
              type: "array",
              items: {
                type: "object",
                required: ["id", "displayOrder"],
                properties: {
                  id: { type: "integer" },
                  displayOrder: { type: "integer", minimum: 0 },
                },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const { country } = request.params;
        const { documents } = request.body;

        // Update display orders in a transaction
        await fastify.prisma.$transaction(async (prisma) => {
          for (const doc of documents) {
            await prisma.countryRequiredDocument.update({
              where: {
                id: doc.id,
                country: country,
              },
              data: { displayOrder: doc.displayOrder },
            });
          }
        });

        fastify.log.info(
          {
            country,
            documentsReordered: documents.length,
            updatedBy: request.user.id,
          },
          "Country documents reordered"
        );

        return reply.send({ message: "Documents reordered successfully" });
      } catch (error) {
        fastify.log.error(error, "Failed to reorder documents");
        return reply.status(500).send({ error: "Failed to reorder documents" });
      }
    }
  );
  // Job Titles
  await jobTitleAdminRoutes(fastify);

  // Services Management
  await adminServicesRoutes(fastify);


  // Call Rescheduling Management
  await reschedulingRoutes(fastify);

  // Timezone Management
  await timezoneRoutes(fastify);

  await settingsRoutes(fastify);

  // Candidate Progress Repair Utilities
  await candidateProgressRepairRoutes(fastify);

  await countryLanguagesRoutes(fastify);

  await agentPhoneRoutes(fastify);
  await elevenlabsAgentRoutes(fastify);


// ===== DIRECT ORGANIZATION VERIFICATION =====
  // Admin endpoint to directly verify an organization without document requirements
  fastify.post(
    "/organizations/:organizationId/verify-direct",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: {
        params: {
          type: "object",
          properties: {
            organizationId: { type: "integer" }
          },
          required: ["organizationId"]
        },
        body: {
          type: "object",
          properties: {
            notes: { type: ["string", "null"] }
          },
          additionalProperties: false
        }
      }
    },
    async (request, reply) => {
      try {
        const { organizationId } = request.params;
        const { notes } = request.body;

        const organizationIdNumber = Number(organizationId);
        if (!Number.isInteger(organizationIdNumber)) {
          return reply.status(400).send({ error: "Invalid organizationId" });
        }

        // Default values
        const paymentGateway = "STRIPE";

        // Check if organization exists
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: organizationIdNumber },
          select: {
            id: true,
            name: true,
            verified: true,
            email: true,
            country: true,
            countryCode: true,
            domain: true,
            creator: {
              select: {
                email: true,
                firstName: true,
                lastName: true
              }
            }
          }
        });

        if (!organization) {
          return reply.status(404).send({
            error: "Organization not found"
          });
        }

        // Check if already verified
        if (organization.verified) {
          return reply.status(400).send({
            error: "Organization is already verified"
          });
        }

        // Get USD currency (default) - created on demand so it is never null
        const currencyId = await getOrCreateDefaultCurrencyId(fastify.prisma);

        // Import payment gateway service for customer creation
        const { PaymentGatewayCustomerService } = await import('../../services/billing/paymentGatewayCustomerService.js');
        const paymentGatewayService = new PaymentGatewayCustomerService();

        let customerCreated = false;
        let paymentGatewayCustomerID = null;

        // Create Stripe customer
        const customerResult = await paymentGatewayService.createCustomer(
          paymentGateway,
          {
            name: organization.name,
            email: organization.email,
            domain: organization.domain,
            country: organization.country,
            countryCode: organization.countryCode,
          }
        );

        if (customerResult.success) {
          customerCreated = true;
          paymentGatewayCustomerID = customerResult.customerId;
          
          fastify.log.info(
            {
              organizationId: Number(organizationId),
              paymentGateway,
              customerId: paymentGatewayCustomerID,
            },
            "Payment gateway customer created for direct verification"
          );
        } else {
          fastify.log.warn(
            {
              organizationId: Number(organizationId),
              paymentGateway,
              error: customerResult.error,
            },
            "Failed to create payment gateway customer during direct verification"
          );
          
          // Fail verification if customer creation fails
          return reply.status(500).send({
            error: "Failed to verify organization",
            details: "Payment gateway customer creation failed. Organization verification aborted."
          });
        }

        // Update organization to verified status (atomic check-and-set)
        const updateResult = await fastify.prisma.organizations.updateMany({
          where: { id: organizationIdNumber, verified: false },
          data: {
            verified: true,
            currencyId: currencyId,
            paymentGateway: paymentGateway,
            paymentGatewayCustomerID: paymentGatewayCustomerID,
            updatedAt: new Date()
          }
        });

        if (updateResult.count === 0) {
          if (customerCreated && paymentGatewayCustomerID) {
            await paymentGatewayService.deleteCustomer(paymentGateway, paymentGatewayCustomerID);
          }
          return reply.status(409).send({
            error: "Organization verification already completed by another request"
          });
        }

        const updatedOrg = await fastify.prisma.organizations.findUnique({
          where: { id: organizationIdNumber },
          select: {
            id: true,
            name: true,
            verified: true,
            currencyId: true,
            paymentGateway: true
          }
        });

        // Log the verification action
        fastify.log.info(
          {
            organizationId: Number(organizationId),
            verifiedBy: request.user.id,
            verifiedByEmail: request.user.email,
            currencyId: currencyId,
            paymentGateway: paymentGateway,
            customerCreated,
            notes: notes || null
          },
          "Organization verified directly by admin"
        );

        // Send verification success email (non-blocking)
        if (organization.creator) {
          const { sendOrgVerificationSuccessEmail } = await import('../../services/communication/emails/triggers/orgVerificationSuccess.js');

          sendOrgVerificationSuccessEmail(organization.creator.email, {
            organizationName: organization.name,
            adminName: `${organization.creator.firstName} ${organization.creator.lastName}`,
          }).catch(error => {
            logger.error("Failed to send organization verification success email:", error);
          });
        }

        return reply.send({
          message: "Organization verified successfully with USD currency and Stripe gateway",
          organization: updatedOrg,
          customerCreated,
          paymentGatewayCustomerID
        });
      } catch (error) {
        fastify.log.error(error, "Failed to verify organization directly");
        return reply.status(500).send({
          error: "Failed to verify organization",
          details: "Internal server error"
        });
      }
    }
  );
}
export default adminRoutes;
