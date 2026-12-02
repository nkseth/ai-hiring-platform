import fastifyMultipart from "@fastify/multipart";
import validator from "validator";
import { PaymentGatewayCustomerService } from "../../services/billing/paymentGatewayCustomerService.js";
import { getOrCreateDefaultCurrencyId } from "../../services/billing/defaultCurrencyService.js";
import { getRedisClient } from "../../services/database/redisService.js";
import { sendOrgVerificationSuccessEmail } from "../../services/communication/emails/triggers/orgVerificationSuccess.js";
import {
  successCreated,
  badRequestError,
  notFoundError,
  conflictError,
  internalServerError,
  paginatedResponse,
  successUpdated,
  successWithData
} from "../../services/utils/responseHandler.js";
import { RbacService } from "../../services/rbac/index.js";
import {
  createOrganizationSchema,
  deleteOrganizationSchema,
  getOrganizationByIdSchema,
  getOrganizationsSchema,
  updateOrganizationSchema,
  getVerificationRequestsSchema,
  updateVerificationStatusSchema,
  getVerificationRequestSchema,
  getVerificationStatsSchema,
  reviewDocumentSchema,
} from "./schema.js";


async function adminOrgRoutes(fastify, options) {
  // Get Redis client instance
  const redis = getRedisClient('sessions');
  // Cache invalidation helper for verification status
  async function invalidateVerificationStatusCache(organizationId) {
    try {
      const cacheKey = `verification-status:${organizationId}`;
      await redis.del(cacheKey);
      console.log(`[CACHE-INVALIDATION] Invalidated verification status cache for org ${organizationId}`);
    } catch (error) {
      console.error(`[CACHE-INVALIDATION] Failed to invalidate verification status cache for org ${organizationId}:`, error);
    }
  }

  // Add rate limiting if not already present (optional)
  // fastify.register(require('fastify-rate-limit'), { max: 100, timeWindow: '1 minute' });

  fastify.register(fastifyMultipart, {
    limits: { fileSize: 10000000 },
    addToBody: true,
  });

  // Initialize payment gateway customer service
  const paymentGatewayService = new PaymentGatewayCustomerService();

  // Get all organizations with pagination
  fastify.get(
    "/",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      fastify.log.info(
        { query: request.query },
        "AdminOrg: Get all organizations"
      );
      const {
        page = 1,
        pageSize = 10,
        search = "",
        industry,
        category,
        country,
      } = request.query;
      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const take = parseInt(pageSize);

      try {
        // Build where clause for search and filters
        let whereClause = {};

        // Add search conditions if search parameter is provided
        if (search) {
          whereClause.OR = [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { domain: { contains: search, mode: "insensitive" } },
          ];
        }

        // Add industry filter if provided
        if (industry) {
          whereClause.industry = industry;
        }

        // Add category filter if provided
        if (category) {
          whereClause.category = category;
        }

        if (country) {
          whereClause.country = country;
        }

        const [organizations, total] = await Promise.all([
          fastify.prisma.organizations.findMany({
            skip,
            take,
            where: whereClause,
            orderBy: {
              createdAt: "desc",
            },
            include: {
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
            },
          }),
          fastify.prisma.organizations.count({
            where: whereClause,
          }),
        ]);

        return paginatedResponse(reply, {
          data: organizations,
          total,
          page,
          pageSize,
          message: "Organizations retrieved successfully"
        });
      } catch (err) {
        fastify.log.error(err, "Failed to fetch organizations");
        return internalServerError(reply, "Failed to fetch organizations");
      }
    }
  );

  // Get organization by ID
  fastify.get(
    "/:id",
    {
      schema: getOrganizationByIdSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      fastify.log.info(
        { params: request.params },
        "AdminOrg: Get organization by ID"
      );
      const { id } = request.params;
      try {
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(id) },
          include: {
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
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                  },
                },
              },
            },
          },
        });

        if (!organization) {
          return notFoundError(reply, "Organization not found");
        }

        return successWithData(reply, organization, "Organization retrieved successfully");
      } catch (err) {
        fastify.log.error(err, "Failed to fetch organization");
        return internalServerError(reply, "Failed to fetch organization");
      }
    }
  );

  // Get organization analytics with billing details
  fastify.get(
    "/:id/analytics",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        const { period = '30d' } = request.query;

        // Check if organization exists
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(id) },
          select: {
            id: true,
            name: true,
            orgId: true,
            verified: true,
            isPaid: true,
            paymentStatus: true,
            subscriptionStatus: true,
            paymentGateway: true,
            paymentGatewayCustomerID: true,
            lastPaymentDate: true,
            createdAt: true
          }
        });

        if (!organization) {
          return notFoundError(reply, "Organization not found");
        }

        // Calculate date range for analytics
        const now = new Date();
        let startDate;
        
        switch (period) {
          case '7d':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case '30d':
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
          case '90d':
            startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            break;
          default:
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        }

        // Get billing subscription information
        const currentSubscription = await fastify.prisma.billingSubscription.findFirst({
          where: { 
            organizationId: Number(id),
            status: { in: ['ACTIVE', 'TRIAL'] }
          },
          orderBy: { createdAt: 'desc' }
        });

        // Get all billing transactions
        const [recentTransactions, totalTransactions] = await Promise.all([
          fastify.prisma.billingTransaction.findMany({
            where: { 
              organizationId: Number(id),
              createdAt: { gte: startDate }
            },
            orderBy: { createdAt: 'desc' },
            take: 10
          }),
          fastify.prisma.billingTransaction.count({
            where: { organizationId: Number(id) }
          })
        ]);

        // Get credit information
        const credits = await fastify.prisma.organizationCredit.findMany({
          where: { organizationId: Number(id) }
        });

        // Calculate credit summary
        const creditSummary = credits.reduce((acc, credit) => {
          const availableCredits = parseFloat(credit.subscriptionCredits) + 
                                 parseFloat(credit.boosterCredits) - 
                                 parseFloat(credit.consumedCredits);
          
          acc[credit.serviceType] = {
            subscriptionCredits: parseFloat(credit.subscriptionCredits),
            boosterCredits: parseFloat(credit.boosterCredits),
            consumedCredits: parseFloat(credit.consumedCredits),
            availableCredits: Math.max(0, availableCredits),
            lastUpdated: credit.lastUpdated
          };
          
          acc.totalAvailable = (acc.totalAvailable || 0) + Math.max(0, availableCredits);
          acc.totalConsumed = (acc.totalConsumed || 0) + parseFloat(credit.consumedCredits);
          acc.totalSubscription = (acc.totalSubscription || 0) + parseFloat(credit.subscriptionCredits);
          acc.totalBooster = (acc.totalBooster || 0) + parseFloat(credit.boosterCredits);
          
          return acc;
        }, { totalAvailable: 0, totalConsumed: 0, totalSubscription: 0, totalBooster: 0 });

        // Get credit transaction history
        const creditTransactions = await fastify.prisma.creditTransaction.findMany({
          where: { 
            organizationId: Number(id),
            createdAt: { gte: startDate }
          },
          orderBy: { createdAt: 'desc' },
          take: 20
        });

        // Calculate transaction statistics
        const transactionStats = recentTransactions.reduce((acc, transaction) => {
          const amount = parseFloat(transaction.amount);
          acc.totalAmount += amount;
          acc.statusCounts[transaction.status] = (acc.statusCounts[transaction.status] || 0) + 1;
          
          if (transaction.status === 'COMPLETED') {
            acc.successfulAmount += amount;
          }
          
          return acc;
        }, { 
          totalAmount: 0, 
          successfulAmount: 0, 
          statusCounts: {} 
        });

        // Get usage analytics by service type
        const usageAnalytics = await fastify.prisma.creditTransaction.groupBy({
          by: ['serviceType'],
          where: {
            organizationId: Number(id),
            transactionType: 'CONSUMPTION',
            createdAt: { gte: startDate }
          },
          _sum: {
            amount: true
          },
          _count: {
            id: true
          }
        });

        const analyticsData = {
          organization,
          billing: {
            subscription: currentSubscription,
            totalTransactions,
            transactionStats,
            recentTransactions: recentTransactions.slice(0, 5),
            paymentSummary: {
              totalPaid: transactionStats.successfulAmount,
              totalTransactions: recentTransactions.length,
              successRate: recentTransactions.length > 0 
                ? Math.round((transactionStats.statusCounts.COMPLETED || 0) / recentTransactions.length * 100) 
                : 0
            }
          },
          credits: {
            summary: creditSummary,
            byService: credits.map(credit => ({
              serviceType: credit.serviceType,
              subscriptionCredits: parseFloat(credit.subscriptionCredits),
              boosterCredits: parseFloat(credit.boosterCredits),
              consumedCredits: parseFloat(credit.consumedCredits),
              availableCredits: Math.max(0, 
                parseFloat(credit.subscriptionCredits) + 
                parseFloat(credit.boosterCredits) - 
                parseFloat(credit.consumedCredits)
              ),
              lastUpdated: credit.lastUpdated
            })),
            recentTransactions: creditTransactions.slice(0, 10)
          },
          usage: {
            byService: usageAnalytics.map(usage => ({
              serviceType: usage.serviceType,
              totalUsage: parseFloat(usage._sum.amount || 0),
              usageCount: usage._count.id
            })),
            period: period,
            dateRange: {
              start: startDate,
              end: now
            }
          }
        };

        return successWithData(reply, analyticsData, "Organization analytics retrieved successfully");

      } catch (error) {
        fastify.log.error(error, "Failed to get organization analytics");
        return internalServerError(reply, "Failed to get organization analytics");
      }
    }
  );

  // Add credits to organization services (stacks on top of existing credits)
  fastify.put(
    "/:id/credits/allocate",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        console.log("Credit allocation request:", request.params, request.body);
        const { id } = request.params;
        
        // Validate request body exists
        if (!request.body || typeof request.body !== 'object') {
          return badRequestError(reply, "Request body must be a valid JSON object");
        }
        
        const { ASSESSMENT, SOURCING, SCREENING, INTERVIEW } = request.body;
        
        // Validate organization exists
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(id) },
          select: { id: true, name: true, orgId: true }
        });

        if (!organization) {
          return notFoundError(reply, "Organization not found");
        }

        // Validate that at least one service type is provided
        const providedServices = { ASSESSMENT, SOURCING, SCREENING, INTERVIEW };
        const hasValidServices = Object.values(providedServices).some(service => service !== undefined && service !== null && service > 0);
        
        if (!hasValidServices) {
          return badRequestError(reply, "At least one service type (ASSESSMENT, SOURCING, SCREENING, INTERVIEW) must be provided with a positive credit amount");
        }

        const results = [];
        const errors = [];
        const allowedServiceTypes = ['ASSESSMENT', 'SOURCING', 'SCREENING', 'INTERVIEW'];

        // Process only the allowed service types
        for (const serviceType of allowedServiceTypes) {
          const creditsToAdd = providedServices[serviceType];
          
          // Skip if service type is not provided in request
          if (creditsToAdd === undefined || creditsToAdd === null) {
            continue;
          }

          try {
            // Validate credits to add
            const additionalCredits = parseFloat(creditsToAdd);
            if (isNaN(additionalCredits) || additionalCredits <= 0 || additionalCredits > 999999) {
              errors.push(`Invalid credits for ${serviceType}: must be a positive number less than 1,000,000`);
              continue;
            }

            // Get current credit record
            const existingCredit = await fastify.prisma.organizationCredit.findUnique({
              where: {
                organizationId_serviceType: {
                  organizationId: Number(id),
                  serviceType: serviceType
                }
              }
            });

            const currentSubscriptionCredits = existingCredit ? parseFloat(existingCredit.subscriptionCredits) : 0;
            const newSubscriptionCredits = currentSubscriptionCredits + additionalCredits;

            // Upsert credit record with added credits
            const updatedCredit = await fastify.prisma.organizationCredit.upsert({
              where: {
                organizationId_serviceType: {
                  organizationId: Number(id),
                  serviceType: serviceType
                }
              },
              update: {
                subscriptionCredits: newSubscriptionCredits,
                lastUpdated: new Date()
              },
              create: {
                organizationId: Number(id),
                serviceType: serviceType,
                subscriptionCredits: newSubscriptionCredits,
                boosterCredits: 0,
                consumedCredits: 0,
                lastUpdated: new Date()
              }
            });

            // Create credit transaction record for audit trail
            await fastify.prisma.creditTransaction.create({
              data: {
                organizationId: Number(id),
                serviceType: serviceType,
                creditType: 'subscription',
                amount: additionalCredits,
                transactionType: 'ADMIN_ALLOCATION',
                description: `Admin credit allocation for ${serviceType} (+${additionalCredits} credits)`,
                metadata: {
                  adminUserId: request.user.id,
                  adminEmail: request.user.email,
                  previousCredits: currentSubscriptionCredits,
                  addedCredits: additionalCredits,
                  newTotal: newSubscriptionCredits,
                  timestamp: new Date().toISOString()
                }
              }
            });

            const availableCredits = parseFloat(updatedCredit.subscriptionCredits) + 
                                   parseFloat(updatedCredit.boosterCredits) - 
                                   parseFloat(updatedCredit.consumedCredits);

            results.push({
              serviceType,
              previousCredits: currentSubscriptionCredits,
              addedCredits: additionalCredits,
              subscriptionCredits: parseFloat(updatedCredit.subscriptionCredits),
              boosterCredits: parseFloat(updatedCredit.boosterCredits),
              consumedCredits: parseFloat(updatedCredit.consumedCredits),
              availableCredits: Math.max(0, availableCredits),
              lastUpdated: updatedCredit.lastUpdated
            });

          } catch (error) {
            fastify.log.error(`Error adding credits for ${serviceType}:`, {
              error: error.message,
              stack: error.stack,
              serviceType,
              organizationId: Number(id),
              creditsToAdd
            });
            errors.push(`Failed to add credits to ${serviceType}: ${error.message}`);
          }
        }

     
          await fastify.prisma.auditLog.create({
            data: {
              userId: request.user.id,
              organizationId: Number(id),
              action: 'ADMIN_CREDIT_ALLOCATION',
              entityType: 'ORGANIZATION',
              entityId: String(id),
              status: 'SUCCESS',
              details: {
                organizationId: Number(id),
                organizationName: organization.name,
                requestBody: { ASSESSMENT, SOURCING, SCREENING, INTERVIEW },
                results,
                errors,
                adminUser: request.user.email,
                timestamp: new Date().toISOString()
              }
            }
          });
      

        const responseData = {
          organizationId: Number(id),
          organizationName: organization.name,
          results,
          summary: {
            totalUpdated: results.length,
            totalErrors: errors.length,
            totalAvailableCredits: results.reduce((sum, result) => sum + result.availableCredits, 0)
          }
        };

        if (errors.length > 0) {
          responseData.errors = errors;
        }

        return successUpdated(reply, responseData, 
          `Credits allocated successfully for ${results.length} service types`);

      } catch (error) {
        fastify.log.error(error, "Failed to allocate credits");
        return internalServerError(reply, "Failed to allocate credits");
      }
    }
  );

  // Create promotional subscription plan for organization
  fastify.post(
    "/:id/promotional-subscription",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        const { 
          planName = "Promotional Plan",
          duration = 30, // days
          gatewayType = "STRIPE",
          credits = {
            ASSESSMENT: 100,
            SOURCING: 50,
            SCREENING: 75,
            INTERVIEW: 25
          }
        } = request.body;

        // Validate organization exists
        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: Number(id) },
          select: { id: true, name: true, orgId: true, verified: true }
        });

        if (!organization) {
          return notFoundError(reply, "Organization not found");
        }

        // Check if organization already has an active subscription
        const existingSubscription = await fastify.prisma.billingSubscription.findFirst({
          where: { 
            organizationId: Number(id),
            status: { in: ['ACTIVE', 'TRIAL'] }
          }
        });

        if (existingSubscription) {
          return conflictError(reply, "Organization already has an active subscription");
        }

        const now = new Date();
        const periodEnd = new Date(now.getTime() + (duration * 24 * 60 * 60 * 1000));
        const gatewaySubscriptionId = `promo_${organization.orgId || organization.id}_${Date.now()}`;

        // Create billing subscription
        const subscription = await fastify.prisma.billingSubscription.create({
          data: {
            organizationId: Number(id),
            billingPlanId: `promotional_${planName.toLowerCase().replace(/\s+/g, '_')}`,
            gatewayType: gatewayType,
            gatewaySubscriptionId: gatewaySubscriptionId,
            status: 'ACTIVE',
            currentPeriodStart: now,
            currentPeriodEnd: periodEnd,
            cancelAtPeriodEnd: true, // Auto-cancel promotional subscriptions
            gatewayData: {
              type: 'promotional',
              planName: planName,
              duration: duration,
              autoGenerated: true,
              createdBy: request.user.id,
              createdByEmail: request.user.email
            }
          }
        });

        // Create billing transaction record
        const transaction = await fastify.prisma.billingTransaction.create({
          data: {
            organizationId: Number(id),
            billingPlanId: subscription.billingPlanId,
            amount: 0.00, // Promotional - no charge
            currency: 'USD',
            status: 'COMPLETED',
            gatewayType: gatewayType,
            gatewayTransactionId: `promo_txn_${Date.now()}`,
            gatewayData: {
              type: 'promotional',
              autoGenerated: true,
              adminUserId: request.user.id
            },
            invoiceId: `promo_inv_${organization.orgId || organization.id}_${Date.now()}`
          }
        });

        // Allocate promotional credits to all service types
        const creditResults = [];
        const allowedServiceTypes = ['ASSESSMENT', 'SOURCING', 'SCREENING', 'INTERVIEW'];

        for (const serviceType of allowedServiceTypes) {
          const creditAmount = credits[serviceType] || 0;
          
          if (creditAmount > 0) {
            // Get existing credits
            const existingCredit = await fastify.prisma.organizationCredit.findUnique({
              where: {
                organizationId_serviceType: {
                  organizationId: Number(id),
                  serviceType: serviceType
                }
              }
            });

            const currentCredits = existingCredit ? parseFloat(existingCredit.subscriptionCredits) : 0;
            const newTotalCredits = currentCredits + creditAmount;

            // Upsert credit record
            const updatedCredit = await fastify.prisma.organizationCredit.upsert({
              where: {
                organizationId_serviceType: {
                  organizationId: Number(id),
                  serviceType: serviceType
                }
              },
              update: {
                subscriptionCredits: newTotalCredits,
                subscriptionId: gatewaySubscriptionId,
                lastUpdated: new Date()
              },
              create: {
                organizationId: Number(id),
                serviceType: serviceType,
                subscriptionCredits: newTotalCredits,
                boosterCredits: 0,
                consumedCredits: 0,
                subscriptionId: gatewaySubscriptionId,
                lastUpdated: new Date()
              }
            });

            // Create credit transaction record
            await fastify.prisma.creditTransaction.create({
              data: {
                organizationId: Number(id),
                serviceType: serviceType,
                creditType: 'subscription',
                amount: creditAmount,
                transactionType: 'PROMOTIONAL_ALLOCATION',
                description: `Promotional subscription credits for ${serviceType}`,
                subscriptionId: gatewaySubscriptionId,
                metadata: {
                  adminUserId: request.user.id,
                  adminEmail: request.user.email,
                  subscriptionId: subscription.id,
                  planName: planName,
                  previousCredits: currentCredits,
                  addedCredits: creditAmount,
                  newTotal: newTotalCredits,
                  timestamp: new Date().toISOString()
                }
              }
            });

            const availableCredits = parseFloat(updatedCredit.subscriptionCredits) + 
                                   parseFloat(updatedCredit.boosterCredits) - 
                                   parseFloat(updatedCredit.consumedCredits);

            creditResults.push({
              serviceType,
              allocatedCredits: creditAmount,
              totalSubscriptionCredits: parseFloat(updatedCredit.subscriptionCredits),
              availableCredits: Math.max(0, availableCredits)
            });
          }
        }
      
          await fastify.prisma.auditLog.create({
            data: {
              userId: request.user.id,
              organizationId: Number(id),
              action: 'ADMIN_PROMOTIONAL_SUBSCRIPTION_CREATED',
              entityType: 'ORGANIZATION',
              entityId: String(id),
              status: 'SUCCESS',
              details: {
                organizationId: Number(id),
                organizationName: organization.name,
                subscriptionId: subscription.id,
                gatewaySubscriptionId: gatewaySubscriptionId,
                planName: planName,
                duration: duration,
                credits: credits,
                creditResults: creditResults,
                adminUser: request.user.email,
                timestamp: new Date().toISOString()
              }
            }
          }); 

        const responseData = {
          organizationId: Number(id),
          organizationName: organization.name,
          subscription: {
            id: subscription.id,
            planName: planName,
            gatewaySubscriptionId: gatewaySubscriptionId,
            status: subscription.status,
            currentPeriodStart: subscription.currentPeriodStart,
            currentPeriodEnd: subscription.currentPeriodEnd,
            duration: duration
          },
          transaction: {
            id: transaction.id,
            amount: parseFloat(transaction.amount),
            currency: transaction.currency,
            status: transaction.status,
            invoiceId: transaction.invoiceId
          },
          credits: creditResults,
          summary: {
            totalCreditsAllocated: creditResults.reduce((sum, result) => sum + result.allocatedCredits, 0),
            servicesUpdated: creditResults.length,
            subscriptionActive: true,
            expiresAt: periodEnd
          }
        };

        return successCreated(reply, responseData, "Promotional subscription created and activated successfully");

      } catch (error) {
        fastify.log.error(error, "Failed to create promotional subscription");
        return internalServerError(reply, "Failed to create promotional subscription");
      }
    }
  );

  // Create organization
  fastify.post(
    "/",
    {
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      fastify.log.info({ body: request.body }, "AdminOrg: Create organization");
      const { name, domain, category, industry, country, timezone, creatorId, currencyId } = request.body;
      const paymentGateway = "STRIPE";

 
      // if (!validator.isFQDN(domain, { require_tld: true })) {
      //   return badRequestError(reply, "Invalid domain");
      // }
      if (!name || !category || !industry || !country) {
        return badRequestError(reply, "Missing required fields");
      }

      try {
        // Resolve currency: validate provided one, or fall back to USD
        let resolvedCurrencyId = currencyId || null;
        if (currencyId) {
          const currencyExists = await fastify.prisma.currencyRates.findUnique({
            where: { currencyId: currencyId, isActive: true },
          });
          if (!currencyExists) {
            return reply.status(400).send({ error: "Invalid or inactive currency selected." });
          }
          resolvedCurrencyId = currencyId;
        } else {
          // Default to USD - created on demand so it is never null
          resolvedCurrencyId = await getOrCreateDefaultCurrencyId(fastify.prisma);
        }

        const organization = await fastify.prisma.organizations.create({
          data: {
            name,
            domain,
            category,
            industry,
            country,
            timezone: timezone || null, // Save timezone if provided from UI
            maintainerId: creatorId,
            verified: true,
            currencyId: resolvedCurrencyId,
            paymentGateway: paymentGateway || "STRIPE",
            createdBy: creatorId,
            members: {
              create: {
                userId: creatorId,
                permission: true,
              },
            },
          },
        });

        const user = await fastify.prisma.user.findUnique({
          where: { id: creatorId },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        });

        if (!user) {
          return notFoundError(reply, "User not found");
        }

          // Update user's current organization
          await fastify.prisma.user.update({
            where: { id: creatorId },
            data: { currentOrganizationId: organization.id },
          });

        // Create Codex Organization
        const orgData = {
          organization_name: organization.name,
          full_name: `${organization.name} - hireflow.example.com`,
          email: `${organization.name.replace(/\s+/g, '').toLowerCase()}@hireflow.example.com`,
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
            fastify.log.error({
              status: codexResponse.status,
              statusText: codexResponse.statusText,
              error: errorText,
            }, "Codex organization creation failed");
          } else {
            codexData = await codexResponse.json();
          }
        } catch (codexError) {
          fastify.log.error(codexError, "Error calling Codex API");
          // Continue execution even if Codex API fails
        }

        if (codexData && codexData.organization_id) {
          await fastify.prisma.organizations.update({
            where: { id: organization.id },
            data: { codexOrgId: codexData.organization_id },
          });
        }

        // Assign Creator RBAC role to the org's creator
        try {
          const rbacService = new RbacService(fastify.prisma);
          await rbacService.assignCreatorRole(creatorId, organization.id);
        } catch (rbacErr) {
          fastify.log.error(rbacErr, '[RBAC] Failed to assign Creator role on admin org creation');
          // Non-blocking: legacy fallback will still work
        }

        fastify.log.info({ orgId: organization.id }, "Organization created");
        return successCreated(reply, organization, "Organization created successfully");
      } catch (err) {
        fastify.log.error(err, "Failed to create organization");
        if (err.code === "P2002") {
          return conflictError(reply, "Organization with this name, email, or domain already exists");
        }
        return internalServerError(reply, "Failed to create organization");
      }
    }
  );

  // Update organization
  fastify.put(
    "/:id",
    {
      schema: updateOrganizationSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      fastify.log.info(
        { params: request.params, body: request.body },
        "AdminOrg: Update organization"
      );
      const { id } = request.params;
      const updateData = { ...request.body };
      // Input validation for updatable fields
      if (updateData.email && !validator.isEmail(updateData.email)) {
        return reply.status(400).send({ error: "Invalid email address" });
      }
      if (
        updateData.domain &&
        !validator.isFQDN(updateData.domain, { require_tld: true })
      ) {
        return reply.status(400).send({ error: "Invalid domain" });
      }
      try {
        // Check if organization exists
        const existingOrg = await fastify.prisma.organizations.findUnique({
          where: { id: Number(id) },
        });

        if (!existingOrg) {
          return reply.status(404).send({ error: "Organization not found" });
        }

        // If maintainerId is being updated, check if the user exists
        if (updateData.maintainerId) {
          const maintainer = await fastify.prisma.user.findUnique({
            where: { id: updateData.maintainerId },
          });

          if (!maintainer) {
            return reply.status(400).send({ error: "Maintainer not found" });
          }

          // Check if the user is already a member, if not add them
          const isMember = await fastify.prisma.organizationMember.findFirst({
            where: {
              orgId: Number(id),
              userId: updateData.maintainerId,
            },
          });

          if (!isMember) {
            await fastify.prisma.organizationMember.create({
              data: {
                orgId: Number(id),
                userId: updateData.maintainerId,
                permission: true,
              },
            });
          }
        }

        const organization = await fastify.prisma.organizations.update({
          where: { id: Number(id) },
          data: updateData,
        });

        fastify.log.info({ orgId: organization.id }, "Organization updated");
        return reply.send(organization);
      } catch (err) {
        fastify.log.error(err, "Failed to update organization");
        if (err.code === "P2002") {
          return reply.status(400).send({
            error:
              "Organization with this name, email, or domain already exists",
          });
        }
        return reply
          .status(500)
          .send({ error: "Failed to update organization" });
      }
    }
  );

  // Delete organization
  fastify.delete(
    "/:id",
    {
      schema: deleteOrganizationSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      fastify.log.info(
        { params: request.params },
        "AdminOrg: Delete organization"
      );
      const { id } = request.params;
      try {
        // Check if organization exists
        const existingOrg = await fastify.prisma.organizations.findUnique({
          where: { id: Number(id) },
        });

        if (!existingOrg) {
          return reply.status(404).send({ error: "Organization not found" });
        }

        // Check for active jobs
        const activeJobs = await fastify.prisma.jobs.findFirst({
          where: {
            organizationId: Number(id),
            stage: { in: ["PUBLISHED", "DRAFT"] },
          },
        });

        if (activeJobs) {
          return reply.status(400).send({
            error:
              "Active Jobs exist in the organization. Please delete those to remove the organization.",
          });
        }

        // Delete organization
        await fastify.prisma.organizations.delete({
          where: { id: Number(id) },
        });

        fastify.log.info({ orgId: id }, "Organization deleted");
        return reply.send({ message: "Organization deleted successfully" });
      } catch (err) {
        fastify.log.error(err, "Failed to delete organization");
        if (err.code === "P2003") {
          return reply.status(400).send({
            error:
              "Cannot delete organization with related records. Please remove related data first.",
          });
        }
        return reply
          .status(500)
          .send({ error: "Failed to delete organization" });
      }
    }
  );

  // Get All Verification Requests (Admin Only)
  fastify.get(
    "/verification-requests",
    {
      schema: getVerificationRequestsSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        fastify.log.info(
          { query: request.query },
          "AdminOrg: Get all verification requests"
        );

        const {
          page = 1,
          pageSize = 10,
          search = "",
          status = "ALL",
          category,
          industry,
          country,
        } = request.query;

        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        // Build where clause for filters
        let whereClause = {};
        let organizationWhere = {};

        // Add status filter
        if (status !== "ALL") {
          whereClause.status = status;
        }

        // Add search conditions for organization details
        if (search) {
          organizationWhere.OR = [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { domain: { contains: search, mode: "insensitive" } },
          ];
        }

        // Add category filter
        if (category) {
          organizationWhere.category = category;
        }

        // Add industry filter
        if (industry) {
          organizationWhere.industry = industry;
        }

        // Add country filter
        if (country) {
          organizationWhere.country = country;
        }

        // If we have organization filters, add them to the main where clause
        if (Object.keys(organizationWhere).length > 0) {
          whereClause.organization = organizationWhere;
        }

        const [verificationRequests, total] = await Promise.all([
          fastify.prisma.organizationVerificationRequest.findMany({
            skip,
            take,
            where: whereClause,
            orderBy: {
              submittedAt: "desc",
            },
            include: {
              organization: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  domain: true,
                  category: true,
                  industry: true,
                  country: true,
                  verified: true,
                  creator: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true,
                    },
                  },
                  maintainer: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true,
                    },
                  },
                },
              },
              currency: {
                select: {
                  currency: true,
                  defaultRate: true,
                },
              },
              reviewer: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              documentReviews: {
                select: {
                  id: true,
                  documentName: true,
                  status: true,
                  reviewedAt: true,
                },
              },
            },
          }),
          fastify.prisma.organizationVerificationRequest.count({
            where: whereClause,
          }),
        ]);

        // Add document review statistics to each request
        const enrichedRequests = await Promise.all(
          verificationRequests.map(async (request) => {
            // Get required documents for this organization's country to calculate proper totals
            const requiredDocuments = await fastify.prisma.countryRequiredDocument.findMany({
              where: {
                country: request.organization.country,
                isActive: true,
              },
            });

            // Calculate submitted document stats
            const submittedDocStats = request.documentReviews.reduce((acc, review) => {
              acc[review.status] = (acc[review.status] || 0) + 1;
              return acc;
            }, {});

            // Calculate complete document stats including not submitted
            const totalRequiredDocs = requiredDocuments.length;
            const submittedDocs = request.documentReviews.length;
            const notSubmittedDocs = Math.max(0, totalRequiredDocs - submittedDocs);

            return {
              ...request,
              documentStats: {
                total: totalRequiredDocs, // Total required documents for this country
                submitted: submittedDocs,
                approved: submittedDocStats.APPROVED || 0,
                rejected: submittedDocStats.REJECTED || 0,
                pending: submittedDocStats.PENDING || 0,
                notSubmitted: notSubmittedDocs,
              },
            };
          })
        );

        return reply.send({
          verificationRequests: enrichedRequests,
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          totalPages: Math.ceil(total / parseInt(pageSize)),
        });
      } catch (error) {
        fastify.log.error(error, "Failed to fetch verification requests");
        return reply.status(500).send({
          error: "Failed to fetch verification requests",
        });
      }
    }
  );

