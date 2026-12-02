import {
  createAuthAuditLog,
  createUserAuditLog,
} from "../../services/core/auditService.js";
import { sendEmailOtp, sendMobileOtp, sendPasswordGeneratedEmail, sendUserCreatedEmail, sendAdminTempLoginEmail } from "../../services/communication/email.js";
import { generateOtp } from "../../services/utils/idGenerators.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { 
  getUserWithOrgDetails,
  addOrgContext,
  formatUserResponse,
} from "../../services/utils/userResponseFormatter.js";
import {
  successCreated,
  successWithData,
  paginatedResponse,
  notFoundError,
  successUpdated,
  successDeleted,
  unauthorizedError,
  forbiddenError,
  internalServerError,
  validationError,
  conflictError,
  badRequestError
} from "../../services/utils/responseHandler.js";
import { generateJoid } from "../../services/utils/idGenerators.js";

// Helper function to generate a secure random password
function generateSecurePassword(length = 12) {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const specialChars = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  
  const allChars = uppercase + lowercase + numbers + specialChars;
  
  let password = '';
  
  // Ensure at least one character from each category
  password += uppercase.charAt(Math.floor(Math.random() * uppercase.length));
  password += lowercase.charAt(Math.floor(Math.random() * lowercase.length));
  password += numbers.charAt(Math.floor(Math.random() * numbers.length));
  password += specialChars.charAt(Math.floor(Math.random() * specialChars.length));
  
  // Fill the rest with random characters
  for (let i = 4; i < length; i++) {
    password += allChars.charAt(Math.floor(Math.random() * allChars.length));
  }
  
  // Shuffle the password to randomize character positions
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

async function adminUserRoutes(fastify, options) {
  // Create user
  fastify.post(
    "/",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const userData = request.body;
        const { autoGeneratePassword = false, passwordLength = 12, sendMail = false, ...userDataWithoutPassword } = userData;
        
        let finalUserData = { ...userDataWithoutPassword };
        let generatedPassword = null;
        let emailSent = false;
        
        // Validate required fields first
        if (!finalUserData.firstName || !finalUserData.lastName || !finalUserData.email || !finalUserData.phone) {
          return badRequestError(reply, "Missing required fields: firstName, lastName, email, and phone are required");
        }
        
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(finalUserData.email)) {
          return badRequestError(reply, "Invalid email format");
        }
        
        // Validate phone format (basic validation)
        const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
        if (!phoneRegex.test(finalUserData.phone)) {
          return badRequestError(reply, "Invalid phone format");
        }
        
        // Sanitize input data
        finalUserData.firstName = finalUserData.firstName.trim();
        finalUserData.lastName = finalUserData.lastName.trim();
        finalUserData.email = finalUserData.email.toLowerCase().trim();
        finalUserData.phone = finalUserData.phone.trim();
        if (finalUserData.title) finalUserData.title = finalUserData.title.trim();
        
        // Generate unique joid
        const joid = generateJoid(finalUserData.firstName, finalUserData.lastName);
        finalUserData.joid = joid;
        
        // Handle password generation and validation
        if (autoGeneratePassword && !finalUserData.password) {
          // Only auto-generate if explicitly requested AND no password provided
          // Validate password length
          if (passwordLength < 8 || passwordLength > 50) {
            return validationError(reply, "Password length must be between 8 and 50 characters");
          }

          // Generate secure password
          generatedPassword = generateSecurePassword(passwordLength);
          
          // Hash the password
          const saltRounds = 12;
          const hashedPassword = await bcrypt.hash(generatedPassword, saltRounds);
          
          finalUserData.password = hashedPassword;
          finalUserData.isGeneratedPasswordByAdmin = true;
        } else if (finalUserData.password) {
          // Use the provided password (for both manual entry and sendMail cases)
          // Validate provided password strength
          if (finalUserData.password.length < 8) {
            return validationError(reply, "Password must be at least 8 characters long");
          }
          
          // Store the plain password for email if sendMail is true
          if (sendMail) {
            generatedPassword = finalUserData.password;
          }
          
          // Hash the provided password
          const saltRounds = 12;
          const hashedPassword = await bcrypt.hash(finalUserData.password, saltRounds);
          finalUserData.password = hashedPassword;
          finalUserData.isGeneratedPasswordByAdmin = autoGeneratePassword; // Only true if explicitly auto-generated
        } else {
          return badRequestError(reply, "Password is required. Either provide a password or set autoGeneratePassword to true");
        }

        // Check for existing user with same email or phone
        const existingUser = await fastify.prisma.user.findFirst({
          where: {
            OR: [
              { email: finalUserData.email },
              { phone: finalUserData.phone },
              { joid: finalUserData.joid }
            ]
          },
          select: {
            id: true,
            email: true,
            phone: true,
            joid: true
          }
        });

        if (existingUser) {
          let conflictField = "user";
          if (existingUser.email === finalUserData.email) conflictField = "email";
          else if (existingUser.phone === finalUserData.phone) conflictField = "phone";
          else if (existingUser.joid === finalUserData.joid) conflictField = "joid";
          
          return conflictError(reply, `User with this ${conflictField} already exists`);
        }

        // Set default values for admin-created users
        finalUserData.accountStatus = true;  // Account is active by default
        finalUserData.emailVerified = true;  // Email is verified by default
        finalUserData.mobileVerified = true; // Mobile is verified by default
        finalUserData.claimed = true;        // Account is claimed by default (admin-created)

        // Create the user
        const user = await fastify.prisma.user.create({
          data: finalUserData,
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            joid: true,
            title: true,
            avatar: true,
            role: true,
            accountStatus: true,
            emailVerified: true,
            mobileVerified: true,
            claimed: true,
            isGeneratedPasswordByAdmin: true,
            createdAt: true,
          },
        });

        // Create audit log for user creation
        await createUserAuditLog(fastify.prisma, {
          action: "USER_CREATED",
          targetUserId: user.id,
          userId: request.user.id,
          ipAddress: request.ip,
          userAgent: request.headers["user-agent"],
          success: true,
          details: {
            targetUserEmail: user.email,
            autoGeneratePassword: autoGeneratePassword || sendMail,
            sendMail: sendMail,
            passwordLength: (autoGeneratePassword || sendMail) ? passwordLength : null
          },
        });

        // Send welcome email with credentials if requested
        if (sendMail && user.email && generatedPassword) {
          try {
            // generatedPassword now contains either the auto-generated password OR the user-provided password
            const wasAutoGenerated = autoGeneratePassword && !userData.password;
            await sendUserCreatedEmail(user.email, user.firstName, generatedPassword, wasAutoGenerated);
            emailSent = true;
          } catch (emailError) {
            request.log.error("Failed to send user creation email:", emailError);
            // Log the email failure but don't fail the entire operation
            try {
              await createUserAuditLog(fastify.prisma, {
                action: "USER_CREATED_EMAIL_FAILED",
                targetUserId: user.id,
                userId: request.user.id,
                ipAddress: request.ip,
                userAgent: request.headers["user-agent"],
                success: false,
                details: {
                  targetUserEmail: user.email,
                  error: emailError.message
                },
              });
            } catch (auditError) {
              request.log.error("Failed to create email failure audit log:", auditError);
            }
          }
        }

        // Prepare response data
        const responseData = {
          user,
          ...(generatedPassword && {
            passwordGenerated: true,
            generatedPassword: generatedPassword,
            passwordLength: passwordLength
          }),
          ...(sendMail && {
            emailRequested: true,
            emailSent: emailSent
          })
        };

        // Determine appropriate success message
        let message = "User created successfully";
        if (sendMail && emailSent && generatedPassword) {
          message = "User created successfully and welcome email sent with auto-generated credentials";
        } else if (sendMail && emailSent) {
          message = "User created successfully and welcome email sent";
        } else if (sendMail && !emailSent) {
          message = "User created successfully but failed to send welcome email";
        } else if (generatedPassword) {
          message = "User created successfully with auto-generated password";
        }
        
        return successCreated(reply, responseData, message);
      } catch (error) {
        request.log.error(error);
        
        // Handle specific Prisma errors
        let errorMessage = "Failed to create user";
        let statusHandler = internalServerError;
        
        if (error.code === 'P2002') {
          // Unique constraint violation
          const field = error.meta?.target?.[0] || 'field';
          errorMessage = `User with this ${field} already exists`;
          statusHandler = conflictError;
        } else if (error.code === 'P2000') {
          // Value too long for column
          errorMessage = "One or more field values are too long";
          statusHandler = validationError;
        } else if (error.code === 'P2001') {
          // Record not found
          errorMessage = "Required reference not found";
          statusHandler = badRequestError;
        }
        
        // Create audit log for failed user creation
        try {
          await createUserAuditLog(fastify.prisma, {
            action: "USER_CREATED",
            targetUserId: null,
            userId: request.user?.id || null,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            details: {
              error: error.message,
              code: error.code || null,
              attemptedEmail: finalUserData?.email || null
            },
          });
        } catch (auditError) {
          request.log.error("Failed to create audit log:", auditError);
        }

        return statusHandler(reply, errorMessage, process.env.NODE_ENV === 'development' ? error.message : undefined);
      }
    }
  );

  // Get all users with pagination
  fastify.get(
    "/",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const {
          page = 1,
          pageSize = 10,
          search = "",
          sortBy = "createdAt",
          sortOrder = "desc",
          role,
          accountStatus,
          emailVerified,
          mobileVerified,
          claimed,
          createdAtStart,
          createdAtEnd,
          title,
        } = request.query;

        // Validate pagination parameters
        const pageNum = parseInt(page);
        const pageSizeNum = parseInt(pageSize);
        
        if (isNaN(pageNum) || pageNum < 1) {
          return badRequestError(reply, "Invalid page number");
        }
        
        if (isNaN(pageSizeNum) || pageSizeNum < 1 || pageSizeNum > 100) {
          return badRequestError(reply, "Invalid page size (must be between 1 and 100)");
        }

        const skip = (pageNum - 1) * pageSizeNum;

        // Validate sortBy parameter
        const validSortFields = ['createdAt', 'firstName', 'lastName', 'email', 'role', 'accountStatus'];
        if (!validSortFields.includes(sortBy)) {
          return badRequestError(reply, "Invalid sortBy field");
        }

        // Validate sortOrder parameter
        if (!['asc', 'desc'].includes(sortOrder)) {
          return badRequestError(reply, "Invalid sortOrder (must be 'asc' or 'desc')");
        }

        // Helper function to convert string boolean to actual boolean
        const parseBoolean = (value) => {
          if (value === undefined || value === null) return undefined;
          if (typeof value === 'boolean') return value;
          const str = String(value).toLowerCase();
          return str === 'true' || str === '1';
        };

        // Helper function to validate and parse date
        const parseDate = (dateString) => {
          if (!dateString) return null;
          const date = new Date(dateString);
          return isNaN(date.getTime()) ? null : date;
        };

        // Build where clause with proper type conversion
        const whereClause = {
          AND: [
            // Exclude soft-deleted users
            { deletedAt: null },
            // Search condition
            search
              ? {
                  OR: [
                    { firstName: { contains: search, mode: "insensitive" } },
                    { lastName: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                  ],
                }
              : {},
            // Role filter
            role ? { role } : {},
            // Status filters with proper boolean conversion
            accountStatus !== undefined ? { accountStatus: parseBoolean(accountStatus) } : {},
            emailVerified !== undefined ? { emailVerified: parseBoolean(emailVerified) } : {},
            mobileVerified !== undefined ? { mobileVerified: parseBoolean(mobileVerified) } : {},
            claimed !== undefined ? { claimed: parseBoolean(claimed) } : {},
            // Title filter
            title ? { title: { contains: title, mode: "insensitive" } } : {},
            // Date range filter with validation
            (() => {
              const startDate = parseDate(createdAtStart);
              const endDate = parseDate(createdAtEnd);
              
              if (startDate || endDate) {
                return {
                  createdAt: {
                    ...(startDate && { gte: startDate }),
                    ...(endDate && { lte: endDate }),
                  },
                };
              }
              return {};
            })(),
          ].filter((condition) => Object.keys(condition).length > 0),
        };

        // Remove AND if no conditions
        if (whereClause.AND.length === 0) {
          delete whereClause.AND;
        }

        const [users, total] = await Promise.all([
          fastify.prisma.user.findMany({
            where: whereClause,
            select: {
              id: true,
              firstName: true,
              lastName: true,
              joid: true,
              email: true,
              phone: true,
              title: true,
              avatar: true,
              role: true,
              accountStatus: true,
              emailVerified: true,
              mobileVerified: true,
              claimed: true,
              createdAt: true,
            },
            skip,
            take: pageSizeNum,
            orderBy: {
              [sortBy]: sortOrder,
            },
          }),
          fastify.prisma.user.count({ where: whereClause }),
        ]);
        
        return paginatedResponse(reply, {
          data: users,
          total,
          page: pageNum,
          pageSize: pageSizeNum,
          message: "Users retrieved successfully"
        });
      } catch (error) {
        request.log.error(error);
        return internalServerError(reply, "Failed to retrieve users");
      }
    }
  );

  // Get user by ID
  fastify.get(
    "/:id",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        const user = await fastify.prisma.user.findUnique({
          where: { id: parseInt(id) },
          include: {
            profile: true,
            organizationsAsMaintainer: true,
            organizationsAsCreator: true,
          },
        });

        if (!user) {
          return notFoundError(reply, "User not found");
        }

        return successWithData(reply, user, "User retrieved successfully");
      } catch (error) {
        request.log.error(error);
        return internalServerError(reply, "Failed to retrieve user", error.message);
      }
    }
  );

  // Update user
  fastify.put(
    "/:id",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        const updateData = request.body;

        // Create update object with only provided fields
        const dataToUpdate = {};

        if (updateData.firstName !== undefined)
          dataToUpdate.firstName = updateData.firstName;
        if (updateData.lastName !== undefined)
          dataToUpdate.lastName = updateData.lastName;
        if (updateData.email !== undefined)
          dataToUpdate.email = updateData.email;
        if (updateData.phone !== undefined)
          dataToUpdate.phone = updateData.phone;
        if (updateData.title !== undefined)
          dataToUpdate.title = updateData.title;
        if (updateData.avatar !== undefined)
          dataToUpdate.avatar = updateData.avatar;
        if (updateData.accountStatus !== undefined)
          dataToUpdate.accountStatus = updateData.accountStatus;
        if (updateData.lastLogin !== undefined)
          dataToUpdate.lastLogin = updateData.lastLogin;

        if (updateData.role !== undefined) dataToUpdate.role = updateData.role;
        if (updateData.emailVerified !== undefined)
          dataToUpdate.emailVerified = updateData.emailVerified;
        if (updateData.mobileVerified !== undefined)
          dataToUpdate.mobileVerified = updateData.mobileVerified;
        if (updateData.claimed !== undefined)
          dataToUpdate.claimed = updateData.claimed;

        const user = await fastify.prisma.user.update({
          where: { id: parseInt(id) },
          data: dataToUpdate,
        });

        return successUpdated(reply, user, "User updated successfully");
      } catch (error) {
        request.log.error(error);
        return internalServerError(reply, "Failed to update user", error.message);
      }
    }
  );

  // Delete user
  fastify.delete(
    "/:id",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        await fastify.prisma.user.delete({
          where: { id: parseInt(id) },
        });

        return successDeleted(reply, "User deleted successfully");
      } catch (error) {
        request.log.error(error);
        return internalServerError(reply, "Failed to delete user", error.message);
      }
    }
  );

 
  fastify.post(
    "/generate-temp-token",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      const { email } = request.body;

      try {
        // Find user by email
        const user = await fastify.prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            accountStatus: true,
            deletedAt: true,
            tempTokenAttempts: true,
            tempTokenLastAttempt: true,
          },
        });

        if (!user) {
          await createAuthAuditLog(fastify.prisma, {
            action: "TEMP_TOKEN_GENERATION",
            userId: null,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            failureReason: "User not found",
          });
          return notFoundError(reply, "User not found");
        }

        // Check if user account is active and not soft deleted
        if (!user.accountStatus || user.deletedAt) {
          await createAuthAuditLog(fastify.prisma, {
            action: "TEMP_TOKEN_GENERATION",
            userId: user.id,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            failureReason: "Account inactive or deleted",
          });
          return notFoundError(reply, "User not found");
        }

        // Check for rate limiting - max 3 attempts per 15 minutes
        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
        const currentAttempts = user.tempTokenAttempts || 0;
        const lastAttempt = user.tempTokenLastAttempt;

        if (
          lastAttempt &&
          lastAttempt > fifteenMinutesAgo &&
          currentAttempts >= 3
        ) {
          await createAuthAuditLog(fastify.prisma, {
            action: "TEMP_TOKEN_GENERATION",
            userId: user.id,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            failureReason: "Rate limit exceeded",
          });
          return forbiddenError(reply, "Too many attempts. Please try again later.");
        }

        // Generate OTP and temporary access token
        const otp = generateOtp(4);
        const tempAccessToken = crypto.randomUUID();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

        // Reset attempts if last attempt was more than 15 minutes ago
        const newAttempts =
          !lastAttempt || lastAttempt <= fifteenMinutesAgo
            ? 1
            : currentAttempts + 1;

        // Update user with temp login data
        await fastify.prisma.user.update({
          where: { id: user.id },
          data: {
            tempLoginToken: tempAccessToken,
            tempLoginOtp: otp,
            tempLoginExpiresAt: expiresAt,
            tempTokenAttempts: newAttempts,
            tempTokenLastAttempt: new Date(),
          },
        });

        // Send OTP email to user with admin access context
        try {
          await sendAdminTempLoginEmail(user.email, user.firstName, otp);
        } catch (emailError) {
          console.error("Failed to send admin temp login email:", emailError);
          // Clean up temp login data if email fails
          await fastify.prisma.user.update({
            where: { id: user.id },
            data: {
              tempLoginToken: null,
              tempLoginOtp: null,
              tempLoginExpiresAt: null,
            },
          });

          await createAuthAuditLog(fastify.prisma, {
            action: "TEMP_TOKEN_GENERATION",
            userId: user.id,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            failureReason: "Email delivery failed",
          });

          return internalServerError(reply, "Failed to send OTP. Please try again.");
        }

        // Create audit log for successful temp token generation
        await createAuthAuditLog(fastify.prisma, {
          action: "TEMP_TOKEN_GENERATION",
          userId: user.id,
          ipAddress: request.ip,
          userAgent: request.headers["user-agent"],
          success: true,
        });

        return successWithData(reply, {
          tempAccessToken,
          expiresAt: expiresAt.toISOString(),
        }, "OTP sent to your registered email address");
      } catch (err) {
        console.error("Generate temp token error:", err);
        return internalServerError(reply, "Internal Server Error");
      }
    }
  );

  // Login with temporary token endpoint
  fastify.post(
    "/login-with-temp-token",
    {},
    async (request, reply) => {
      const { tempAccessToken, otp } = request.body;

      try {
        // Find user with matching temp token
        const user = await fastify.prisma.user.findFirst({
          where: {
            tempLoginToken: tempAccessToken,
            tempLoginExpiresAt: { gt: new Date() },
          },
          include: {
            organizationsAsCreator: { select: { id: true } },
            organizationsAsMaintainer: { select: { id: true } },
            organizationMembers: { select: { orgId: true, permission: true } },
          },
        });

        if (!user) {
          await createAuthAuditLog(fastify.prisma, {
            action: "TEMP_TOKEN_LOGIN",
            userId: null,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            failureReason: "Invalid or expired temp token",
          });
          return unauthorizedError(reply, "Invalid or expired temporary token");
        }

        // Check if user account is still active
        if (!user.accountStatus || user.deletedAt) {
          await createAuthAuditLog(fastify.prisma, {
            action: "TEMP_TOKEN_LOGIN",
            userId: user.id,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            failureReason: "Account inactive or deleted",
          });
          return unauthorizedError(reply, "Account not accessible");
        }

        // Check OTP attempts limit
        const currentOtpAttempts = user.tempOtpAttempts || 0;
        if (currentOtpAttempts >= 3) {
          await createAuthAuditLog(fastify.prisma, {
            action: "TEMP_TOKEN_LOGIN",
            userId: user.id,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            failureReason: "Max OTP attempts exceeded",
          });
          return forbiddenError(reply, "Maximum OTP attempts exceeded");
        }

        // Verify OTP
        if (user.tempLoginOtp !== otp) {
          // Increment invalid attempts
          await fastify.prisma.user.update({
            where: { id: user.id },
            data: { tempOtpAttempts: { increment: 1 } },
          });

          await createAuthAuditLog(fastify.prisma, {
            action: "TEMP_TOKEN_LOGIN",
            userId: user.id,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            failureReason: "Invalid OTP",
          });
          return unauthorizedError(reply, "Invalid OTP");
        }

        // Find all active organizations
        const activeOrgs = user.organizationMembers.filter(
          (org) => org.permission
        );
        let currentOrg = user?.currentOrganizationId || 0;
        let updateData = {
          lastLogin: new Date(),
          claimed: true,
          // Clear temp login data
          tempLoginToken: null,
          tempLoginOtp: null,
          tempLoginExpiresAt: null,
          tempOtpAttempts: 0,
        };

        // Helper: find orgMember by orgId
        const findOrgMember = (orgId) =>
          user.organizationMembers.find((org) => org.orgId === orgId);

        // Handle organization logic (same as regular login)
        if (currentOrg) {
          const currentOrgMember = findOrgMember(currentOrg);
          if (!currentOrgMember || !currentOrgMember.permission) {
            currentOrg = activeOrgs.length > 0 ? activeOrgs[0].orgId : 0;
            updateData.currentOrganizationId = currentOrg;
          }
        } else {
          if (activeOrgs.length > 0) {
            currentOrg = activeOrgs[0].orgId;
          }
          updateData.currentOrganizationId = currentOrg;
        }

        // Update user data
        await fastify.prisma.user.update({
          where: { id: user.id },
          data: updateData,
        });

        // Generate JWT token with 15-minute expiry
        const tokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
        const token = fastify.jwt.sign(
          { id: user.id, email: user.email, tempLogin: true },
          { expiresIn: "15m" }
        );

        // Create audit log for successful temp login
        await createAuthAuditLog(fastify.prisma, {
          action: "TEMP_TOKEN_LOGIN",
          userId: user.id,
          ipAddress: request.ip,
          userAgent: request.headers["user-agent"],
          success: true,
        });

        // Get user with organization details
        const userWithOrgDetails = await getUserWithOrgDetails(fastify.prisma, user.id);
        userWithOrgDetails.currentOrganizationId = currentOrg;
        
        // Get organization context
        const orgContext = addOrgContext(userWithOrgDetails);

        // Format user response with organization context
        const userResponse = formatUserResponse(userWithOrgDetails, {
          includeAuth: true,
          token: token,
          message: "Temporary login successful",
          additionalData: {
            ...orgContext,
            expiresAt: tokenExpiresAt.toISOString()
          }
        });

        return successWithData(reply, userResponse, "Temporary login successful");
      } catch (err) {
        console.error("Temp token login error:", err);
        return internalServerError(reply, "Internal Server Error");
      }
    }
  );

  // Generate password for user
  fastify.post(
    "/:id/generate-password",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        const { passwordLength = 12 } = request.body;

        // Validate password length
        if (passwordLength < 8 || passwordLength > 50) {
          return validationError(reply, "Password length must be between 8 and 50 characters");
        }

        // Find the user
        const user = await fastify.prisma.user.findUnique({
          where: { id: parseInt(id) },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            accountStatus: true,
            deletedAt: true,
          },
        });

        if (!user) {
          return notFoundError(reply, "User not found");
        }

        // Check if user account is active and not soft deleted
        if (!user.accountStatus || user.deletedAt) {
          return forbiddenError(reply, "Cannot generate password for inactive or deleted user");
        }

        // Generate new secure password
        const newPassword = generateSecurePassword(passwordLength);
        
        // Hash the password
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

        // Update user's password in database
        await fastify.prisma.user.update({
          where: { id: parseInt(id) },
          data: {
            password: hashedPassword,
            isGeneratedPasswordByAdmin: true,
            updatedAt: new Date(),
          },
        });

        // Create audit log for password generation
        await createUserAuditLog(fastify.prisma, {
          action: "PASSWORD_GENERATED",
          targetUserId: user.id,
          userId: request.user.id,
          ipAddress: request.ip,
          userAgent: request.headers["user-agent"],
          success: true,
          details: {
            targetUserEmail: user.email,
            passwordLength: passwordLength
          },
        });

        // Send email notification to user
        try {
          await sendPasswordGeneratedEmail(user.email, user.firstName, newPassword);
        } catch (emailError) {
          console.error("Failed to send password generation email:", emailError);
          // Log the email failure but don't fail the entire operation
          await createUserAuditLog(fastify.prisma, {
            action: "PASSWORD_GENERATED_EMAIL_FAILED",
            targetUserId: user.id,
            userId: request.user.id,
            ipAddress: request.ip,
            userAgent: request.headers["user-agent"],
            success: false,
            details: {
              targetUserEmail: user.email,
              error: emailError.message
            },
          });
        }

        // Return success response with the generated password
        return successWithData(reply, {
          userId: user.id,
          email: user.email,
          generatedPassword: newPassword,
          passwordLength: passwordLength,
          emailSent: true
        }, "Password generated successfully and sent to user's email");

      } catch (error) {
        request.log.error(error);
        
        // Create audit log for failed password generation
        await createUserAuditLog(fastify.prisma, {
          action: "PASSWORD_GENERATED",
          targetUserId: request.params.id ? parseInt(request.params.id) : null,
          userId: request.user?.id || null,
          ipAddress: request.ip,
          userAgent: request.headers["user-agent"],
          success: false,
          details: {
            error: error.message
          },
        });

        return internalServerError(reply, "Failed to generate password", error.message);
      }
    }
  );
}

export default adminUserRoutes;
