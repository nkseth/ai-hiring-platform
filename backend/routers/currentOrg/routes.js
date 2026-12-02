import { sendOrganizationJoinEmail } from "../../services/communication/email.js";
import { uploadSingleFile, getFileAccessUrl } from "../../services/integration/uploadService.js";
import { getRedisClient } from "../../services/database/redisService.js";
import { paginatedResponse, errorResponse } from "../../services/utils/responseHandler.js";
import { RbacService } from "../../services/rbac/index.js";
import {
  acceptJoinRequestSchema,
  getCurrentOrganizationSchema,
  getJoinRequestByIdSchema,
  getJoinRequestsSchema,
  joinOrganizationSchema,
  updateCurrentOrganizationSchema,
  updateJoinRequestStatusSchema,
  uploadFileAttachmentSchema,
  verifyCurrentOrganizationSchema,
  verifyOrganizationRequestSchema,
  requiredDocumentsSchema,
  uploadDocsSchema,
  verificationStatusSchema,
} from "./schema.js";
import hiringFlowRoutes from "./hiring-flow-routes.js";

import crypto from "crypto";
import fastifyMultipart from "@fastify/multipart";

// Get Redis client instance
const redis = getRedisClient('cache');

// Cache invalidation helper for verification status
async function invalidateVerificationStatusCache(organizationId) {
  try {
    const cacheKey = `verification-status:${organizationId}`;
    await redis.del(cacheKey);
    console.log(`[CACHE-INVALIDATION] Invalidated verification status cache for org ${organizationId}`);
  } catch (error) {
    console.warn(`[CACHE-INVALIDATION] Failed to invalidate cache for org ${organizationId}:`, error.message);
  }
}

