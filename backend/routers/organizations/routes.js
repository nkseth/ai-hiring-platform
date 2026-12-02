import fastifyMultipart from "@fastify/multipart";
import {
  createOrganizationSchema,
  deleteOrganizationSchema,
  getOrganizationByIdSchema,
  getOrganizationOptionsSchema,
  getOrganizationsSchema,
  updateOrganizationSchema,
  uploadLogoSchema,
} from "./schema.js";
import {
  uploadSingleFile,
  getContainerName,
} from "../../services/integration/uploadService.js";
import {
  successUpdated,
  badRequestError,
  notFoundError,
  forbiddenError,
  internalServerError,
} from "../../services/utils/responseHandler.js";
import { getOrCreateDefaultCurrencyId } from "../../services/billing/defaultCurrencyService.js";
import { PaymentGatewayCustomerService } from "../../services/billing/paymentGatewayCustomerService.js";

async function organizationRoutes(fastify, options) {
  fastify.register(fastifyMultipart, {
    limits: {
      fileSize: 10000000, // 10MB
    },
    addToBody: true,
  });

  // Create Organization
  fastify.post(
    "/organizations",
    {
      schema: createOrganizationSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { name, email, domain, category, industry, timezone } = request.body;
      try {
        // Document verification is bypassed: organizations are provisioned verified
        // with the default USD currency and Stripe gateway.
        const currencyId = await getOrCreateDefaultCurrencyId(fastify.prisma);

        const organization = await fastify.prisma.organizations.create({
          data: {
            name,
            email,
            domain,
            category,
            industry,
            timezone: timezone || null, // Save timezone if provided from UI
            maintainerId: request.user.id,
            verified: true,
            currencyId: currencyId,
            paymentGateway: "STRIPE",
            createdBy: request.user.id,
            members: {
              create: {
                userId: request.user.id,
                permission: true,
              },
            },
          },
        });

        const user = await fastify.prisma.user.findUnique({
          where: { id: request.user.id },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        });

        if (!user) {
          return reply.status(404).send({ error: "User not found" });
        }

        // Create Codex Organization
        const orgData = {
          organization_name: name,
          full_name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          user_id: user.id,
        };

        const url = `${process.env.CODEX_URL}/users/sub-organization-register`;
        const options = {
          method: "POST",
          headers: {
            "X-API-KEY": process.env.CODEX_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(orgData),
        };

        let codexData = null;

        try {
          const codexResponse = await fetch(url, options);

          // Check if the request was successful
          if (!codexResponse.ok) {
            const errorText = await codexResponse.text();
            console.error("Codex organization creation failed:", {
              status: codexResponse.status,
              statusText: codexResponse.statusText,
              error: errorText,
            });
          } else {
            codexData = await codexResponse.json();
            console.log("Codex organization creation success:", codexData);
          }
        } catch (codexError) {
          console.error("Error calling Codex API:", codexError);
          // Continue execution even if Codex API fails
        }

        if (codexData && codexData.organization_id) {
          await fastify.prisma.organizations.update({
            where: { id: organization.id },
            data: { codexOrgId: codexData.organization_id },
          });
        }

        // Create the payment gateway customer up front (non-blocking): the org is
        // already verified, so a gateway outage must not fail organization creation.
        try {
          const paymentGatewayService = new PaymentGatewayCustomerService();
          const customerResult = await paymentGatewayService.createCustomer("STRIPE", {
            name: organization.name,
            email: organization.email || user.email,
            domain: organization.domain,
            country: organization.country,
            countryCode: organization.countryCode,
          });

          if (customerResult.success && customerResult.customerId) {
            await fastify.prisma.organizations.update({
              where: { id: organization.id },
              data: { paymentGatewayCustomerID: customerResult.customerId },
            });
            organization.paymentGatewayCustomerID = customerResult.customerId;
          } else {
            console.error(
              "Failed to create payment gateway customer on org creation:",
              customerResult.error
            );
          }
        } catch (gatewayErr) {
          console.error("Error creating payment gateway customer on org creation:", gatewayErr);
          // Non-blocking: checkout creates the customer by email and the webhook backfills the ID
        }

        return reply.status(201).send({
          ...organization,
        });
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to create organization" });
      }
    }
  );

  // Get Organizations with pagination
  fastify.get(
    "/organizations",
    { schema: getOrganizationsSchema, preValidation: [fastify.authenticate] },
    async (request, reply) => {
      const { page = 1, pageSize = 10 } = request.query;
      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const take = parseInt(pageSize);

      try {
        const [organizations, total] = await Promise.all([
          fastify.prisma.organizations.findMany({
            skip,
            take,
            where: {
              OR: [
                { maintainerId: request.user.id },
                { createdBy: request.user.id },
                { members: { some: { userId: request.user.id } } },
              ],
            },
          }),
          fastify.prisma.organizations.count(),
        ]);
        return reply.send({
          organizations,
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          totalPages: Math.ceil(total / pageSize),
        });
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch organizations" });
      }
    }
  );

  // Get Organization by ID
  fastify.get(
    "/organizations/:id",
    {
      schema: getOrganizationByIdSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { id } = request.params;
      try {
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(id) },
        });
        if (!organization) {
          return reply.status(404).send({ error: "Organization not found" });
        }
        return reply.send(organization);
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch organization" });
      }
    }
  );
 
  // Update Organization by ID
  fastify.put(
    "/organizations/:id",
    { schema: updateOrganizationSchema, preValidation: [fastify.authenticate] },
    async (request, reply) => {
      const { id } = request.params;
      const updateData = { ...request.body };
      try {
        const organization = await fastify.prisma.organizations.update({
          where: { id: Number(id) },
          data: updateData,
        });
        return reply.send(organization);
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to update organization" });
      }
    }
  );

  // Delete Organization by ID
  fastify.delete(
    "/organizations/:id",
    { schema: deleteOrganizationSchema, preValidation: [fastify.authenticate] },
    async (request, reply) => {
      const { id } = request.params;
      try {
        await fastify.prisma.organizations.delete({
          where: { id: Number(id) },
        });
        return reply.send({ message: "Organization deleted successfully" });
      } catch (err) {
        if (err.code === "P2003") {
          // Foreign key constraint failed (e.g., active jobs exist)
          return reply.status(400).send({
            error:
              "Active Jobs Exist in the Org. Please delete those to remove the organization.",
          });
        }
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to delete organization" });
      }
    }
  );

  // Accept Organization Join Request
  fastify.get(
    "/organization/options",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
      schema: getOrganizationOptionsSchema,
    },
    async (request, reply) => {
      try {
        const { search } = request.query;
        const whereClause = search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {};

        const organizations = await fastify.prisma.organizations.findMany({
          where: whereClause,
          select: { id: true, name: true, email: true },
        });

        reply.send(organizations);
      } catch (error) {
        console.error(error);
        reply.status(500).send({ error: "Failed to fetch organizations" });
      }
    }
  );

  // Upload Organization Logo
  fastify.post(
    "/organizations/:id/logo",
    {
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { id } = request.params;
      const organizationId = Number(id);
      console.log("Uploading logo for organization ID:", organizationId);

      try {
        // Check if organization exists and user has permission
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: organizationId },
          include: {
            members: {
              where: { userId: request.user.id },
            },
          },
        });

        if (!organization) {
          return notFoundError(reply, "Organization not found");
        }

        // Check if user is maintainer or member
        const isMaintainer = organization.maintainerId === request.user.id;
        const isMember = organization.members.length > 0;

        if (!isMaintainer && !isMember) {
          return forbiddenError(
            reply,
            "You don't have permission to upload logo for this organization"
          );
        }

        // Get the file from the request
        const data = await request.file();

        if (!data) {
          return badRequestError(reply, "No file uploaded");
        }

        // Validate file type - only images allowed for logo
        const allowedExtensions = ["jpg", "jpeg", "png", "gif", "svg", "webp"];
        const allowedMimeTypes = [
          "image/jpeg",
          "image/png",
          "image/gif",
          "image/svg+xml",
          "image/webp",
        ];

        if (!allowedMimeTypes.includes(data.mimetype)) {
          return badRequestError(
            reply,
            "Invalid file type. Only image files (jpg, jpeg, png, gif, svg, webp) are allowed"
          );
        }

        // Get container name for the organization
        const containerName = getContainerName(organizationId);

        // Upload file to Azure Blob Storage with specific options for logo
        const uploadResult = await uploadSingleFile(data, containerName, {
          maxSizeInMB: 2, // Limit logo size to 2MB
          allowedExtensions,
          generateUniqueName: true,
        });

        // Update organization with logo filename (not URL)
        // Use getFileAccessUrl to access the file later
        const updatedOrganization = await fastify.prisma.organizations.update({
          where: { id: organizationId },
          data: {
            logo: uploadResult.filename,
          },
          select: {
            id: true,
            logo: true,
            updatedAt: true,
          },
        });

        return successUpdated(
          reply,
          updatedOrganization,
          "Organization logo uploaded successfully"
        );
      } catch (err) {
        console.error("Error uploading organization logo:", err);
        return internalServerError(
          reply,
          "Failed to upload organization logo",
          process.env.NODE_ENV === "development" ? err.message : undefined
        );
      }
    }
  );
}

export default organizationRoutes;
