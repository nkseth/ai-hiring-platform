import CreditManagementService from '../../services/billing/creditManagementService.js';

// Define CoreServiceEnum for API validation
const CoreServiceEnum = {
  JOB_POSTING: 'JOB_POSTING',
  ASSESSMENT: 'ASSESSMENT',
  SOURCING: 'SOURCING', 
  SCREENING: 'SCREENING',
  INTERVIEW: 'INTERVIEW',
  HIRING: 'HIRING',
  OFFER: 'OFFER',
  INTERVIEW_SCHEDULING: 'INTERVIEW_SCHEDULING',
  BACKGROUND_CHECK: 'BACKGROUND_CHECK',
  REFERENCE_CHECK: 'REFERENCE_CHECK',
  DOCUMENT_VERIFICATION: 'DOCUMENT_VERIFICATION',
  OFFER_MANAGEMENT: 'OFFER_MANAGEMENT'
};

/**
 * Credit Management Routes
 * API endpoints for managing organization credits
 */
async function creditRoutes(fastify, options) {
  
  // Initialize credit management service
  const creditService = new CreditManagementService(fastify.prisma);

  /**
   * POST /api/credits/consume
   * Consume credits for a service usage
   */
  fastify.post('/consume', {
    schema: {
      body: {
        type: 'object',
        required: ['serviceType', 'creditAmount', 'description'],
        properties: {
          serviceType: { 
            type: 'string',
            enum: Object.values(CoreServiceEnum),
            description: 'Type of service consuming credits (from CoreServiceEnum)'
          },
          creditAmount: { 
            type: 'number',
            minimum: 0.01,
            description: 'Amount of credits to consume'
          },
          description: { 
            type: 'string',
            description: 'Description of the credit consumption'
          },
          metadata: {
            type: 'object',
            description: 'Additional metadata for the consumption'
          }
        }
      }
    },
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
    ],
  }, async (request, reply) => {
    try {
      const { serviceType, creditAmount, description, metadata = {} } = request.body;
      const organizationId = request.user.currentOrganizationId;

      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      // First check if sufficient credits are available
      const availability = await creditService.checkCreditAvailability(
        organizationId,
        serviceType,
        creditAmount
      );

      if (!availability.hasCredits) {
        return reply.status(402).send({ // 402 Payment Required
          success: false,
          error: "Insufficient credits",
          data: {
            availableCredits: availability.availableCredits,
            requiredCredits: availability.requiredCredits,
            shortfall: availability.shortfall
          }
        });
      }

      // Consume the credits
      const result = await creditService.consumeCredits(
        organizationId,
        serviceType,
        creditAmount,
        description,
        {
          ...metadata,
          userId: request.user.id,
          userEmail: request.user.email,
          timestamp: new Date().toISOString()
        }
      );

      return reply.send({
        success: true,
        data: {
          creditConsumed: result.creditConsumed,
          remainingCredits: result.remainingCredits,
          serviceType,
          description
        }
      });

    } catch (error) {
      fastify.log.error('Error consuming credits:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to consume credits',
        details: error.message
      });
    }
  });

  /**
   * GET /api/credits/balance
   * Get organization credit balance
   */
  fastify.get('/balance', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          serviceType: {
            type: 'string',
            enum: Object.values(CoreServiceEnum),
            description: 'Filter by specific service type (from CoreServiceEnum)'
          }
        }
      }
    },
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
    ],
  }, async (request, reply) => {
    try {
      const { serviceType } = request.query;
      const organizationId = request.user.currentOrganizationId;

      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      const balance = await creditService.getCreditBalance(organizationId, serviceType);

      return reply.send({
        success: true,
        data: {
          organizationId,
          credits: balance
        }
      });

    } catch (error) {
      fastify.log.error('Error getting credit balance:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to get credit balance',
        details: error.message
      });
    }
  });

  /**
   * POST /api/credits/check
   * Check if organization has sufficient credits for a service
   */
  fastify.post('/check', {
    schema: {
      body: {
        type: 'object',
        required: ['serviceType', 'creditAmount'],
        properties: {
          serviceType: { 
            type: 'string',
            enum: Object.values(CoreServiceEnum),
            description: 'Type of service to check credits for (from CoreServiceEnum)'
          },
          creditAmount: { 
            type: 'number',
            minimum: 0.01,
            description: 'Amount of credits to check availability for'
          }
        }
      }
    },
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
    ],
  }, async (request, reply) => {
    try {
      const { serviceType, creditAmount } = request.body;
      const organizationId = request.user.currentOrganizationId;

      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      const availability = await creditService.checkCreditAvailability(
        organizationId,
        serviceType,
        creditAmount
      );

      return reply.send({
        success: true,
        data: availability
      });

    } catch (error) {
      fastify.log.error('Error checking credit availability:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to check credit availability',
        details: error.message
      });
    }
  });

  /**
   * GET /api/credits/history
   * Get credit transaction history
   */
  fastify.get('/history', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          limit: {
            type: 'integer',
            minimum: 1,
            maximum: 100,
            default: 50,
            description: 'Number of transactions to return'
          },
          offset: {
            type: 'integer',
            minimum: 0,
            default: 0,
            description: 'Number of transactions to skip'
          },
          serviceType: {
            type: 'string',
            enum: [...Object.values(CoreServiceEnum), 'ALL'],
            description: 'Filter by service type (from CoreServiceEnum or ALL)'
          },
          transactionType: {
            type: 'string',
            enum: ['CREDIT', 'DEBIT', 'RESET', 'CONSUMPTION'],
            description: 'Filter by transaction type'
          },
          startDate: {
            type: 'string',
            format: 'date',
            description: 'Filter transactions from this date'
          },
          endDate: {
            type: 'string',
            format: 'date',
            description: 'Filter transactions until this date'
          }
        }
      }
    },
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
    ],
  }, async (request, reply) => {
    try {
      const organizationId = request.user.currentOrganizationId;

      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      const history = await creditService.getCreditHistory(organizationId, request.query);

      return reply.send({
        success: true,
        data: history
      });

    } catch (error) {
      fastify.log.error('Error getting credit history:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to get credit history',
        details: error.message
      });
    }
  });

  /**
   * GET /api/credits/consumption-rates
   * Get default credit consumption rates for services
   */
  fastify.get('/consumption-rates', {
    preValidation: [
      fastify.authenticate,
    ],
  }, async (request, reply) => {
    try {
      const rates = await fastify.prisma.creditConsumptionRate.findMany({
        orderBy: { serviceName: 'asc' }
      });

      return reply.send({
        success: true,
        data: rates.map(rate => ({
          serviceName: rate.serviceName,
          credits: rate.credits,
          lastUpdated: rate.updatedAt
        }))
      });

    } catch (error) {
      fastify.log.error('Error getting consumption rates:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to get consumption rates',
        details: error.message
      });
    }
  });

  // ========== ADMIN ENDPOINTS ==========

  /**
   * POST /api/credits/admin/add
   * Admin endpoint to manually add credits to an organization
   */
  fastify.post('/admin/add', {
    schema: {
      body: {
        type: 'object',
        required: ['organizationId', 'serviceType', 'creditAmount', 'creditType', 'description'],
        properties: {
          organizationId: { 
            type: 'integer',
            description: 'Organization ID to add credits to'
          },
          serviceType: { 
            type: 'string',
            enum: Object.values(CoreServiceEnum),
            description: 'Type of service (from CoreServiceEnum)'
          },
          creditAmount: { 
            type: 'number',
            minimum: 0.01,
            description: 'Amount of credits to add'
          },
          creditType: {
            type: 'string',
            enum: ['subscription', 'booster'],
            description: 'Type of credits to add'
          },
          description: { 
            type: 'string',
            description: 'Description of the credit addition'
          }
        }
      }
    },
    preValidation: [
      fastify.authenticate,
      // Add admin role check here
    ],
  }, async (request, reply) => {
    try {
      const { organizationId, serviceType, creditAmount, creditType, description } = request.body;

      // Verify organization exists
      const organization = await fastify.prisma.organizations.findUnique({
        where: { id: organizationId },
        select: { id: true, name: true, orgId: true }
      });

      if (!organization) {
        return reply.status(404).send({
          success: false,
          error: 'Organization not found'
        });
      }

      // Add credits manually
      const result = await creditService.addCreditsToOrganization(
        organizationId,
        { [`${serviceType.toLowerCase()}_credits`]: creditAmount.toString() },
        null, // No subscription ID for manual additions
        creditType
      );

      // Log admin action
      await fastify.prisma.auditLog.create({
        data: {
          action: 'ADMIN_CREDIT_ADDITION',
          entity: 'ORGANIZATION',
          entityId: organizationId,
          userId: request.user.id,
          details: JSON.stringify({
            serviceType,
            creditAmount,
            creditType,
            description,
            adminUser: request.user.email
          }),
          timestamp: new Date(),
        },
      });

      return reply.send({
        success: true,
        data: {
          organizationId,
          organization: organization.name,
          serviceType,
          creditAmount,
          creditType,
          description
        }
      });

    } catch (error) {
      fastify.log.error('Error adding credits (admin):', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to add credits',
        details: error.message
      });
    }
  });

  /**
   * GET /api/credits/admin/organization/:orgId
   * Admin endpoint to get any organization's credit balance
   */
  fastify.get('/admin/organization/:orgId', {
    schema: {
      params: {
        type: 'object',
        required: ['orgId'],
        properties: {
          orgId: { 
            type: 'integer',
            description: 'Organization ID'
          }
        }
      }
    },
    preValidation: [
      fastify.authenticate,
      // Add admin role check here
    ],
  }, async (request, reply) => {
    try {
      const { orgId } = request.params;

      // Verify organization exists
      const organization = await fastify.prisma.organizations.findUnique({
        where: { id: parseInt(orgId) },
        select: { id: true, name: true, orgId: true, isPaid: true, paymentStatus: true }
      });

      if (!organization) {
        return reply.status(404).send({
          success: false,
          error: 'Organization not found'
        });
      }

      const balance = await creditService.getCreditBalance(parseInt(orgId));

      return reply.send({
        success: true,
        data: {
          organization,
          credits: balance
        }
      });

    } catch (error) {
      fastify.log.error('Error getting organization credits (admin):', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to get organization credits',
        details: error.message
      });
    }
  });

  /**
   * GET /api/credits/analytics
   * Get detailed credit usage analytics for the organization
   */
  fastify.get('/analytics', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          period: { 
            type: 'string',
            enum: ['last_7_days', 'last_30_days', 'current_month', 'last_month'],
            default: 'last_30_days'
          },
          serviceType: {
            type: 'string',
            enum: Object.values(CoreServiceEnum)
          },
          groupBy: {
            type: 'string',
            enum: ['day', 'week', 'month'],
            default: 'day'
          },
          includeComparisons: { type: 'boolean', default: true },
          includeProjections: { type: 'boolean', default: true }
        }
      }
    },
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
    ],
  }, async (request, reply) => {
    try {
      const organizationId = request.user.currentOrganizationId;
      const { 
        period = 'last_30_days',
        serviceType,
        groupBy = 'day',
        includeComparisons = true,
        includeProjections = true
      } = request.query;

      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      // Calculate date ranges
      const now = new Date();
      let startDate, endDate, comparisonStartDate, comparisonEndDate;

      switch (period) {
        case 'last_7_days':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          endDate = now;
          comparisonStartDate = new Date(startDate.getTime() - 7 * 24 * 60 * 60 * 1000);
          comparisonEndDate = startDate;
          break;
        case 'last_30_days':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          endDate = now;
          comparisonStartDate = new Date(startDate.getTime() - 30 * 24 * 60 * 60 * 1000);
          comparisonEndDate = startDate;
          break;
        case 'current_month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = now;
          comparisonStartDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          comparisonEndDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
          break;
        case 'last_month':
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
          comparisonStartDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);
          comparisonEndDate = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59);
          break;
        default:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          endDate = now;
          comparisonStartDate = new Date(startDate.getTime() - 30 * 24 * 60 * 60 * 1000);
          comparisonEndDate = startDate;
      }

      // Build where clause
      const whereClause = {
        organizationId,
        createdAt: { gte: startDate, lte: endDate }
      };
      
      if (serviceType) {
        whereClause.serviceType = serviceType.toUpperCase();
      }

      // Get current period transactions
      const transactions = await fastify.prisma.creditTransaction.findMany({
        where: whereClause,
        select: {
          id: true,
          serviceType: true,
          creditType: true,
          amount: true,
          transactionType: true,
          createdAt: true,
          metadata: true
        },
        orderBy: { createdAt: 'asc' }
      });

      // Get comparison period transactions if requested
      let comparisonTransactions = [];
      if (includeComparisons) {
        comparisonTransactions = await fastify.prisma.creditTransaction.findMany({
          where: {
            ...whereClause,
            createdAt: { gte: comparisonStartDate, lte: comparisonEndDate }
          },
          select: {
            serviceType: true,
            amount: true,
            transactionType: true,
            createdAt: true
          }
        });
      }

      // Group transactions by time period
      const groupedData = {};

      transactions.forEach(transaction => {
        const dateKey = transaction.createdAt.toISOString().split('T')[0]; // Simple day grouping
        if (!groupedData[dateKey]) {
          groupedData[dateKey] = {
            date: dateKey,
            byServiceType: {},
            byTransactionType: {},
            totalAmount: 0,
            transactionCount: 0
          };
        }

        const amount = parseFloat(transaction.amount);
        const serviceType = transaction.serviceType;
        const transactionType = transaction.transactionType;

        // Update totals
        groupedData[dateKey].totalAmount += Math.abs(amount);
        groupedData[dateKey].transactionCount += 1;

        // Update by service type
        if (!groupedData[dateKey].byServiceType[serviceType]) {
          groupedData[dateKey].byServiceType[serviceType] = { amount: 0, count: 0 };
        }
        groupedData[dateKey].byServiceType[serviceType].amount += Math.abs(amount);
        groupedData[dateKey].byServiceType[serviceType].count += 1;

        // Update by transaction type
        if (!groupedData[dateKey].byTransactionType[transactionType]) {
          groupedData[dateKey].byTransactionType[transactionType] = { amount: 0, count: 0 };
        }
        groupedData[dateKey].byTransactionType[transactionType].amount += amount;
        groupedData[dateKey].byTransactionType[transactionType].count += 1;
      });

      // Calculate summary statistics
      const totalConsumption = transactions
        .filter(t => t.transactionType === 'CONSUMED')
        .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0);

      const totalAdded = transactions
        .filter(t => t.transactionType === 'ADDED')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);

      // Calculate comparison metrics
      let comparison = null;
      if (includeComparisons && comparisonTransactions.length > 0) {
        const comparisonConsumption = comparisonTransactions
          .filter(t => t.transactionType === 'CONSUMED')
          .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0);

        comparison = {
          period: {
            current: { start: startDate, end: endDate, consumption: totalConsumption },
            previous: { start: comparisonStartDate, end: comparisonEndDate, consumption: comparisonConsumption }
          },
          percentageChange: comparisonConsumption > 0 ? 
            parseFloat((((totalConsumption - comparisonConsumption) / comparisonConsumption) * 100).toFixed(2)) : 0,
          absoluteChange: totalConsumption - comparisonConsumption,
          trend: totalConsumption > comparisonConsumption ? 'INCREASING' :
                totalConsumption < comparisonConsumption ? 'DECREASING' : 'STABLE'
        };
      }

      // Build response
      let response = {
        success: true,
        data: {
          period: {
            type: period,
            startDate,
            endDate,
            daysInPeriod: Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24))
          },
          summary: {
            totalConsumption: parseFloat(totalConsumption.toFixed(2)),
            totalAdded: parseFloat(totalAdded.toFixed(2)),
            netChange: parseFloat((totalAdded - totalConsumption).toFixed(2)),
            transactionCount: transactions.length,
            averageDaily: parseFloat((totalConsumption / Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24))).toFixed(2))
          },
          timeSeriesData: Object.values(groupedData).sort((a, b) => new Date(a.date) - new Date(b.date)),
          comparison,
          projections: null
        }
      };

      // Add projections if requested
      if (includeProjections && totalConsumption > 0) {
        const daysInPeriod = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
        const dailyAverage = totalConsumption / daysInPeriod;

        // Get current balance
        const currentBalance = await fastify.prisma.organizationCredit.findMany({
          where: { organizationId, ...(serviceType && { serviceType: serviceType.toUpperCase() }) }
        });

        const totalAvailable = currentBalance.reduce((sum, credit) => {
          return sum + parseFloat(credit.subscriptionCredits) + parseFloat(credit.boosterCredits) - parseFloat(credit.consumedCredits);
        }, 0);

        response.data.projections = {
          dailyAverageConsumption: parseFloat(dailyAverage.toFixed(2)),
          weeklyProjection: parseFloat((dailyAverage * 7).toFixed(2)),
          monthlyProjection: parseFloat((dailyAverage * 30).toFixed(2)),
          estimatedDaysRemaining: totalAvailable > 0 ? Math.floor(totalAvailable / dailyAverage) : 0,
          estimatedDepletionDate: totalAvailable > 0 ? 
            new Date(now.getTime() + Math.floor(totalAvailable / dailyAverage) * 24 * 60 * 60 * 1000) : null
        };
      }

      return reply.send(response);

    } catch (error) {
      fastify.log.error('Error fetching credit analytics:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch credit analytics',
        details: error.message
      });
    }
  });

}

export default creditRoutes;