async function currentOrgRoutes(fastify, options) {
  // Register hiring flow routes
  hiringFlowRoutes(fastify);
  


  fastify.register(fastifyMultipart, {
    limits: {
      fileSize: 10000000, // 10MB
    },
    addToBody: true,
  });

  fastify.put(
    "/",
    {
      schema: updateCurrentOrganizationSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('organization', 'write'),
      ],
    },
    async (request, reply) => {
      const organizationId = request.user.currentOrganizationId;
      if (!organizationId) {
        return reply
          .status(400)
          .send({ error: "No current organization selected." });
      }
      const updateData = { ...request.body };
      try {
        const updatedOrg = await fastify.prisma.organizations.update({
          where: { id: Number(organizationId) },
          data: updateData,
        });
        return reply.send(updatedOrg);
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to update organization" });
      }
    }
  );

  // Update Organization Timezone Settings
  fastify.put(
    "/timezone",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('organization', 'write'),
      ],
      schema: {
        body: {
          type: "object",
          properties: {
            timezone: { 
              type: "string",
              description: "IANA timezone identifier (e.g., 'Asia/Kolkata', 'America/New_York')"
            },
            businessHours: {
              type: "object",
              properties: {
                startHour: { type: "integer", minimum: 0, maximum: 23 },
                endHour: { type: "integer", minimum: 0, maximum: 23 },
                workingDays: {
                  type: "array",
                  items: { type: "integer", minimum: 0, maximum: 6 },
                  minItems: 1,
                  maxItems: 7
                },
                holidays: {
                  type: "array",
                  items: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" }
                },
                customSchedule: {
                  type: "object",
                  patternProperties: {
                    "^[0-6]$": {
                      type: "object",
                      properties: {
                        startHour: { type: "integer", minimum: 0, maximum: 23 },
                        endHour: { type: "integer", minimum: 0, maximum: 23 }
                      },
                      required: ["startHour", "endHour"]
                    }
                  }
                }
              }
            },
            countryCode: {
              type: "string",
              pattern: "^[A-Z]{2}$"
            }
          }
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" },
              data: {
                type: "object",
                properties: {
                  timezone: { type: ["string", "null"] },
                  businessHours: { 
                    type: ["object", "null"],
                    additionalProperties: true
                  },
                  countryCode: { type: ["string", "null"] }
                }
              }
            }
          }
        },
        description: "Update organization timezone and business hours settings",
        tags: ["current-organization"],
        summary: "Update Timezone Settings",
        security: [{ bearerAuth: [] }]
      }
    },
    async (request, reply) => {
      const organizationId = request.user.currentOrganizationId;
      
      if (!organizationId) {
        return reply
          .status(400)
          .send({ error: "No current organization selected." });
      }
      
      try {
        const { timezone, businessHours, countryCode } = request.body;
        const updateData = {};

        if (timezone !== undefined) {
          updateData.timezone = timezone;
        }
        
        if (businessHours !== undefined) {
          updateData.businessHours = businessHours;
        }
        
        if (countryCode !== undefined) {
          updateData.countryCode = countryCode;
        }

        const updatedOrg = await fastify.prisma.organizations.update({
          where: { id: Number(organizationId) },
          data: updateData,
          select: {
            id: true,
            name: true,
            timezone: true,
            businessHours: true,
            countryCode: true
          }
        });

        console.log(`[TIMEZONE UPDATE] Organization ${organizationId} timezone updated:`, {
          timezone: updatedOrg.timezone,
          businessHours: updatedOrg.businessHours,
          countryCode: updatedOrg.countryCode
        });

        return reply.send({
          success: true,
          message: "Timezone settings updated successfully",
          data: {
            timezone: updatedOrg.timezone,
            businessHours: updatedOrg.businessHours,
            countryCode: updatedOrg.countryCode
          }
        });
        
      } catch (err) {
        console.error('[TIMEZONE UPDATE] Error updating timezone settings:', err);
        return reply
          .status(500)
          .send({ error: "Failed to update timezone settings" });
      }
    }
  );

  fastify.get(
    "/",
    {
      schema: getCurrentOrganizationSchema,
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership],
    },
    async (request, reply) => {
      const id = request.user.currentOrganizationId;
      try {
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(id) },
          select: {
            id: true,
            orgId: true,
            name: true,
            email: true,
            domain: true,
            uniqueId: true,
            category: true,
            industry: true,
            country: true,
            countryCode: true,
            logo: true,
            timezone: true,
            businessHours: true,
            maintainerId: true,
            verified: true,
            currencyId: true,
            createdBy: true,
            createdAt: true,
            updatedAt: true,
            codexOrgId: true,
            maintainer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            currency: {
              select: {
                currencyId: true,
                currency: true,
                defaultRate: true,
              },
            },
          },
        });
        
        // DEBUG: Log what we got from Prisma
        console.log('[DEBUG] Organization from Prisma:', {
          id: organization?.id,
          businessHours: organization?.businessHours,
          businessHoursType: typeof organization?.businessHours,
          businessHoursJSON: JSON.stringify(organization?.businessHours)
        });
        
        if (!organization) {
          return reply.status(404).send({ error: "Organization not found" });
        }

        // Generate accessible URL for organization logo if it exists
        let logoUrl = null;
        if (organization.logo) {
          try {
            const containerName = `${organization.id}-bucket`;
            logoUrl = await getFileAccessUrl(containerName, organization.logo);
          } catch (error) {
            console.error("Error generating logo access URL:", error);
            // Don't fail the request if logo URL generation fails
          }
        }
        
        // DEBUG: Log what we're about to send
        console.log('[DEBUG] About to send response with businessHours:', {
          businessHours: organization.businessHours,
          businessHoursType: typeof organization.businessHours,
          businessHoursJSON: JSON.stringify(organization.businessHours)
        });
        
        return reply.send({
          ...organization,
          logo: logoUrl,
        });
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to fetch organization" });
      }
    }
  );

  fastify.post(
    "/verify",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('organization', 'write'),
      ],
      schema: verifyCurrentOrganizationSchema,
    },
    async (request, reply) => {
      const organizationId = request.user.currentOrganizationId;
      if (!organizationId) {
        return reply
          .status(400)
          .send({ error: "No current organization selected." });
      }
      const alldocs = request.body;
      const organization = await fastify.prisma.organizations.findUnique({
        where: { id: organizationId },
        select: {
          verified: true,
        },
      });

      if (organization.verified) {
        return reply
          .status(400)
          .send({ error: "Organization already verified." });
      }

      const attachments = await fastify.prisma.attachment.findMany({
        where: {
          organizationId: organizationId,
          attachmentType: "ORGANIZATIONVERIFICATION",
          attachmentName: {
            in: alldocs,
          },
        },
      });

      const missingDocs = alldocs.filter(
        (doc) =>
          !attachments.some((attachment) => attachment.attachmentName === doc)
      );
      if (missingDocs.length > 0) {
        return reply.status(400).send({
          error: `Verification documents ${missingDocs.join(", ")} not found.`,
        });
      }
      await fastify.prisma.organizations.update({
        where: { id: organizationId },
        data: {
          verified: true,
        },
      });

      // Invalidate verification status cache since organization verification status changed
      await invalidateVerificationStatusCache(organizationId);

      return reply.status(200).send({ message: "Verification  successfully." });
    }
  );

  fastify.post(
    "/create-join-invite",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('members', 'write'),
      ],
      schema: joinOrganizationSchema,
    },
    async (request, reply) => {
      const { email, roleId } = request.body;
      const orgId = request.user.currentOrganizationId;
     
      try {
        // Validate roleId exists and is accessible to this org
        if (roleId) {
          const rbacService = new RbacService(fastify.prisma);
          const role = await rbacService.getRoleById(Number(roleId));
          if (!role || !role.isActive) {
            return reply.status(400).send({ error: "Invalid or inactive role" });
          }
          if (!role.isGlobal && role.tenantId !== Number(orgId)) {
            return reply.status(400).send({ error: "Role does not belong to this organization" });
          }
        }

        // Support comma-separated list of emails
        const emailList = email.split(',').map(e => e.trim().toLowerCase()).filter(e => e);

        if (emailList.length === 0) {
          return reply.status(400).send({ error: "At least one email address is required" });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const invalidEmails = emailList.filter(e => !emailRegex.test(e));
        if (invalidEmails.length === emailList.length) {
          return reply.status(400).send({ error: "Invalid email addresses", invalidEmails });
        }

        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(orgId) },
          select: { name: true },
        });

        const createdInvites = [];
        const alreadyExists = [];

        for (const emailAddress of emailList) {
          if (!emailRegex.test(emailAddress)) continue;

          const existingUser = await fastify.prisma.user.findUnique({
            where: { email: emailAddress },
          });

          const token = crypto.randomBytes(32).toString("hex");
          const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

          const existingRequest = await fastify.prisma.organizationJoinRequest.findFirst({
            where: { orgId: Number(orgId), email: emailAddress },
          });

          if (existingRequest) {
            await fastify.prisma.organizationJoinRequest.update({
              where: { id: existingRequest.id },
              data: {
                status: "PENDING",
                token,
                tokenExpiry,
                createdBy: request.user.id,
                roleId: roleId || null,
              },
            });
            alreadyExists.push(emailAddress);
          } else {
            await fastify.prisma.organizationJoinRequest.create({
              data: {
                orgId: Number(orgId),
                email: emailAddress,
                userId: existingUser ? existingUser.id : null,
                createdBy: request.user.id,
                status: "PENDING",
                token,
                tokenExpiry,
                roleId: roleId || null,
              },
            });
            createdInvites.push(emailAddress);
          }

          const joinLink = `${process.env.FRONTEND_URL}/join-organization?token=${token}`;
          const dashboardUrl = `${process.env.FRONTEND_URL}/dashboard`;
          sendOrganizationJoinEmail(emailAddress, organization.name, token, joinLink, orgId, dashboardUrl);
        }

        let message = "";
        if (createdInvites.length > 0 && alreadyExists.length > 0) {
          message = `Invitations sent to ${createdInvites.length} new email(s), ${alreadyExists.length} invitation(s) re-sent`;
        } else if (createdInvites.length > 0) {
          message = `Invitations sent to ${createdInvites.length} email(s)`;
        } else if (alreadyExists.length > 0) {
          message = `${alreadyExists.length} invitation(s) re-sent`;
        } else {
          message = "No valid emails processed";
        }

        return reply.status(201).send({
          message,
          created: createdInvites,
          resent: alreadyExists,
        });
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to create join request" });
      }
    }
  );
  fastify.put(
    "/join-invite/:id/status",
    {
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('members', 'write'),
      ],
      schema: updateJoinRequestStatusSchema,
    },
    async (request, reply) => {
      const { id } = request.params;
      const { status } = request.body;
      const orgId = request.user.organizationId;

      try {
        // Get organization details to check if user has permission
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(orgId) },
          include: {
            creator: {
              select: {
                id: true,
              },
            },
            maintainer: {
              select: {
                id: true,
              },
            },
          },
        });

        if (!organization) {
          return reply.status(404).send({ error: "Organization not found" });
        }

        // Check if user is authorized to update join requests
        if (
          organization.creator.id !== request.user.id &&
          organization.maintainer.id !== request.user.id
        ) {
          return reply
            .status(403)
            .send({ error: "You are not authorized to update join requests" });
        }

        // Find the join request
        const joinRequest =
          await fastify.prisma.organizationJoinRequest.findFirst({
            where: {
              id: Number(id),
              orgId: Number(orgId),
            },
          });

        if (!joinRequest) {
          return reply.status(404).send({ error: "Join request not found" });
        }

        // Update the status
        const updatedRequest =
          await fastify.prisma.organizationJoinRequest.update({
            where: { id: Number(id) },
            data: { status },
          });

        return reply.send({
          message: `Join request status updated to ${status}`,
          request: updatedRequest,
        });
      } catch (err) {
        console.error(err);
        return reply
          .status(500)
          .send({ error: "Failed to update join request status" });
      }
    }
  );
  fastify.post(
    "/join-invite/accept",
    {
      preValidation: [fastify.authenticate, fastify.checkUser],
      schema: acceptJoinRequestSchema,
    },
    async (request, reply) => {
      const { token, answer } = request.body;

      try {
        // Find the join request by token
        const joinRequest =
          await fastify.prisma.organizationJoinRequest.findUnique({
            where: { token },
            include: { org: true },
          });

        if (!joinRequest) {
          return reply
            .status(404)
            .send({ error: "Invalid or expired join request" });
        }

        // Check if token is expired
        if (
          joinRequest.tokenExpiry &&
          new Date() > new Date(joinRequest.tokenExpiry)
        ) {
          return reply.status(400).send({ error: "Join request has expired" });
        }

        // Check if request is already processed
        if (joinRequest.status !== "PENDING") {
          return reply.status(400).send({
            error: `Join request is already ${joinRequest.status.toLowerCase()}`,
          });
        }

        // If user doesn't exist, they need to register first
        if (request.user.email !== joinRequest.email)
          return reply
            .status(400)
            .send({ error: "You are not authorized to process this request" });

        if (answer !== "YES") {
          await fastify.prisma.organizationJoinRequest.update({
            where: { id: joinRequest.id },
            data: { status: "REJECTED" },
          });
          return reply.send({
            message: `You have rejected ${joinRequest.org.name} Invite`,
          });
        } else {
          // Wrap member creation + status update + RBAC assignment in a transaction
          await fastify.prisma.$transaction(async (tx) => {
            // Add user to organization members
            await tx.organizationMember.create({
              data: {
                orgId: joinRequest.orgId,
                userId: request.user.id,
                permission: true,
              },
            });

            // Update join request status
            await tx.organizationJoinRequest.update({
              where: { id: joinRequest.id },
              data: { status: "JOINED", userId: request.user.id },
            });

            // Assign RBAC role: use the role from the invite, or default to Member
            const rbacService = new RbacService(tx);
            if (joinRequest.roleId) {
              await rbacService.assignRole(
                request.user.id,
                joinRequest.roleId,
                joinRequest.createdBy || request.user.id,
                joinRequest.orgId
              );
            } else {
              await rbacService.assignDefaultMemberRole(
                request.user.id,
                joinRequest.orgId,
                joinRequest.createdBy || request.user.id
              );
            }

            // Update user's current org
            await tx.user.update({
              where: { id: request.user.id },
              data: { currentOrganizationId: joinRequest.orgId },
            });
          });
        }

        const user = await fastify.prisma.user.findUnique({
          where: { id: request.user.id },
        });

        // Codex User Registration - Fixed
        const CodexUserData = {
          organization_id: joinRequest.org.codexOrgId,
          full_name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          user_id: request.user.id,
        };


        const url = `${process.env.CODEX_URL}/users/sub-organization-register`;
        const options = {
          method: "POST",
          headers: {
            "X-API-KEY": process.env.CODEX_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(CodexUserData),
        };

        const codexResponse = await fetch(url, options);
     
        // Check if the request was successful
        if (!codexResponse.ok) {
          const errorText = await codexResponse.text();
          console.error("Codex registration failed:", {
            status: codexResponse.status,
            statusText: codexResponse.statusText,
            error: errorText,
          });
        } else {
          const codexData = await codexResponse.json();
          console.log("Codex registration success:", codexData);
        }

        return reply.send({
          message: `You have successfully joined ${joinRequest.org.name}`,
          user,
        });
      } catch (err) {
        console.error(err);
        if (err.code === "P2002") {
          return reply
            .status(400)
            .send({ error: "You are already a member of this organization" });
        }
        return reply
          .status(500)
          .send({ error: "Failed to process join request" });
      }
    }
  );
  fastify.get(
    "/join-invites",
    {
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('members', 'read')],
   
    },
    async (request, reply) => {
      try {
        const orgId = request.user.currentOrganizationId;
        const {
          status = "ALL",
          page = 1,
          pageSize = 10,
          search = "",
          createdAtFrom,
          createdAtTo,
        } = request.query;

        // Calculate pagination
        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        // Build where clause based on status
        const whereClause = {
          orgId: Number(orgId),
        };

        if (status !== "ALL") {
          whereClause.status = status;
        }

        // Add search functionality
        if (search && search.trim() !== "") {
          whereClause.OR = [
            {
              email: {
                contains: search.trim(),
                mode: "insensitive",
              },
            },
            {
              user: {
                firstName: {
                  contains: search.trim(),
                  mode: "insensitive",
                },
              },
            },
            {
              user: {
                lastName: {
                  contains: search.trim(),
                  mode: "insensitive",
                },
              },
            },
            {
              user: {
                email: {
                  contains: search.trim(),
                  mode: "insensitive",
                },
              },
            },
            {
              creator: {
                firstName: {
                  contains: search.trim(),
                  mode: "insensitive",
                },
              },
            },
            {
              creator: {
                lastName: {
                  contains: search.trim(),
                  mode: "insensitive",
                },
              },
            },
            {
              creator: {
                email: {
                  contains: search.trim(),
                  mode: "insensitive",
                },
              },
            },
          ];
        }

        // Add date range filter for createdAt
        if (createdAtFrom || createdAtTo) {
          const createdAtFilter = {};

          if (createdAtFrom) {
            createdAtFilter.gte = new Date(createdAtFrom);
          }

          if (createdAtTo) {
            createdAtFilter.lte = new Date(createdAtTo);
          }

          whereClause.createdAt = createdAtFilter;
        }

        // Get join requests with pagination
        const [requests, total] = await Promise.all([
          fastify.prisma.organizationJoinRequest.findMany({
            where: whereClause,
            skip,
            take,
            orderBy: {
              createdAt: "desc",
            },
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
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
          fastify.prisma.organizationJoinRequest.count({
            where: whereClause,
          }),
        ]);

        return paginatedResponse(reply, {
          data: requests,
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          message: "Join requests retrieved successfully"
        });
      } catch (err) {
        console.error(err);
        return errorResponse(reply, {
          statusCode: 500,
          error: "Failed to fetch join requests",
          details: err.message
        });
      }
    }
  );

  // Get Organization Join Request by ID
  fastify.get(
    "/join-invite/:token",
    {
      schema: getJoinRequestByIdSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { token } = request.params;

      try {
        // Find the join request by token
        const joinRequest =
          await fastify.prisma.organizationJoinRequest.findUnique({
            where: {
              token: token,
              tokenExpiry: {
                gte: new Date(),
              },
            },
            include: {
              user: {
                select: {
                  email: true,
                },
              },
              org: {
                select: {
                  name: true,
                },
              },
            },
          });

        if (!joinRequest) {
          return reply.status(404).send({ error: "Join request not found" });
        }

        if (joinRequest.email !== request.user.email) {
          return reply.status(404).send({ error: "Invalid Join Request" });
        }

        return reply.send({
          request: joinRequest,
        });
      } catch (err) {
        return reply
          .status(500)
          .send({ error: "Failed to fetch join request" });
      }
    }
  );

  fastify.post(
    "/upload-file/:documentId",
    {
      preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('organization', 'write')],
    },
    async (request, reply) => {
      try {
        console.log("[UPLOAD] Starting file upload process");
        // Fix: Extract documentId properly from params
        const { documentId } = request.params;
        const documentIdInt = parseInt(documentId, 10);

        const organizationId = request.user.currentOrganizationId;

        // Validate documentId is a valid number
        if (isNaN(documentIdInt)) {
          return reply.status(400).send({
            error: "Invalid document ID provided",
          });
        }

        const containerName = organizationId + "-bucket";

        // Handle multipart form data
        const data = await request.file();
        if (!data) {
          return reply.status(400).send({
            error: "No file provided",
          });
        }
        console.log(data);

        const file = data;
        const filename = data.filename;
        
        // Better file size calculation with fallbacks
        let filesize = 0;
        if (data.file && data.file.bytesRead) {
          filesize = data.file.bytesRead;
        } else if (data.fields && data.fields.size && data.fields.size.value) {
          filesize = Number(data.fields.size.value);
        } else {
          // Try to get size from buffer if available
          try {
            const chunks = [];
            for await (const chunk of data.file) {
              chunks.push(chunk);
            }
            const buffer = Buffer.concat(chunks);
            filesize = buffer.length;
            // Reset the file stream by creating a new readable stream from buffer
            const { Readable } = await import('stream');
            data.file = Readable.from(buffer);
          } catch (streamError) {
            console.warn('[UPLOAD] Could not determine file size:', streamError.message);
            filesize = 0;
          }
        }

        console.log("[UPLOAD] File details:", {
          filename,
          documentId: documentIdInt,
          mimetype: data.mimetype,
          filesize,
          organizationId,
        });

        // Get organization's country and validate file format
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: organizationId },
          select: { country: true, verified: true },
        });

        if (!organization) {
          return reply.status(404).send({ error: "Organization not found" });
        }

        if (organization.verified) {
          return reply.status(400).send({
            error:
              "Organization is already verified. Cannot upload verification documents.",
          });
        }

        // Validate filename exists
        if (!filename || typeof filename !== 'string') {
          return reply.status(400).send({
            error: "Invalid or missing filename",
          });
        }

        // Get file extension with better error handling
        const fileExtension = filename.includes('.') 
          ? filename.split('.').pop()?.toLowerCase() 
          : null;
          
        if (!fileExtension) {
          return reply.status(400).send({
            error: "File must have a valid extension",
          });
        }

        // Fix: Find document by ID first, then validate country
        let countryToUse = organization.country;
        let requiredDoc = await fastify.prisma.countryRequiredDocument.findFirst({
          where: {
            id: documentIdInt,
            country: countryToUse,
            isActive: true,
          },
        });

        // If no document found for organization's country, try default country as fallback
        if (!requiredDoc && countryToUse !== process.env.DEFAULT_COUNTRY) {
          console.log(`[UPLOAD-FILE] Document ID ${documentIdInt} not found for country: ${countryToUse}, trying ${process.env.DEFAULT_COUNTRY} as default`);
          countryToUse = process.env.DEFAULT_COUNTRY || "United States";
          requiredDoc = await fastify.prisma.countryRequiredDocument.findFirst({
            where: {
              id: documentIdInt,
              country: countryToUse,
              isActive: true,
            },
          });
        }

        if (!requiredDoc) {
          // Get all required documents for this country to show helpful error
          let countryForError = organization.country;
          let allRequiredDocs =
            await fastify.prisma.countryRequiredDocument.findMany({
              where: {
                country: countryForError,
                isActive: true,
              },
              select: { name: true },
            });

          // If no documents found for organization's country, use default country from env as fallback
          if (allRequiredDocs.length === 0 && countryForError !== process.env.DEFAULT_COUNTRY) {
            console.log(`[UPLOAD-FILE] No required documents found for country: ${countryForError}, using ${process.env.DEFAULT_COUNTRY} as default for error message`);
            countryForError = process.env.DEFAULT_COUNTRY || "United States";
            allRequiredDocs =
              await fastify.prisma.countryRequiredDocument.findMany({
                where: {
                  country: countryForError,
                  isActive: true,
                },
                select: { name: true },
              });
          }

          const validDocNames = allRequiredDocs
            .map((doc) => doc.name)
            .join(", ");

          return reply.status(400).send({
            error: `Invalid document type for ID '${documentIdInt}'. Valid document types for ${countryForError}: ${validDocNames}`,
          });
        }

        // Log which country was used for validation
        if (countryToUse !== organization.country) {
          console.log(`[UPLOAD-FILE] Using default country ${countryToUse} for document validation (org country: ${organization.country})`);
        }

        // Validate file extension
        const normalizedAllowedFormats = requiredDoc.allowedFormats.map(
          (format) => format.toLowerCase().replace(/^\./, "") // Remove leading dot if present
        );

        if (
          !fileExtension ||
          !normalizedAllowedFormats.includes(fileExtension)
        ) {
          return reply.status(400).send({
            error: `Invalid file format '.${fileExtension}'. Allowed formats for ${
              requiredDoc.name
            }: ${normalizedAllowedFormats.map((f) => `.${f}`).join(", ")}`,
          });
        }

        // Fix: Use requiredDoc.name instead of undefined documentName
        const existingRequest =
          await fastify.prisma.organizationVerificationRequest.findUnique({
            where: { organizationId },
            include: {
              documentReviews: {
                where: { documentName: requiredDoc.name }, // Fixed: use requiredDoc.name
                orderBy: { createdAt: "desc" },
                take: 1,
              },
            },
          });

        // Only allow upload if:
        // 1. No existing request, OR
        // 2. Latest document review for this document is REJECTED, OR
        // 3. No review exists for this document yet
        if (existingRequest && existingRequest.documentReviews.length > 0) {
          const latestReview = existingRequest.documentReviews[0];
          if (latestReview.status === "PENDING") {
            return reply.status(400).send({
              error: `Cannot upload ${requiredDoc.name}. Current status: ${latestReview.status}. Wait for review completion.`,
            });
          } else if (latestReview.status === "APPROVED") {
            return reply.status(400).send({
              error: `Cannot upload ${requiredDoc.name}. Document is already approved.`,
            });
          }
        }

        console.log("[UPLOAD] Uploading to container:", containerName);
        const response = await uploadSingleFile(file, containerName);
        console.log("[UPLOAD] Upload response:", response);
        
        // Validate upload response
        if (!response || !response.filename) {
          throw new Error('File upload failed - no filename returned from upload service');
        }

        // Use transaction to ensure data consistency
        const result = await fastify.prisma.$transaction(async (prisma) => {
          // Create attachment record with better validation
          const attachmentData = {
            attachmentPath: response.filename,
            organizationId: organizationId,
            attachmentName: filename,
            attachmentSize: Number(filesize) || 0,
            attachmentType: "ORGANIZATIONVERIFICATION",
            contentType: data.mimetype || 'application/octet-stream',
            createdBy: request.user.id,
          };
          
          console.log('[UPLOAD] Creating attachment with data:', attachmentData);
          
          const attachment = await prisma.attachment.create({
            data: attachmentData,
          });

          // Get all required documents for this country
          let countryToUse = organization.country;
          let allRequiredDocuments =
            await prisma.countryRequiredDocument.findMany({
              where: {
                country: countryToUse,
                isActive: true,
              },
              orderBy: { displayOrder: "asc" },
            });

          // If no documents found for organization's country, use default country from env as fallback
          if (allRequiredDocuments.length === 0 && countryToUse !== process.env.DEFAULT_COUNTRY) {
            console.log(`[UPLOAD-FILE-TRANSACTION] No required documents found for country: ${countryToUse}, using ${process.env.DEFAULT_COUNTRY} as default`);
            countryToUse = process.env.DEFAULT_COUNTRY || "United States";
            allRequiredDocuments =
              await prisma.countryRequiredDocument.findMany({
                where: {
                  country: countryToUse,
                  isActive: true,
                },
                orderBy: { displayOrder: "asc" },
              });
          }

          // Create or get existing verification request
          let verificationRequest =
            await prisma.organizationVerificationRequest.findUnique({
              where: { organizationId },
            });

          if (!verificationRequest) {
            // Create new verification request
            verificationRequest =
              await prisma.organizationVerificationRequest.create({
                data: {
                  organizationId,
                  status: "PENDING",
                  requiredDocuments: allRequiredDocuments.map((doc) => ({
                    name: doc.name,
                    description: doc.description,
                    isRequired: doc.isRequired,
                    allowedFormats: doc.allowedFormats,
                    uploaded: doc.name === requiredDoc.name ? filename : null,
                  })),
                  submittedAt: new Date(),
                },
              });
          } else {
            // Update existing request status if it was rejected
            if (verificationRequest.status === "REJECTED") {
              await prisma.organizationVerificationRequest.update({
                where: { id: verificationRequest.id },
                data: {
                  status: "RESUBMITTED",
                  submittedAt: new Date(),
                  reviewedAt: null,
                  reviewedBy: null,
                  rejectionReason: null,
                },
              });
            }
          }

          // Create document review for the uploaded document
          await prisma.documentReview.updateMany({
            where: {
              verificationRequestId: verificationRequest.id,
              documentName: requiredDoc.name,
              isLatestSubmission: true,
            },
            data: {
              isLatestSubmission: false,
            },
          });

          // Get the next version number
          const lastSubmission = await prisma.documentReview.findFirst({
            where: {
              verificationRequestId: verificationRequest.id,
              documentName: requiredDoc.name,
            },
            orderBy: {
              submissionVersion: "desc",
            },
            select: {
              submissionVersion: true,
            },
          });

          const nextVersion = lastSubmission
            ? lastSubmission.submissionVersion + 1
            : 1;

          // Create new document review (this preserves all history)
          await prisma.documentReview.create({
            data: {
              verificationRequestId: verificationRequest.id,
              documentName: requiredDoc.name,
              attachmentId: attachment.id,
              status: "PENDING",
              submissionVersion: nextVersion,
              isLatestSubmission: true,
            },
          });

          return { attachment, verificationRequest, requiredDoc };
        });

        console.log("[UPLOAD] Created attachment and verification request:", {
          attachmentId: result.attachment.id,
          verificationRequestId: result.verificationRequest.id,
        });

        // Invalidate verification status cache since upload changes the status
        await invalidateVerificationStatusCache(organizationId);

        return reply.send({
          success: true,
          message: "File uploaded successfully",
          attachment: {
            id: result.attachment.id,
            name: result.attachment.attachmentName,
            size: result.attachment.attachmentSize,
            documentName: result.requiredDoc.name,
            uploadedAt: result.attachment.createdAt,
          },
          verificationRequest: {
            id: result.verificationRequest.id,
            status: result.verificationRequest.status,
          },
          attachmentPath: response.filename, // Add this for frontend compatibility
        });
      } catch (error) {
        console.error("[UPLOAD] Upload failed:", error);
        
        // Log additional context for debugging
        console.error("[UPLOAD] Error context:", {
          organizationId: request.user?.currentOrganizationId,
          documentId: request.params?.documentId,
          filename: request.body?.filename,
          userId: request.user?.id,
          errorMessage: error.message,
          errorStack: error.stack
        });
        
        fastify.log.error(error, "Failed to upload attachment");
        
        // Return appropriate error based on error type
        if (error.message?.includes('File upload failed')) {
          return reply.status(500).send({
            error: "File upload to storage failed",
            details: error.message,
          });
        } else if (error.message?.includes('Prisma') || error.message?.includes('database')) {
          return reply.status(500).send({
            error: "Database error during file upload",
            details: "Please try again or contact support if the issue persists",
          });
        } else if (error.message?.includes('validation') || error.message?.includes('Invalid')) {
          return reply.status(400).send({
            error: "Validation error",
            details: error.message,
          });
        } else {
          return reply.status(500).send({
            error: "Failed to upload attachment",
            details: error.message,
          });
        }
      }
    }
  );

  fastify.post(
    "/verify-request",
    {
      schema: verifyOrganizationRequestSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
        fastify.requirePermission('organization', 'write'),
      ],
    },
    async (request, reply) => {
      try {
        const organizationId = request.user.currentOrganizationId;
        const { documents } = request.body; // Array of {name, filename}

        if (!organizationId) {
          return reply.status(400).send({
            error: "No current organization selected.",
          });
        }

        // Check if organization is already verified
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: organizationId },
          select: { verified: true, country: true, name: true },
        });

        if (organization.verified) {
          return reply.status(400).send({
            error: "Organization is already verified.",
          });
        }

        // Get required documents for the organization's country
        let countryToUse = organization.country;
        let requiredDocuments =
          await fastify.prisma.countryRequiredDocument.findMany({
            where: {
              country: countryToUse,
              isActive: true,
            },
          });

        // If no documents found for organization's country, use default country from env as fallback
        if (requiredDocuments.length === 0 && countryToUse !== process.env.DEFAULT_COUNTRY) {
          console.log(`[VERIFY-REQUEST] No required documents found for country: ${countryToUse}, using ${process.env.DEFAULT_COUNTRY} as default`);
          countryToUse = process.env.DEFAULT_COUNTRY || "United States";
          requiredDocuments =
            await fastify.prisma.countryRequiredDocument.findMany({
              where: {
                country: countryToUse,
                isActive: true,
              },
            });
        }

        const requiredDocNames = requiredDocuments
          .filter((doc) => doc.isRequired)
          .map((doc) => doc.name);

        // Check existing verification request
        const existingRequest =
          await fastify.prisma.organizationVerificationRequest.findUnique({
            where: { organizationId },
            include: {
              documentReviews: {
                include: {
                  attachment: true,
                },
              },
            },
          });

        if (existingRequest && existingRequest.status === "APPROVED") {
          return reply.status(400).send({
            error: "Organization is already verified.",
          });
        }

        // Determine what type of submission this is
        let isResubmission = false;
        let documentsToValidate = [];

        if (existingRequest) {
          // Get latest review for each document
          const latestReviews = new Map();
          existingRequest.documentReviews.forEach((review) => {
            const existing = latestReviews.get(review.documentName);
            if (!existing || review.createdAt > existing.createdAt) {
              latestReviews.set(review.documentName, review);
            }
          });

          const rejectedDocs = Array.from(latestReviews.values())
            .filter((review) => review.status === "REJECTED")
            .map((review) => review.documentName);

          if (rejectedDocs.length > 0) {
            isResubmission = true;

            // For resubmission, validate that only rejected documents are being submitted
            const submittedDocNames = documents.map((doc) => doc.name);
            const invalidResubmissions = submittedDocNames.filter(
              (docName) => !rejectedDocs.includes(docName)
            );

            if (invalidResubmissions.length > 0) {
              return reply.status(400).send({
                error: `You can only resubmit rejected documents. Invalid documents: ${invalidResubmissions.join(
                  ", "
                )}`,
                rejectedDocuments: rejectedDocs,
              });
            }

            documentsToValidate = documents;
          } else {
            // Check if all required documents are provided for new submission
            const missingRequired = requiredDocNames.filter(
              (docName) => !documents.some((doc) => doc.name === docName)
            );

            if (missingRequired.length > 0) {
              return reply.status(400).send({
                error: `Missing required documents: ${missingRequired.join(
                  ", "
                )}`,
              });
            }

            documentsToValidate = documents;
          }
        } else {
          // New submission - validate all required documents
          const missingRequired = requiredDocNames.filter(
            (docName) => !documents.some((doc) => doc.name === docName)
          );

          if (missingRequired.length > 0) {
            return reply.status(400).send({
              error: `Missing required documents: ${missingRequired.join(
                ", "
              )}`,
            });
          }

          documentsToValidate = documents;
        }

        // Verify all documents exist as attachments
        const attachments = await fastify.prisma.attachment.findMany({
          where: {
            organizationId: organizationId,
            attachmentType: "ORGANIZATIONVERIFICATION",
            attachmentName: {
              in: documentsToValidate.map((doc) => doc.filename),
            },
          },
        });

        const missingAttachments = documentsToValidate.filter(
          (doc) =>
            !attachments.some(
              (attachment) => attachment.attachmentName === doc.filename
            )
        );

        if (missingAttachments.length > 0) {
          return reply.status(400).send({
            error: `Documents not found: ${missingAttachments
              .map((d) => d.filename)
              .join(", ")}`,
          });
        }

        // Prepare document data with mappings
        const documentsData = requiredDocuments.map((reqDoc) => {
          const uploadedDoc = documents.find((doc) => doc.name === reqDoc.name);
          const attachment = uploadedDoc
            ? attachments.find(
                (att) => att.attachmentName === uploadedDoc.filename
              )
            : null;

          return {
            name: reqDoc.name,
            description: reqDoc.description,
            isRequired: reqDoc.isRequired,
            allowedFormats: reqDoc.allowedFormats,
            uploaded:
              uploadedDoc && attachment
                ? {
                    filename: uploadedDoc.filename,
                    attachmentId: attachment.id,
                    uploadedAt: attachment.createdAt,
                    size: attachment.attachmentSize,
                    contentType: attachment.contentType,
                  }
                : null,
          };
        });

        const result = await fastify.prisma.$transaction(async (prisma) => {
          // Determine the status
          const newStatus = isResubmission ? "RESUBMITTED" : "PENDING";

          // Create or update verification request
          const verificationRequest = existingRequest
            ? await prisma.organizationVerificationRequest.update({
                where: { id: existingRequest.id },
                data: {
                  requiredDocuments: documentsData,
                  status: newStatus,
                  submittedAt: new Date(),
                  reviewedAt: null,
                  reviewedBy: null,
                  rejectionReason: null,
                },
              })
            : await prisma.organizationVerificationRequest.create({
                data: {
                  organizationId,
                  requiredDocuments: documentsData,
                  status: "PENDING",
                  submittedAt: new Date(),
                },
              });

          // Create document reviews for submitted documents
          for (const doc of documentsToValidate) {
            const attachment = attachments.find(
              (att) => att.attachmentName === doc.filename
            );

            if (attachment) {
              await prisma.documentReview.create({
                data: {
                  verificationRequestId: verificationRequest.id,
                  documentName: doc.name,
                  attachmentId: attachment.id,
                  status: "PENDING",
                },
              });
            }
          }

          return verificationRequest;
        });

        fastify.log.info(
          {
            organizationId,
            verificationRequestId: result.id,
            documentsCount: documentsToValidate.length,
            submittedBy: request.user.id,
            isResubmission,
          },
          isResubmission
            ? "Organization verification documents resubmitted"
            : "Organization verification request submitted"
        );

        // Invalidate verification status cache since verification request status changed
        await invalidateVerificationStatusCache(organizationId);

        return reply.status(200).send({
          success: true,
          message: isResubmission
            ? "Rejected documents resubmitted successfully."
            : "Verification request submitted successfully.",
          verificationRequest: {
            id: result.id,
            organizationId: result.organizationId,
            status: result.status,
            submittedAt: result.submittedAt,
            documentsCount: documentsToValidate.length,
            isResubmission,
          },
        });
      } catch (error) {
        fastify.log.error(error, "Failed to submit verification request");
        return reply.status(500).send({
          error: "Failed to submit verification request",
          details: error.message,
        });
      }
    }
  );
  // Get Verification Request Status (optimized with caching)
  fastify.get(
    "/verification-status",
    {
      schema: verificationStatusSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      try {
        const organizationId = request.user.currentOrganizationId;
        const { force_refresh = false } = request.query; // Allow forcing refresh

        if (!organizationId) {
          return reply.status(400).send({
            error: "No current organization selected.",
          });
        }

        // Cache key for this organization's verification status
        const cacheKey = `verification-status:${organizationId}`;
        const cacheExpiry = 30; // 30 seconds cache

        // Try to get from cache first (unless force refresh is requested)
        if (!force_refresh) {
          try {
            const cachedResult = await redis.get(cacheKey);
            if (cachedResult) {
              console.log(`[VERIFICATION-STATUS-CACHE] Cache hit for org ${organizationId}`);
              reply.header('X-Cache', 'HIT');
              reply.header('X-Cache-Key', cacheKey);
              return reply.send(JSON.parse(cachedResult));
            }
          } catch (cacheError) {
            console.warn(`[VERIFICATION-STATUS-CACHE] Cache read error:`, cacheError.message);
            // Continue with database query if cache fails
          }
        }

        console.log(`[VERIFICATION-STATUS-DB] Cache miss for org ${organizationId}, querying database`);

        // Single optimized query to get organization with all related data
        const organizationWithData = await fastify.prisma.organizations.findUnique({
          where: { id: organizationId },
          select: { 
            country: true, 
            verified: true,
            // Include verification request to avoid separate query
            verificationRequest: {
              select: {
                id: true,
                status: true,
                submittedAt: true,
                reviewedAt: true,
                rejectionReason: true,
                updatedAt: true, // For cache invalidation
                reviewer: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                  },
                },
                documentReviews: {
                  where: {
                    isLatestSubmission: true, // Only get latest submissions
                  },
                  select: {
                    id: true,
                    documentName: true,
                    status: true,
                    rejectionReason: true,
                    reviewedAt: true,
                    createdAt: true,
                    attachment: {
                      select: {
                        id: true,
                        attachmentName: true,
                        attachmentPath: true,
                        attachmentSize: true,
                        contentType: true,
                        createdAt: true,
                      },
                    },
                    reviewer: {
                      select: {
                        firstName: true,
                        lastName: true,
                        email: true,
                      },
                    },
                  },
                  orderBy: {
                    createdAt: "desc",
                  },
                },
              },
            },
          },
        });

        if (!organizationWithData) {
          return reply.status(404).send({
            error: "Organization not found.",
          });
        }

        const organization = organizationWithData;
        const verificationRequest = organizationWithData.verificationRequest;

        // Get required documents with caching for country-specific documents
        const countryDocsCacheKey = `country-docs:${organization.country || process.env.DEFAULT_COUNTRY}`;
        let requiredDocuments;

        try {
          const cachedDocs = await redis.get(countryDocsCacheKey);
          if (cachedDocs) {
            requiredDocuments = JSON.parse(cachedDocs);
          } else {
            // Fetch required documents with fallback logic
            let countryToUse = organization.country;
            requiredDocuments = await fastify.prisma.countryRequiredDocument.findMany({
              where: {
                country: countryToUse,
                isActive: true,
              },
              select: {
                id: true,
                name: true,
                description: true,
                allowedFormats: true,
                isRequired: true,
                displayOrder: true,
              },
              orderBy: {
                displayOrder: "asc",
              },
            });

            // If no documents found for organization's country, use default country from env as fallback
            if (requiredDocuments.length === 0 && countryToUse !== process.env.DEFAULT_COUNTRY) {
              console.log(`[VERIFICATION-STATUS] No required documents found for country: ${countryToUse}, using ${process.env.DEFAULT_COUNTRY} as default`);
              countryToUse = process.env.DEFAULT_COUNTRY || "United States";
              requiredDocuments = await fastify.prisma.countryRequiredDocument.findMany({
                where: {
                  country: countryToUse,
                  isActive: true,
                },
                select: {
                  id: true,
                  name: true,
                  description: true,
                  allowedFormats: true,
                  isRequired: true,
                  displayOrder: true,
                },
                orderBy: {
                  displayOrder: "asc",
                },
              });
            }

            // Cache country documents for 5 minutes (they rarely change)
            await redis.setex(countryDocsCacheKey, 300, JSON.stringify(requiredDocuments));
          }
        } catch (docsCacheError) {
          console.warn(`[VERIFICATION-STATUS-CACHE] Docs cache error:`, docsCacheError.message);
          // Fallback to direct query
          let countryToUse = organization.country;
          requiredDocuments = await fastify.prisma.countryRequiredDocument.findMany({
            where: {
              country: countryToUse,
              isActive: true,
            },
            select: {
              id: true,
              name: true,
              description: true,
              allowedFormats: true,
              isRequired: true,
              displayOrder: true,
            },
            orderBy: {
              displayOrder: "asc",
            },
          });

          // Fallback logic
          if (requiredDocuments.length === 0 && countryToUse !== process.env.DEFAULT_COUNTRY) {
            countryToUse = process.env.DEFAULT_COUNTRY || "United States";
            requiredDocuments = await fastify.prisma.countryRequiredDocument.findMany({
              where: {
                country: countryToUse,
                isActive: true,
              },
              select: {
                id: true,
                name: true,
                description: true,
                allowedFormats: true,
                isRequired: true,
                displayOrder: true,
              },
              orderBy: {
                displayOrder: "asc",
              },
            });
          }
        }

        // Group document reviews by document name for matching with required documents
        const documentReviewsByName = new Map();
        if (verificationRequest) {
          verificationRequest.documentReviews.forEach((review) => {
            documentReviewsByName.set(review.documentName, review);
          });
        }

        // Enrich required documents with submission status
        const enrichedRequiredDocuments = requiredDocuments.map((doc) => {
          const latestReview = documentReviewsByName.get(doc.name) || null;
          const status = latestReview ? latestReview.status : "NOT_SUBMITTED";

          return {
            ...doc,
            status,
            latestReview: latestReview
              ? {
                  id: latestReview.id,
                  status: latestReview.status,
                  rejectionReason: latestReview.rejectionReason,
                  reviewedAt: latestReview.reviewedAt,
                  submittedAt: latestReview.createdAt,
                  attachment: latestReview.attachment,
                  reviewer: latestReview.reviewer,
                }
              : null,
          };
        });

        // Prepare response
        let responseData;

        if (!verificationRequest) {
          // Return pending status when no verification request exists
          responseData = {
            verificationRequest: null,
            status: "NOT_STARTED",
            documentStats: {
              total: requiredDocuments.length,
              approved: 0,
              rejected: 0,
              pending: 0,
              notSubmitted: requiredDocuments.length,
            },
            rejectedDocuments: [],
            canResubmit: false,
            requiredDocuments: enrichedRequiredDocuments,
          };
        } else {
          // Calculate document review statistics for latest submissions only
          const documentStats = verificationRequest.documentReviews.reduce(
            (acc, review) => {
              const status = review.status.toLowerCase();
              acc[status] = (acc[status] || 0) + 1;
              return acc;
            },
            { approved: 0, rejected: 0, pending: 0 }
          );

          const rejectedDocuments = verificationRequest.documentReviews.filter(
            (review) => review.status === "REJECTED"
          );

          const canResubmit =
            rejectedDocuments.length > 0 &&
            verificationRequest.status === "REJECTED";

          // Calculate submitted and notSubmitted counts
          const submitted = verificationRequest.documentReviews.length;
          const notSubmitted = Math.max(0, requiredDocuments.length - submitted);

          responseData = {
            verificationRequest,
            status: verificationRequest.status,
            documentStats: {
              total: requiredDocuments.length,
              approved: documentStats.approved,
              rejected: documentStats.rejected,
              pending: documentStats.pending,
              submitted: submitted,
              notSubmitted: notSubmitted,
            },
            rejectedDocuments,
            canResubmit,
            requiredDocuments: enrichedRequiredDocuments,
          };
        }

        // Cache the response for performance optimization
        try {
          await redis.setex(cacheKey, cacheExpiry, JSON.stringify(responseData));
          console.log(`[VERIFICATION-STATUS-CACHE] Cached result for org ${organizationId}`);
        } catch (cacheSetError) {
          console.warn(`[VERIFICATION-STATUS-CACHE] Cache set error:`, cacheSetError.message);
          // Continue without caching if Redis fails
        }

        // Add cache headers for debugging
        reply.header('X-Cache', 'MISS');
        reply.header('X-Cache-Key', cacheKey);
        reply.header('X-DB-Queries', 'OPTIMIZED');

        return reply.send(responseData);

      } catch (error) {
        if (reply.sent) return;
        fastify.log.error(error, "Failed to fetch verification status");
        return reply.status(500).send({
          error: "Failed to fetch verification status",
        });
      }
    }
  );

  fastify.get(
    "/required-documents",
    {
      schema: requiredDocumentsSchema,
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      try {
        const organizationId = request.user.currentOrganizationId;

        if (!organizationId) {
          return reply.status(400).send({
            error: "No current organization selected.",
          });
        }

        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: organizationId },
          select: { country: true, verified: true },
        });

        if (!organization) {
          return reply.status(404).send({
            error: "Organization not found.",
          });
        }

        // Get required documents for the organization's country
        let countryToUse = organization.country;
        let requiredDocuments =
          await fastify.prisma.countryRequiredDocument.findMany({
            where: {
              country: countryToUse,
              isActive: true,
            },
            select: {
              id: true,
              name: true,
              description: true,
              allowedFormats: true,
              isRequired: true,
              displayOrder: true,
            },
            orderBy: {
              displayOrder: "asc",
            },
          });

        // If no documents found for organization's country, use default country from env as fallback
        if (requiredDocuments.length === 0 && countryToUse !== process.env.DEFAULT_COUNTRY) {
          console.log(`[REQUIRED-DOCUMENTS] No required documents found for country: ${countryToUse}, using ${process.env.DEFAULT_COUNTRY} as default`);
          countryToUse = process.env.DEFAULT_COUNTRY || "United States";
          requiredDocuments =
            await fastify.prisma.countryRequiredDocument.findMany({
              where: {
                country: countryToUse,
                isActive: true,
              },
              select: {
                id: true,
                name: true,
                description: true,
                allowedFormats: true,
                isRequired: true,
                displayOrder: true,
              },
              orderBy: {
                displayOrder: "asc",
              },
            });
        }

        // Get existing verification request and document reviews
        const verificationRequest =
          await fastify.prisma.organizationVerificationRequest.findUnique({
            where: { organizationId },
            include: {
              documentReviews: {
                include: {
                  attachment: {
                    select: {
                      id: true,
                      attachmentName: true,
                      attachmentPath: true,
                      attachmentSize: true,
                      contentType: true,
                      createdAt: true,
                    },
                  },
                },
                orderBy: {
                  createdAt: "desc",
                },
              },
            },
          });

        // Group document reviews by document name
        const documentReviewsByName = new Map();
        if (verificationRequest) {
          verificationRequest.documentReviews.forEach((review) => {
            if (!documentReviewsByName.has(review.documentName)) {
              documentReviewsByName.set(review.documentName, []);
            }
            documentReviewsByName.get(review.documentName).push(review);
          });
        }

        // Get all available attachments for verification
        const availableAttachments = await fastify.prisma.attachment.findMany({
          where: {
            organizationId,
            attachmentType: "ORGANIZATIONVERIFICATION",
          },
          select: {
            id: true,
            attachmentName: true,
            attachmentSize: true,
            contentType: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        });

        // Group attachments by document name (filename without extension)
        const attachmentsByDocName = new Map();
        availableAttachments.forEach((att) => {
          const docName = att.attachmentName.split(".").slice(0, -1).join(".");
          if (!attachmentsByDocName.has(docName)) {
            attachmentsByDocName.set(docName, []);
          }
          attachmentsByDocName.get(docName).push(att);
        });

        // Enrich required documents with review status and attachments
        const enrichedDocuments = requiredDocuments.map((doc) => {
          const reviews = documentReviewsByName.get(doc.name) || [];
          const latestReview = reviews.length > 0 ? reviews[0] : null;
          const availableFiles = attachmentsByDocName.get(doc.name) || [];

          // Determine upload status and instructions
          let canUpload = true;
          let uploadInstructions = "Upload required document";
          let status = "NOT_SUBMITTED";

          if (latestReview) {
            status = latestReview.status;
            switch (latestReview.status) {
              case "PENDING":
                canUpload = false;
                uploadInstructions = "Document is under review";
                break;
              case "APPROVED":
                canUpload = false;
                uploadInstructions = "Document approved";
                break;
              case "REJECTED":
                canUpload = true;
                uploadInstructions =
                  "Previous submission was rejected. Please upload a new document.";
                break;
            }
          }

          return {
            ...doc,
            status,
            latestReview: latestReview
              ? {
                  id: latestReview.id,
                  status: latestReview.status,
                  rejectionReason: latestReview.rejectionReason,
                  reviewedAt: latestReview.reviewedAt,
                  submittedAt: latestReview.createdAt,
                  attachment: latestReview.attachment,
                }
              : null,
            allReviews: reviews.map((review) => ({
              id: review.id,
              status: review.status,
              rejectionReason: review.rejectionReason,
              reviewedAt: review.reviewedAt,
              submittedAt: review.createdAt,
              attachment: review.attachment,
            })),
            availableAttachments: availableFiles,
            canUpload,
            uploadInstructions,
          };
        });

        // Calculate overall progress
        const totalRequired = requiredDocuments.filter(
          (doc) => doc.isRequired
        ).length;
        const submittedCount = enrichedDocuments.filter(
          (doc) => doc.isRequired && doc.latestReview
        ).length;
        const approvedCount = enrichedDocuments.filter(
          (doc) => doc.isRequired && doc.latestReview?.status === "APPROVED"
        ).length;
        const rejectedCount = enrichedDocuments.filter(
          (doc) => doc.isRequired && doc.latestReview?.status === "REJECTED"
        ).length;
        const pendingCount = enrichedDocuments.filter(
          (doc) => doc.isRequired && doc.latestReview?.status === "PENDING"
        ).length;

        // Determine next action
        let nextAction = "Upload missing required documents";
        if (organization.verified) {
          nextAction = "Organization is already verified";
        } else if (rejectedCount > 0) {
          nextAction = "Resubmit rejected documents";
        } else if (pendingCount > 0) {
          nextAction = "Awaiting admin review";
        } else if (approvedCount === totalRequired) {
          nextAction = "All documents approved - verification complete";
        } else if (submittedCount < totalRequired) {
          nextAction = "Upload missing required documents";
        }

        return reply.send({
          requiredDocuments: enrichedDocuments,
          verificationStatus: verificationRequest?.status || "NOT_STARTED",
          organizationVerified: organization.verified,
          progress: {
            totalRequired,
            submitted: submittedCount,
            approved: approvedCount,
            rejected: rejectedCount,
            pending: pendingCount,
            notSubmitted: totalRequired - submittedCount,
          },
          nextAction,
          canUploadAny: enrichedDocuments.some((doc) => doc.canUpload),
        });
      } catch (error) {
        fastify.log.error(error, "Failed to fetch required documents");
        return reply.status(500).send({
          error: "Failed to fetch required documents",
          details: error.message,
        });
      }
    }
  );
}

export default currentOrgRoutes;
