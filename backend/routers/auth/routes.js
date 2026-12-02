import bcrypt from "bcryptjs";
import crypto from "crypto";
import {
  createAuditLog,
  createAuthAuditLog,
  createUserAuditLog,
} from "../../services/core/auditService.js";
import {
  sendEmailOtp,
  sendOtpSms,
  sendResetPasswordEmail,
} from "../../services/communication/email.js";
import { generateJoid, generateOtp } from "../../services/utils/idGenerators.js";
import { 
  formatUserResponse, 
  getUserWithOrgDetails,
  addOrgContext
} from "../../services/utils/userResponseFormatter.js";
import {
  createUserSchema,
  forgotPasswordSchema,
  getUserSchema,
  loginSchema,
  resetPasswordSchema,
  sendOtpSchema,
  updatePasswordSchema,
  verifyUserSchema,
} from "./schema.js";

async function authRoutes(fastify, options) {
  // Create user endpoint
  fastify.post(
    "/create-user",
    { schema: createUserSchema },
    async (request, reply) => {
      const { firstName, lastName, email, phone, password, title } =
        request.body;
      try {
        // Hash the password with bcrypt
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Generate unique identifiers
        const joid = generateJoid(firstName, lastName);

        const user = await fastify.prisma.user.create({
          data: {
            firstName,
            lastName,
            email,
            phone,
            password: hashedPassword,
            title: title || null,
            joid,
            claimed: true,
            accountStatus: true,
            emailVerified: false,
            mobileVerified: false,
          },
        });

        // Create audit log for user creation
        await createUserAuditLog(fastify.prisma, {
          action: "CREATE",
          targetUserId: user.id,
          userId: user.id,
          organizationId: null,
          ipAddress: request.ip,
          userAgent: request.headers["user-agent"],
          details: {
            registration: "self",
            firstName,
            lastName,
            email,
            phone,
            title,
            joid,
          },
          success: true,
        });

        // Generate JWT token
        const token = fastify.jwt.sign(
          { id: user.id, email: user.email },
          { expiresIn: "24h" }
        );

        const response = formatUserResponse(user, {
          includeAuth: true,
          token: token,
          message: "User created successfully"
        });

        reply.status(201).send(response);
      } catch (err) {
        console.error(err);
        if (err.code === "P2002") {
          // Check which unique constraint was violated
          // Prisma 7 + driver adapter reports fields under driverAdapterError, not meta.target
          const target = String(
            err.meta?.target ??
              err.meta?.driverAdapterError?.cause?.constraint?.fields ??
              ""
          );
          if (target.includes("email")) {
            reply.status(400).send({ error: "Email already exists" });
          } else if (target.includes("phone")) {
            reply.status(400).send({ error: "Phone number already exists" });
          } else {
            reply.status(400).send({ error: "User already exists" });
          }
        } else {
          reply.status(500).send({ error: "Internal Server Error" });
        }
      }
    }
  );

  // Login endpoint
  fastify.post("/login",
    { schema: loginSchema },
    async (request, reply) => {
    const { email, password } = request.body;
    try {
      const user = await fastify.prisma.user.findUnique({
        where: { email },
        include: {
          organizationsAsCreator: { select: { id: true } },
          organizationsAsMaintainer: { select: { id: true } },
          organizationMembers: {
            select: {
              orgId: true,
              permission: true,
              organization: {
                select: {
                  verified: true,
                },
              },
            },
          },
        },
      });
      
      if (!user) {
        await createAuthAuditLog(fastify.prisma, {
          action: "LOGIN",
          userId: null,
          ipAddress: request.ip,
          userAgent: request.headers["user-agent"],
          success: false,
          failureReason: "User not found",
        });
        return reply.status(401).send({ error: "Invalid credentials" });
      }
      
      // Password check
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        await createAuthAuditLog(fastify.prisma, {
          action: "LOGIN",
          userId: user.id,
          ipAddress: request.ip,
          userAgent: request.headers["user-agent"],
          success: false,
          failureReason: "Invalid password",
        });
        return reply.status(401).send({ error: "Invalid credentials" });
      }
      
      // Find all active organizations (permission: true)
      const activeOrgs = user.organizationMembers.filter(
        (org) => org.permission
      );
      let currentOrg = user?.currentOrganizationId || 0;
      let updateData = { lastLogin: new Date(), claimed: true };
      
      // Helper: find orgMember by orgId
      const findOrgMember = (orgId) =>
        user.organizationMembers.find((org) => org.orgId === orgId);
      
      // If user has a currentOrg, check if it's still active
      if (currentOrg) {
        const currentOrgMember = findOrgMember(currentOrg);
        if (!currentOrgMember || !currentOrgMember.permission) {
          // Current org is not active, pick first active org or set to 0
          currentOrg = activeOrgs.length > 0 ? activeOrgs[0].orgId : 0;
          updateData.currentOrganizationId = currentOrg;
        }
      } else {
        // No currentOrg, pick first active org if any
        if (activeOrgs.length > 0) {
          currentOrg = activeOrgs[0].orgId;
        }
        updateData.currentOrganizationId = currentOrg;
      }

      // Only update if something changed
      if (
        updateData.currentOrganizationId !== undefined ||
        updateData.lastLogin
      ) {
        await fastify.prisma.user.update({
          where: { id: user.id },
          data: updateData,
        });
        // Update user object with new currentOrganizationId
        user.currentOrganizationId = currentOrg;
      }
      
      // Generate JWT token
      const token = fastify.jwt.sign(
        { id: user.id, email: user.email },
        { expiresIn: "24h" }
      );

      // Create audit log for successful login
      await createAuthAuditLog(fastify.prisma, {
        action: "LOGIN",
        userId: user.id,
        ipAddress: request.ip,
        userAgent: request.headers["user-agent"],
        success: true,
      });

      const orgContext = addOrgContext(user);
      const response = formatUserResponse(user, {
        includeAuth: true,
        token: token,
        message: "Login successful",
        additionalData: orgContext
      });
      reply.send(response);
    } catch (err) {
      console.error(err);
      reply.status(500).send({ error: "Internal Server Error" });
    }
  });

  // Send OTP endpoint
  fastify.post(
    "/send-otp",
    {
      schema: sendOtpSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { verificationType } = request.body;
      const userId = request.user.id;
      try {
        // Get user details
        const user = await fastify.prisma.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          return reply.status(404).send({ error: "User not found" });
        }

        // Check if already verified
        if (user.emailVerified && user.mobileVerified) {
          return reply.status(400).send({ error: "User already verified" });
        }

        if (verificationType === "EMAIL" && user.emailVerified) {
          return reply.status(400).send({ error: "Email already verified" });
        }

        if (verificationType === "PHONE" && user.mobileVerified) {
          return reply.status(400).send({ error: "Mobile already verified" });
        }

        // Generate OTP
        const otp = generateOtp(4);

        // Check for existing verification request
        let verificationRequest =
          await fastify.prisma.verificationRequest.findFirst({
            where: {
              userId,
              verificationType,
            },
          });

        if (verificationRequest) {
          // Update existing request: increment attempts, update OTP and expiry
          verificationRequest = await fastify.prisma.verificationRequest.update(
            {
              where: { id: verificationRequest.id },
              data: {
                verificationValue: otp,
                verificationExpiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
                createVerificationAttempts: { increment: 1 },
                invalidVerificationAttempts: 0,
                verificationToken: crypto.randomUUID(),
              },
            }
          );
        } else {
          // Create new verification request
          verificationRequest = await fastify.prisma.verificationRequest.create(
            {
              data: {
                userId,
                verificationType,
                verificationToken: crypto.randomUUID(),
                verificationValue: otp,
                verificationExpiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
                createVerificationAttempts: 1,
                invalidVerificationAttempts: 0,
              },
            }
          );
        }

        // Send OTP
        if (verificationType === "EMAIL") {
          await sendEmailOtp(user.email, otp);
        } else {
          await sendOtpSms(user.phone, otp);
        }

        reply.send({
          id: verificationRequest.id,
          userId: verificationRequest.userId,
          verificationType: verificationRequest.verificationType,
          verificationToken: verificationRequest.verificationToken,
        });
      } catch (err) {
        console.error(err);
        reply.status(500).send({ error: "Failed to send OTP" });
      }
    }
  );

  // Verify user endpoint
  fastify.post(
    "/verify-user",
    {
      schema: verifyUserSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { verificationType, verificationValue } = request.body;
      const userId = request.user.id;
      try {
        // Get user details
        const user = await fastify.prisma.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          return reply.status(404).send({ error: "User not found" });
        }

        // Check if already verified
        if (user.emailVerified && user.mobileVerified) {
          return reply.status(400).send({ error: "User already verified" });
        }

        // Find verification request
        const verificationRequest =
          await fastify.prisma.verificationRequest.findFirst({
            where: {
              userId,
              verificationType,
              verificationValue,
              verificationExpiresAt: {
                gt: new Date(),
              },
            },
          });

        if (!verificationRequest) {
          // Increment invalid attempts
          await fastify.prisma.verificationRequest.updateMany({
            where: {
              userId,
              verificationType,
            },
            data: {
              invalidVerificationAttempts: {
                increment: 1,
              },
            },
          });

          return reply
            .status(400)
            .send({ error: "Invalid or expired verification code" });
        }

        // Update user verification status
        const newuser = await fastify.prisma.user.update({
          where: { id: userId },
          data: {
            emailVerified:
              verificationType === "EMAIL" ? true : user.emailVerified,
            mobileVerified:
              verificationType === "PHONE" ? true : user.mobileVerified,
          },
          include: {
            organizationsAsCreator: { select: { id: true } },
            organizationsAsMaintainer: { select: { id: true } },
            organizationMembers: {
              select: {
                orgId: true,
                permission: true,
                organization: {
                  select: {
                    verified: true,
                  },
                },
              },
            },
          },
        });

        // Delete verification request
        await fastify.prisma.verificationRequest.delete({
          where: { id: verificationRequest.id },
        });

        const orgContext = addOrgContext(newuser);
        const response = formatUserResponse(newuser, {
          message: "Verification successful",
          additionalData: {
            ...orgContext,
            success: true
          }
        });

        reply.send(response);
      } catch (err) {
        console.error(err);
        reply.status(500).send({ error: "Verification failed" });
      }
    }
  );

  // Get user endpoint
  fastify.get(
    "/get-user",
    {
      schema: getUserSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const userId = request.user.id;

      try {
        const user = await getUserWithOrgDetails(fastify.prisma, userId);

        if (!user) {
          return reply.status(404).send({ error: "User not found" });
        }

        const orgContext = addOrgContext(user);
        const response = formatUserResponse(user, {
          additionalData: orgContext
        });

        reply.send(response);
      } catch (err) {
        console.error(err);
        reply.status(500).send({ error: "Failed to get user" });
      }
    }
  );

  // Update password endpoint
  fastify.post(
    "/update-password",
    {
      schema: updatePasswordSchema,
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const { oldPassword, newPassword } = request.body;
      const userId = request.user.id;

      try {
        // Get user details
        const user = await fastify.prisma.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          return reply.status(404).send({ error: "User not found" });
        }

        // Validate old password
        const passwordMatch = await bcrypt.compare(oldPassword, user.password);

        if (!passwordMatch) {
          return reply.status(400).send({ error: "Invalid password" });
        }

        // Hash new password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

        // Update user password
        const updatedUser = await fastify.prisma.user.update({
          where: { id: userId },
          data: {
            password: hashedPassword,
          },
        });

        // Send password reset email (implement this functionality)
        // await sendPasswordResetEmail(user.email);

        reply.send({ message: "Password updated successfully" });
      } catch (err) {
        console.error(err);
        reply.status(500).send({ error: "Failed to update password" });
      }
    }
  );

  // Forgot Password endpoint
  fastify.post(
    "/forgot-password",
    { schema: forgotPasswordSchema },
    async (request, reply) => {
      const { email } = request.body;
      try {
        const user = await fastify.prisma.user.findUnique({
          where: { email },
        });

        if (!user) {
          // For security, don't reveal if user exists or not
          return reply.send({
            message: "If that email is registered, a reset link will be sent.",
          });
        }

        // Generate a secure token
        const resetToken = crypto.randomBytes(32).toString("hex");
        const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry

        // Store token and expiry in user or a separate table
        await fastify.prisma.user.update({
          where: { email },
          data: {
            resetToken,
            resetTokenExpiry,
          },
        });

        // Send email with reset link (implement actual email sending)
        const resetLink = `${process.env.FRONTEND_URL}/auth/reset-password?token=${resetToken}`;
        await sendResetPasswordEmail(email, resetLink);

        reply.send({
          message: "If that email is registered, a reset link will be sent.",
        });
      } catch (err) {
        console.error(err);
        reply.status(500).send({ error: "Internal Server Error" });
      }
    }
  );

  fastify.post(
    "/reset-password",
    { schema: resetPasswordSchema },
    async (request, reply) => {
      const { token, newPassword } = request.body;

      if (!token || !newPassword) {
        return reply
          .status(400)
          .send({ error: "Token and new password are required." });
      }

      try {
        // Find user with matching reset token and valid expiry
        const user = await fastify.prisma.user.findFirst({
          where: {
            resetToken: token,
            resetTokenExpiry: {
              gt: new Date(),
            },
          },
        });

        if (!user) {
          return reply
            .status(400)
            .send({ error: "Invalid or expired reset token." });
        }

        // Hash the new password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

        // Update user's password and clear reset token fields
        await fastify.prisma.user.update({
          where: { id: user.id },
          data: {
            password: hashedPassword,
            resetToken: null,
            resetTokenExpiry: null,
          },
        });

        reply.send({ message: "Password has been reset successfully." });
      } catch (err) {
        console.error(err);
        reply.status(500).send({ error: "Failed to reset password." });
      }
    }
  );
}

export default authRoutes;
