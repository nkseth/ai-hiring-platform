import { checkOrgMembership } from "../../plugins/checkOrganizationMembership.js";
import { 
  formatUserResponse, 
  getUserWithOrgDetails,
  addOrgContext
} from "../../services/utils/userResponseFormatter.js";
import {
  getMyOrganizationsSchema,
  getMyOrganizationsListSchema,
  createOrganizationSchema,
} from "./schema.js";
import { sendOrgVerificationSuccessEmail } from "../../services/communication/emails/triggers/orgVerificationSuccess.js";
import { RbacService } from "../../services/rbac/index.js";
import { getOrCreateDefaultCurrencyId } from "../../services/billing/defaultCurrencyService.js";
import { PaymentGatewayCustomerService } from "../../services/billing/paymentGatewayCustomerService.js";

async function userRoutes(fastify, options) {

  fastify.get(
    "/me",
    {
      preValidation: [fastify.authenticate],
      errorHandler: (error, request, reply) => {
        // Custom error handler to prevent double responses
        if (reply.sent || reply.raw.headersSent) {
          console.error('[USER-ME-ERROR-HANDLER] Response already sent, ignoring error:', error.message);
          return;
        }
        console.error('[USER-ME-ERROR-HANDLER]', error);
        return reply.status(500).send({ 
          error: true,
          message: "Internal Server Error" 
        });
      }
    },
    async (request, reply) => {
      try {
        // Ensure we don't process currentOrgId for this endpoint
        // This endpoint should work regardless of organization context
        const user = await getUserWithOrgDetails(fastify.prisma, request.user.id);

        if (!user) {
          return reply.status(404).send({ 
            error: true,
            message: "User not found" 
          });
        }

        const orgContext = addOrgContext(user);
        const response = formatUserResponse(user, {
          additionalData: orgContext
        });

        // Prevent caching since this endpoint is used for regular updates
        reply.header('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        reply.header('Pragma', 'no-cache');
        reply.header('Expires', '0');
        reply.header('Surrogate-Control', 'no-store');

        return reply.send(response.user);
      } catch (err) {
        console.error('[USER-ME-ERROR]', err);
        return reply.status(500).send({ 
          error: true,
          message: "Internal Server Error" 
        });
      }
    }
  );

  fastify.post(
    "/change-organization",
    {
      preValidation: [fastify.authenticate],
      // schema: changeOrganizationSchema,
    },
    async (request, reply) => {
      const userId = request.user.id;
      const { organizationId } = request.body;

      try {
        const userWithOrgs = await fastify.prisma.user.findUnique({
          where: { id: userId },
          include: {
            organizationsAsCreator: { select: { id: true } },
            organizationsAsMaintainer: { select: { id: true } },
            organizationMembers: {
              where: { permission: true },
              select: {
                orgId: true,
                permission: true,
                organization: {
                  select: {
                    id: true,
                    verified: true,
                  },
                },
              },
            },
          },
        });

        if (!userWithOrgs) {
          return reply.status(404).send({ 
            error: true,
            message: "User not found." 
          });
        }

        const org = userWithOrgs.organizationMembers.find(
          (mem) => mem.organization.id === organizationId
        )?.organization;

        if (!org) {
          return reply
            .status(403)
            .send({ 
              error: true,
              message: "You do not have access to this organization." 
            });
        }

        // Update user's currentOrganizationId
        const updatedUser = await fastify.prisma.user.update({
          where: { id: userId },
          data: { currentOrganizationId: organizationId },
        });

        const currentOrgRoles = checkOrgMembership(
          userWithOrgs,
          organizationId
        );
        const currOrgVerified = org.verified;

        // Get updated user with organization details
        const userWithOrgDetails = await getUserWithOrgDetails(fastify.prisma, request.user.id);
        
        // Update the current organization ID in the user object
        userWithOrgDetails.currentOrganizationId = organizationId;
        
        // Get organization context
        const orgContext = addOrgContext(userWithOrgDetails);

        // Format user response with organization context
        const userResponse = formatUserResponse(userWithOrgDetails, {
          message: "Organization changed successfully",
          additionalData: orgContext
        });

        reply.send(userResponse);
      } catch (err) {
        console.error(err);
        reply.status(500).send({ 
          error: true,
          message: "Internal Server Error" 
        });
      }
    }
  );

  fastify.post(
    "/create-organization",
    {
      schema: createOrganizationSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { name, domain, category, industry, country, countryCode, timezone } =
        request.body;
      
      try {
        // Document verification is bypassed: organizations are provisioned verified
        // with the default USD currency and Stripe gateway.
        const currencyId = await getOrCreateDefaultCurrencyId(fastify.prisma);

        // Use Prisma transaction to ensure rollback if Codex API fails
        const result = await fastify.prisma.$transaction(async (prisma) => {
          // Create organization
          const organization = await prisma.organizations.create({
            data: {
              name: name,
              domain: domain,
              category,
              industry: industry?.trim() || "",
              country: country || "United States",
              countryCode: countryCode || "US",
              timezone: timezone || null,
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

          // Update user's current organization
          await prisma.user.update({
            where: { id: request.user.id },
            data: { currentOrganizationId: organization.id },
          });

          // Get user details for Codex API
 
            const orgData = {
            organization_name: name,
            full_name: `${name} - hireflow.example.com`,
            email: `${name.replace(/\s+/g, '').toLowerCase()}@hireflow.example.com`,
            user_id: request.user.id,
            };

          // Call Codex API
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

            if (!codexResponse.ok) {
              const errorText = await codexResponse.text();
              console.error("Codex organization creation failed:", {
                status: codexResponse.status,
                statusText: codexResponse.statusText,
                error: errorText,
              });
              
              // Throw error to trigger transaction rollback
              throw new Error(`Codex API failed with status ${codexResponse.status}: ${errorText}`);
            }
            
            codexData = await codexResponse.json();
            console.log("Codex organization creation success:", codexData);
            
          } catch (codexError) {
            console.error("Error calling Codex API:", codexError);
            // Throw error to trigger transaction rollback
            throw new Error(`Failed to register organization with external service: ${codexError.message}`);
          }

          // Update organization with Codex ID if successful
          if (codexData && codexData.organization_id) {
            await prisma.organizations.update({
              where: { id: organization.id },
              data: { codexOrgId: codexData.organization_id },
            });
          }

          return { organization, codexData };
        });

        // Transaction successful - assign Creator RBAC role to the org creator
        try {
          const rbacService = new RbacService(fastify.prisma);
          await rbacService.assignCreatorRole(request.user.id, result.organization.id);
        } catch (rbacErr) {
          console.error('[RBAC] Failed to assign Creator role on org creation:', rbacErr);
          // Non-blocking: org is created, legacy fallback will cover permissions
        }

        // Get updated user data
        const updatedUser = await getUserWithOrgDetails(fastify.prisma, request.user.id);
        updatedUser.currentOrganizationId = result.organization.id;

        const currentUser = await fastify.prisma.user.findUnique({
          where: { id: request.user.id },
          select: { firstName: true, lastName: true, email: true },
        });

        // Create the payment gateway customer up front (non-blocking): the org is
        // already verified, so a gateway outage must not fail organization creation.
        try {
          const paymentGatewayService = new PaymentGatewayCustomerService();
          const customerResult = await paymentGatewayService.createCustomer("STRIPE", {
            name: result.organization.name,
            email: result.organization.email || currentUser.email,
            domain: result.organization.domain,
            country: result.organization.country,
            countryCode: result.organization.countryCode,
          });

          if (customerResult.success && customerResult.customerId) {
            await fastify.prisma.organizations.update({
              where: { id: result.organization.id },
              data: { paymentGatewayCustomerID: customerResult.customerId },
            });
            result.organization.paymentGatewayCustomerID = customerResult.customerId;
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

        const orgContext = addOrgContext(updatedUser);
        const userResponse = formatUserResponse(updatedUser, {
          additionalData: orgContext
        });

        console.log("Organization created successfully:", userResponse);
        
        // Org is verified on creation - send the verification success email (non-blocking)
        sendOrgVerificationSuccessEmail(updatedUser.email, {
          organizationName: result.organization.name,
          adminName: `${currentUser.firstName} ${currentUser.lastName}`,
        }).catch(error => {
          console.error("Failed to send organization verification success email:", error);
        });
        
        return reply.status(201).send({
          organization: result.organization,
          ...userResponse,
        });

      } catch (err) {
        console.error("Error creating organization:", err);
        
        // Check if this is a Codex API error (transaction was rolled back)
        if (err.message && err.message.includes('Codex API failed') || 
            err.message && err.message.includes('Failed to register organization with external service')) {
          return reply.status(503).send({
            error: true,
            message: "There was a problem creating the organization due to external service issues. Please try again later.",
            details: "Organization registration with external services failed"
          });
        }
        
        // Handle Prisma unique constraint violations
        if (err.code === 'P2002') {
          const target = err.meta?.target;
          let errorMessage = "Organization already exists";
          
          if (target) {
            if (target.includes('name') || target === 'Organizations_name_key') {
              errorMessage = "An organization with this name already exists";
            } else if (target.includes('domain') || target === 'Organizations_domain_key') {
              errorMessage = "An organization with this domain already exists";
            } else if (target.includes('email') || target === 'Organizations_email_key') {
              errorMessage = "An organization with this email already exists";
            } else if (target.includes('orgId') || target === 'Organizations_orgId_key') {
              errorMessage = "Organization ID conflict occurred. Please try again.";
            }
          }
          
          return reply.status(409).send({
            error: true,
            message: errorMessage
          });
        }
        
        // Handle other Prisma errors
        if (err.code && err.code.startsWith('P')) {
          return reply.status(400).send({
            error: true,
            message: "Database validation error"
          });
        }
        
        // Handle validation errors
        if (err.name === 'ValidationError' || err.name === 'ValidatorError') {
          return reply.status(400).send({
            error: true,
            message: "Validation failed"
          });
        }
        
        // Generic server error
        return reply.status(500).send({
          error: true,
          message: "Failed to create organization"
        });
      }
    }
  );

  fastify.get(
    "/my-organizations",
    { schema: getMyOrganizationsSchema, preValidation: [fastify.authenticate] },
    async (request, reply) => {
      try {
        const organizations = await fastify.prisma.organizations.findMany({
          where: {
            OR: [
              { createdBy: request.user.id },
              { maintainerId: request.user.id },
              {
                members: {
                  some: { userId: request.user.id, permission: true },
                },
              },
            ],
          },
        });
        reply.send(organizations);
      } catch (err) {
        console.error(err);
        reply.status(500).send({ 
          error: true,
          message: "Failed to fetch organizations" 
        });
      }
    }
  );

  fastify.patch(
    "/complete-first-demo",
    {
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      try {
        const userId = request.user.id;
        const { firstDemoDone } = request.body;

        // Validate input
        if (firstDemoDone !== undefined && typeof firstDemoDone !== 'boolean') {
          return reply.status(400).send({
            error: true,
            message: "firstDemoDone must be a boolean value",
          });
        }

        // Default to true if not provided (for backward compatibility)
        const demoStatus = firstDemoDone !== undefined ? firstDemoDone : true;

        // Update user's firstDemoDone status
        const updatedUser = await fastify.prisma.user.update({
          where: { id: userId },
          data: { firstDemoDone: demoStatus },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            firstDemoDone: true,
          },
        });

        return reply.send({
          success: true,
          message: demoStatus 
            ? "First demo marked as completed" 
            : "First demo status updated",
          user: updatedUser,
        });
      } catch (err) {
        console.error("Error updating first demo status:", err);
        
        if (err.code === "P2025") {
          return reply.status(404).send({
            error: true,
            message: "User not found",
          });
        }

        return reply.status(500).send({
          error: true,
          message: "Failed to update first demo status",
        });
      }
    }
  );

  fastify.get(
    "/my-organizations-list",
    {
    //  schema: getMyOrganizationsListSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      try {
        // Input validation and sanitization
        const page = Math.max(1, parseInt(request.query.page) || 1);
        const limit = Math.min(
          100,
          Math.max(1, parseInt(request.query.limit) || 10)
        ); // Cap at 100
        const search = (request.query.search || "").trim();

        const skip = (page - 1) * limit;

        // Build the where clause more efficiently
        const baseSearchCondition = search
          ? { name: { contains: search, mode: "insensitive" } }
          : {};

        const where = {
          OR: [
            {
              createdBy: request.user.id,
              ...baseSearchCondition,
            },
            {
              maintainerId: request.user.id,
              ...baseSearchCondition,
            },
            {
              members: {
                some: {
                  userId: request.user.id,
                  permission: true,
                },
              },
              ...baseSearchCondition,
            },
          ],
        };

        // Run both queries in parallel for better performance
        const [totalCount, organizations] = await Promise.all([
          fastify.prisma.organizations.count({ where }),
          fastify.prisma.organizations.findMany({
            where,
            include: {
              members: {
                where: {
                  userId: request.user.id,
                  permission: true,
                },
              },
            },
            skip,
            take: limit,
            orderBy: {
              name: "asc",
            },
          }),
        ]);

        // Process organizations
        const organizationsWithRoles = organizations.map((org) => {
          const userRole = {
            member: org.members.length > 0,
            maintainer: org.maintainerId === request.user.id,
            creator: org.createdBy === request.user.id,
          };

          const { members, ...orgWithoutMembers } = org;

          return {
            ...orgWithoutMembers,
            userRole,
          };
        });

        // Return response
        return {
          data: organizationsWithRoles,
          pagination: {
            total: totalCount,
            page,
            limit,
            pages: Math.ceil(totalCount / limit),
          },
        };
      } catch (err) {
        // Log the full error for debugging
        fastify.log.error(err, "Error in /my-organizations-list endpoint");

        // Check if reply has already been sent
        if (reply.sent) {
          fastify.log.error(
            "Attempted to send response after headers were sent"
          );
          return;
        }

        // Return error response
        return reply.status(500).send({
          error: true,
          message: "Failed to fetch organizations"
        });
      }
    }
  );

}

export default userRoutes;