fastify.get(
    "/verification-requests/:id",
    {
      schema: getVerificationRequestSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;

        const verificationRequest =
          await fastify.prisma.organizationVerificationRequest.findUnique({
            where: { id: parseInt(id) },
            include: {
              organization: {
                include: {
                  creator: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true,
                    },
                  },
                  maintainer: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true,
                    },
                  },
                },
              },
              currency: {
                select: {
                  currencyId: true,
                  currency: true,
                  defaultRate: true,
                },
              },
              reviewer: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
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
                  reviewer: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true,
                    },
                  },
                },
                orderBy: {
                  createdAt: "asc",
                },
              },
            },
          });

        if (!verificationRequest) {
          return reply.status(404).send({
            error: "Verification request not found",
          });
        }

        // Get required documents for the organization's country
        const requiredDocuments =
          await fastify.prisma.countryRequiredDocument.findMany({
            where: {
              country: verificationRequest.organization.country,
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

        // Get available currencies
        const availableCurrencies = await fastify.prisma.currencyRates.findMany(
          {
            where: { isActive: true },
            select: {
              currencyId: true,
              currency: true,
              defaultRate: true,
            },
            orderBy: { currency: "asc" },
          }
        );

        // Group document reviews by document name for easier lookup
        const documentReviewsByName = new Map();
        verificationRequest.documentReviews.forEach((review) => {
          if (!documentReviewsByName.has(review.documentName)) {
            documentReviewsByName.set(review.documentName, []);
          }
          documentReviewsByName.get(review.documentName).push(review);
        });

        // Enrich required documents with submission information
        const enrichedRequiredDocuments = requiredDocuments.map((doc) => {
          const submissions = documentReviewsByName.get(doc.name) || [];

          // Sort submissions by creation date (newest first) BEFORE getting the latest
          const sortedSubmissions = [...submissions].sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
          );

          const latestSubmission =
            sortedSubmissions.length > 0 ? sortedSubmissions[0] : null;

          return {
            ...doc,
            status: latestSubmission
              ? latestSubmission.status
              : "NOT_SUBMITTED",
            latestSubmission: latestSubmission
              ? {
                  id: latestSubmission.id,
                  status: latestSubmission.status,
                  rejectionReason: latestSubmission.rejectionReason,
                  reviewedAt: latestSubmission.reviewedAt,
                  submittedAt: latestSubmission.createdAt,
                  attachment: latestSubmission.attachment,
                  reviewer: latestSubmission.reviewer,
                }
              : null,
            allSubmissions: sortedSubmissions.map((submission) => ({
              id: submission.id,
              status: submission.status,
              rejectionReason: submission.rejectionReason,
              reviewedAt: submission.reviewedAt,
              submittedAt: submission.createdAt,
              attachment: submission.attachment,
              reviewer: submission.reviewer,
            })),
            submissionCount: submissions.length,
          };
        });

        // Find any submitted documents that don't match required documents
        const submittedDocumentNames = new Set(
          verificationRequest.documentReviews.map(
            (review) => review.documentName
          )
        );
        const requiredDocumentNames = new Set(
          requiredDocuments.map((doc) => doc.name)
        );

        const extraSubmittedDocuments = Array.from(submittedDocumentNames)
          .filter((name) => !requiredDocumentNames.has(name))
          .map((name) => {
            const submissions = documentReviewsByName.get(name) || [];
            const latestSubmission = submissions.sort(
              (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            )[0];

            return {
              name,
              status: latestSubmission.status,
              latestSubmission: {
                id: latestSubmission.id,
                status: latestSubmission.status,
                rejectionReason: latestSubmission.rejectionReason,
                reviewedAt: latestSubmission.reviewedAt,
                submittedAt: latestSubmission.createdAt,
                attachment: latestSubmission.attachment,
                reviewer: latestSubmission.reviewer,
              },
              allSubmissions: submissions.map((submission) => ({
                id: submission.id,
                status: submission.status,
                rejectionReason: submission.rejectionReason,
                reviewedAt: submission.reviewedAt,
                submittedAt: submission.createdAt,
                attachment: submission.attachment,
                reviewer: submission.reviewer,
              })),
              submissionCount: submissions.length,
              isRequired: false,
              description: "Additional document submitted by organization",
            };
          });

        // Calculate document review statistics
        const documentStats = verificationRequest.documentReviews.reduce(
          (acc, review) => {
            acc[review.status] = (acc[review.status] || 0) + 1;
            return acc;
          },
          {}
        );

        // Calculate progress statistics
        const requiredDocumentStats = {
          total: requiredDocuments.length,
          required: requiredDocuments.filter((doc) => doc.isRequired).length,
          optional: requiredDocuments.filter((doc) => !doc.isRequired).length,
          submitted: enrichedRequiredDocuments.filter(
            (doc) => doc.latestSubmission
          ).length,
          approved: enrichedRequiredDocuments.filter(
            (doc) => doc.status === "APPROVED"
          ).length,
          rejected: enrichedRequiredDocuments.filter(
            (doc) => doc.status === "REJECTED"
          ).length,
          pending: enrichedRequiredDocuments.filter(
            (doc) => doc.status === "PENDING"
          ).length,
          notSubmitted: enrichedRequiredDocuments.filter(
            (doc) => !doc.latestSubmission
          ).length,
        };

        const requiredSubmitted = enrichedRequiredDocuments.filter(
          (doc) => doc.isRequired && doc.latestSubmission
        ).length;
        const requiredApproved = enrichedRequiredDocuments.filter(
          (doc) => doc.isRequired && doc.status === "APPROVED"
        ).length;
        const requiredCount = requiredDocuments.filter(
          (doc) => doc.isRequired
        ).length;

        const allDocumentsReviewed =
          verificationRequest.documentReviews.length > 0 &&
          verificationRequest.documentReviews.every(
            (review) => review.status !== "PENDING"
          );

        const allRequiredDocumentsSubmitted =
          requiredSubmitted === requiredCount;
        const allRequiredDocumentsApproved = requiredApproved === requiredCount;

        const canApproveRequest =
          allRequiredDocumentsApproved && allDocumentsReviewed;

        // Determine review status and next action
        let reviewStatus = "INCOMPLETE";
        let nextAction = "Waiting for organization to submit missing documents";

        if (allRequiredDocumentsSubmitted) {
          if (allDocumentsReviewed) {
            if (allRequiredDocumentsApproved) {
              reviewStatus = "READY_FOR_APPROVAL";
              nextAction =
                "All required documents approved - ready to approve organization";
            } else {
              reviewStatus = "REQUIRES_RESUBMISSION";
              nextAction =
                "Some documents rejected - organization needs to resubmit";
            }
          } else {
            reviewStatus = "UNDER_REVIEW";
            nextAction = "Documents submitted - review pending documents";
          }
        }

        return reply.send({
          verificationRequest,
          requiredDocuments: enrichedRequiredDocuments,
          extraSubmittedDocuments,
          availableCurrencies,
          documentStats: {
            total: requiredDocuments.length, // Total required documents for this country
            submitted: verificationRequest.documentReviews.length,
            approved: documentStats.APPROVED || 0,
            rejected: documentStats.REJECTED || 0,
            pending: documentStats.PENDING || 0,
            notSubmitted: requiredDocuments.length - verificationRequest.documentReviews.length,
          },
          requiredDocumentStats,
          reviewStatus,
          nextAction,
          canApproveRequest,
          allDocumentsReviewed,
          allRequiredDocumentsSubmitted,
          allRequiredDocumentsApproved,
        });
      } catch (error) {
        fastify.log.error(
          error,
          "Failed to fetch verification request details"
        );
        return reply.status(500).send({
          error: "Failed to fetch verification request details",
          message: error.message,
        });
      }
    }
  );

  // Review Individual Document (Admin Only)
  fastify.put(
    "/verification-requests/:id/documents/:documentId/review",
    {
      schema: reviewDocumentSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id, documentId } = request.params;
        const { status, rejectionReason } = request.body;
        const reviewerId = request.user.id;

        fastify.log.info(
          {
            verificationId: id,
            documentId,
            status,
            reviewerId,
          },
          "AdminOrg: Review document"
        );

        // Validate rejection reason if status is REJECTED
        if (status === "REJECTED" && !rejectionReason) {
          return reply.status(400).send({
            error: "Rejection reason is required when rejecting a document",
          });
        }

        // Check if verification request exists
        const verificationRequest =
          await fastify.prisma.organizationVerificationRequest.findUnique({
            where: { id: parseInt(id) },
            select: { id: true, organizationId: true },
          });

        if (!verificationRequest) {
          return reply.status(404).send({
            error: "Verification request not found",
          });
        }

        // Check if document review exists
        const documentReview = await fastify.prisma.documentReview.findUnique({
          where: { id: parseInt(documentId) },
          include: {
            verificationRequest: {
              select: { id: true, organizationId: true },
            },
          },
        });

        if (!documentReview) {
          return reply.status(404).send({
            error: "Document review not found",
          });
        }

        // Verify the document belongs to the correct verification request
        if (documentReview.verificationRequestId !== parseInt(id)) {
          return reply.status(400).send({
            error: "Document does not belong to this verification request",
          });
        }

        // Update document review
        const updatedDocumentReview =
          await fastify.prisma.documentReview.update({
            where: { id: parseInt(documentId) },
            data: {
              status,
              rejectionReason: status === "REJECTED" ? rejectionReason : null,
              reviewedAt: new Date(),
              reviewedBy: reviewerId,
            },
            include: {
              attachment: {
                select: {
                  id: true,
                  attachmentName: true,
                  attachmentPath: true,
                  attachmentSize: true,
                  contentType: true,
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
          });

        // Check if all documents are now reviewed
        const allDocumentReviews = await fastify.prisma.documentReview.findMany(
          {
            where: { verificationRequestId: parseInt(id) },
            select: {
              status: true,
              documentName: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" }, // Most recent first
          }
        );

        // Group by document type and get only the latest review for each type
        const latestReviewsByType = {};
        allDocumentReviews.forEach((review) => {
          if (!latestReviewsByType[review.documentName]) {
            latestReviewsByType[review.documentName] = review;
          }
        });

        // Check status based on latest reviews only
        const latestReviews = Object.values(latestReviewsByType);
        const allReviewed = latestReviews.every(
          (review) => review.status !== "PENDING"
        );
        const hasRejected = latestReviews.some(
          (review) => review.status === "REJECTED"
        );

        // Update verification request status based on document review results
        if (allReviewed) {
          const newStatus = hasRejected ? "REJECTED" : "UNDER_REVIEW";

          await fastify.prisma.organizationVerificationRequest.update({
            where: { id: parseInt(id) },
            data: {
              status: newStatus,
              rejectionReason: hasRejected
                ? "One or more documents were rejected"
                : null,
            },
          });
        }

        fastify.log.info(
          {
            verificationId: parseInt(id),
            documentId: parseInt(documentId),
            documentName: documentReview.documentName,
            status,
            reviewedBy: reviewerId,
            allReviewed,
            hasRejected,
          },
          "Document review completed"
        );

        // Invalidate verification status cache since document review status changed
        await invalidateVerificationStatusCache(verificationRequest.organizationId);

        return reply.send({
          message: `Document ${status.toLowerCase()} successfully`,
          documentReview: updatedDocumentReview,
          allDocumentsReviewed: allReviewed,
          canApproveRequest: allReviewed && !hasRejected,
        });
      } catch (error) {
        fastify.log.error(error, "Failed to review document");
        return reply.status(500).send({
          error: "Failed to review document",
        });
      }
    }
  );

  // Update Verification Request Status (Admin Only) - Updated
  fastify.put(
    "/verification-requests/:id/status",
    {
      schema: updateVerificationStatusSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        const { status, rejectionReason, currencyId, paymentGateway } = request.body;
        const reviewerId = request.user.id;

        fastify.log.info(
          {
            verificationId: id,
            status,
            reviewerId,
            currencyId,
            paymentGateway,
          },
          "AdminOrg: Update verification request status"
        );

        // Find the verification request
        const verificationRequest =
          await fastify.prisma.organizationVerificationRequest.findUnique({
            where: { id: parseInt(id) },
            include: {
              organization: true,
              documentReviews: {
                select: {
                  status: true,
                  documentName: true,
                  createdAt: true,
                },
                orderBy: {
                  createdAt: "desc",
                },
              },
            },
          });

        if (!verificationRequest) {
          return reply.status(404).send({
            error: "Verification request not found",
          });
        }

        // Check if request is in the correct state for final approval
        if (status === "APPROVED") {
          // Group documents by type and get only the latest for each
          const latestReviewsByType = {};
          verificationRequest.documentReviews.forEach((review) => {
            if (
              !latestReviewsByType[review.documentName] ||
              new Date(review.createdAt) >
                new Date(latestReviewsByType[review.documentName].createdAt)
            ) {
              latestReviewsByType[review.documentName] = review;
            }
          });

          // Check if all latest documents are approved
          const latestReviews = Object.values(latestReviewsByType);
          const allDocumentsApproved =
            latestReviews.length > 0 &&
            latestReviews.every((review) => review.status === "APPROVED");

          if (!allDocumentsApproved) {
            return reply.status(400).send({
              error:
                "Cannot approve verification request until all documents are approved",
            });
          }

          // Get required documents for the organization's country
          const requiredDocuments =
            await fastify.prisma.countryRequiredDocument.findMany({
              where: {
                country: verificationRequest.organization.country,
                isActive: true,
                isRequired: true,
              },
              select: {
                name: true,
              },
            });

          // Check if all required documents have approved submissions
          const requiredDocNames = new Set(
            requiredDocuments.map((doc) => doc.name)
          );
          const approvedDocNames = new Set(
            Object.entries(latestReviewsByType)
              .filter(([_, review]) => review.status === "APPROVED")
              .map(([docName, _]) => docName)
          );

          const allRequiredDocsApproved = Array.from(requiredDocNames).every(
            (docName) => approvedDocNames.has(docName)
          );

          if (!allRequiredDocsApproved) {
            return reply.status(400).send({
              error:
                "All required documents must be approved before approving the verification request",
            });
          }

          if (!currencyId) {
            return reply.status(400).send({
              error: "Currency selection is required when approving a request",
            });
          }


          const currencyExists = await fastify.prisma.currencyRates.findUnique({
            where: { currencyId: currencyId, isActive: true },
          });

          if (!currencyExists) {
            return reply.status(400).send({
              error: "Invalid or inactive currency selected.",
            });
          }
        }

        // Validate rejection reason if status is REJECTED
        if (status === "REJECTED" && !rejectionReason) {
          return reply.status(400).send({
            error: "Rejection reason is required when rejecting a request",
          });
        }

        const updatedRequest = await fastify.prisma.$transaction(
          async (prisma) => {
            // Update verification request
            const updated = await prisma.organizationVerificationRequest.update(
              {
                where: { id: parseInt(id) },
                data: {
                  status,
                  rejectionReason:
                    status === "REJECTED" ? rejectionReason : null,
                  currencyId: status === "APPROVED" ? currencyId : null,
                  reviewedAt: new Date(),
                  reviewedBy: reviewerId,
                },
              }
            );

            let customerCreated = false;
            let paymentGatewayCustomerID = null;

            // If approved, update organization verification status, currency, and create payment gateway customer
            if (status === "APPROVED") {
              // Create customer in the selected payment gateway
              const customerResult = await paymentGatewayService.createCustomer(
                paymentGateway,
                {
                  name: verificationRequest.organization.name,
                  email: verificationRequest.organization.email,
                  domain: verificationRequest.organization.domain,
                  country: verificationRequest.organization.country,
                  countryCode: verificationRequest.organization.countryCode,
                }
              );

              if (customerResult.success) {
                customerCreated = true;
                paymentGatewayCustomerID = customerResult.customerId;
                
                fastify.log.info(
                  {
                    organizationId: verificationRequest.organizationId,
                    paymentGateway,
                    customerId: paymentGatewayCustomerID,
                  },
                  "Payment gateway customer created successfully"
                );
              } else {
                fastify.log.warn(
                  {
                    organizationId: verificationRequest.organizationId,
                    paymentGateway,
                    error: customerResult.error,
                  },
                  "Failed to create payment gateway customer, proceeding without customer ID"
                );
              }

              // Update organization with verification status, currency, and payment gateway details
              await prisma.organizations.update({
                where: { id: verificationRequest.organizationId },
                data: {
                  verified: true,
                  currencyId: currencyId,
                  paymentGateway: paymentGateway,
                  paymentGatewayCustomerID: paymentGatewayCustomerID,
                },
              });
            }

            return { ...updated, customerCreated, paymentGatewayCustomerID };
          }
        );

        fastify.log.info(
          {
            verificationId: parseInt(id),
            organizationId: verificationRequest.organizationId,
            status,
            reviewedBy: reviewerId,
            currencyId: status === "APPROVED" ? currencyId : null,
            paymentGateway: status === "APPROVED" ? paymentGateway : null,
            customerCreated: status === "APPROVED" ? updatedRequest.customerCreated : false,
            paymentGatewayCustomerID: status === "APPROVED" ? updatedRequest.paymentGatewayCustomerID : null,
          },
          "Verification request status updated"
        );

        // Invalidate verification status cache since verification status changed
        await invalidateVerificationStatusCache(verificationRequest.organizationId);

        // Send verification success email if approved (non-blocking)
        if (status === "APPROVED") {
          // Get organization creator/maintainer details for email
          const orgWithCreator = await fastify.prisma.organizations.findUnique({
            where: { id: verificationRequest.organizationId },
            include: {
              creator: {
                select: {
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          });

          if (orgWithCreator) {
            const adminUser = orgWithCreator.creator;
            if (adminUser) {
              sendOrgVerificationSuccessEmail(adminUser.email, {
                organizationName: verificationRequest.organization.name,
                adminName: `${adminUser.firstName} ${adminUser.lastName}`,
              }).catch(error => {
                fastify.log.error(error, "Failed to send organization verification success email");
              });
            }
          }
        }

        return reply.send({
          message: `Verification request ${status.toLowerCase()} successfully`,
          verificationRequest: {
            id: parseInt(id),
            status,
            reviewedAt: new Date(),
            currencyId: status === "APPROVED" ? currencyId : null,
            paymentGateway: status === "APPROVED" ? paymentGateway : null,
            customerCreated: status === "APPROVED" ? updatedRequest.customerCreated : false,
          },
        });
      } catch (error) {
        fastify.log.error(
          error,
          "Failed to update verification request status"
        );
        return reply.status(500).send({
          error: "Failed to update verification request status",
        });
      }
    }
  );

  // Get Available Payment Gateways (Admin Only)
  fastify.get(
    "/payment-gateways",
    {
      schema: {
        response: {
          200: {
            type: "object",
            properties: {
              availableGateways: {
                type: "array",
                items: {
                  type: "string",
                  enum: ["STRIPE", "RAZORPAY", "PAYPAL", "BANK_TRANSFER"]
                }
              }
            }
          }
        },
        description: "Get available payment gateways for organization verification (Admin only)",
        tags: ["adminOrg"],
        summary: "Get Available Payment Gateways",
        security: [{ bearerAuth: [] }],
      },
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const availableGateways = paymentGatewayService.getAvailableGateways();
        
        fastify.log.info(
          { availableGateways },
          "AdminOrg: Get available payment gateways"
        );

        return reply.send({
          availableGateways
        });
      } catch (error) {
        fastify.log.error(error, "Failed to get available payment gateways");
        return reply.status(500).send({
          error: "Failed to get available payment gateways",
        });
      }
    }
  );

  // Get Organization Billing Details (Admin Only)
  fastify.get(
    "/:id/billing",
    {
      schema: {
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" }
          }
        },
        response: {
          200: {
            type: "object",
            properties: {
              organization: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  name: { type: "string" },
                  email: { type: "string" },
                  paymentGateway: { 
                    type: ["string", "null"],
                    enum: ["STRIPE", "RAZORPAY", "PAYPAL", "BANK_TRANSFER", null]
                  },
                  paymentGatewayCustomerID: { type: ["string", "null"] },
                  verified: { type: "boolean" }
                }
              },
              customerDetails: { type: ["object", "null"] }
            }
          },
          404: {
            type: "object",
            properties: {
              error: { type: "string" }
            }
          }
        },
        description: "Get organization billing and payment gateway details (Admin only)",
        tags: ["adminOrg"],
        summary: "Get Organization Billing Details",
        security: [{ bearerAuth: [] }],
      },
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { id } = request.params;

        const organization = await fastify.prisma.organizations.findUnique({
          where: { id: parseInt(id) },
          select: {
            id: true,
            name: true,
            email: true,
            paymentGateway: true,
            paymentGatewayCustomerID: true,
            verified: true,
          }
        });

        if (!organization) {
          return reply.status(404).send({
            error: "Organization not found"
          });
        }

        let customerDetails = null;
        
        // If organization has a payment gateway customer, fetch details
        if (organization.paymentGateway && organization.paymentGatewayCustomerID) {
          const customerResult = await paymentGatewayService.getCustomer(
            organization.paymentGateway,
            organization.paymentGatewayCustomerID
          );
          
          if (customerResult.success) {
            customerDetails = customerResult.customer;
          } else {
            fastify.log.warn(
              {
                organizationId: organization.id,
                paymentGateway: organization.paymentGateway,
                customerId: organization.paymentGatewayCustomerID,
                error: customerResult.error
              },
              "Failed to fetch customer details from payment gateway"
            );
          }
        }

        return reply.send({
          organization,
          customerDetails
        });
      } catch (error) {
        fastify.log.error(error, "Failed to get organization billing details");
        return reply.status(500).send({
          error: "Failed to get organization billing details",
        });
      }
    }
  );

  // Get verification statistics (Admin Only)
  fastify.get(
    "/verification-requests/stats",
    {
      schema: getVerificationStatsSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { timeframe = "30d" } = request.query;

        let dateFilter = {};
        const now = new Date();

        switch (timeframe) {
          case "7d":
            dateFilter = {
              gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
            };
            break;
          case "30d":
            dateFilter = {
              gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
            };
            break;
          case "90d":
            dateFilter = {
              gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000),
            };
            break;
          default:
            dateFilter = {
              gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
            };
        }

        const [
          totalRequests,
          pendingRequests,
          approvedRequests,
          rejectedRequests,
          recentRequests,
          countryStats,
        ] = await Promise.all([
          // Total requests
          fastify.prisma.organizationVerificationRequest.count(),

          // Pending requests
          fastify.prisma.organizationVerificationRequest.count({
            where: { status: "PENDING" },
          }),

          // Approved requests
          fastify.prisma.organizationVerificationRequest.count({
            where: { status: "APPROVED" },
          }),

          // Rejected requests
          fastify.prisma.organizationVerificationRequest.count({
            where: { status: "REJECTED" },
          }),

          // Recent requests (within timeframe)
          fastify.prisma.organizationVerificationRequest.count({
            where: { submittedAt: dateFilter },
          }),

          // Requests by country
          fastify.prisma.organizationVerificationRequest
            .groupBy({
              by: ["organizationId"],
              _count: { id: true },
              where: { submittedAt: dateFilter },
            })
            .then(async (results) => {
              // Get organization countries for the grouped results
              const orgIds = results.map((r) => r.organizationId);
              const orgs = await fastify.prisma.organizations.findMany({
                where: { id: { in: orgIds } },
                select: { id: true, country: true },
              });

              const countryMap = new Map();
              results.forEach((result) => {
                const org = orgs.find((o) => o.id === result.organizationId);
                if (org) {
                  const count = countryMap.get(org.country) || 0;
                  countryMap.set(org.country, count + result._count.id);
                }
              });

              return Array.from(countryMap.entries()).map(
                ([country, count]) => ({
                  country: country,
                  count,
                })
              );
            }),
        ]);

        return reply.send({
          summary: {
            total: totalRequests,
            pending: pendingRequests,
            approved: approvedRequests,
            rejected: rejectedRequests,
            recent: recentRequests,
            approvalRate:
              totalRequests > 0
                ? ((approvedRequests / totalRequests) * 100).toFixed(2)
                : 0,
          },
          countryStats,
          timeframe,
        });
      } catch (error) {
        fastify.log.error(error, "Failed to fetch verification statistics");
        return reply.status(500).send({
          error: "Failed to fetch verification statistics",
        });
      }
    }
  );
}

export default adminOrgRoutes;
