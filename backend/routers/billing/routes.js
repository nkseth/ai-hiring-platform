import gatewayBillingService from '../../services/billing/gatewayBillingService.js';
import { getWebhookHandler } from "../../services/billing/webhookHandlers.js";
import creditRoutes from './creditRoutes.js';

/**
 * Billing Routes
 * Routes for billing plans and checkout sessions
 */
async function billingRoutes(fastify, options) {

   fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    request.rawBody = body;
    try {
      const json = JSON.parse(body);
      done(null, json);
    } catch (err) {
      done(err, undefined);
    }
  });

  fastify.register(creditRoutes, { prefix: '/credits' });


  fastify.get('/plans/stripe', async (request, reply) => {
    try {
      const plans = await gatewayBillingService.getStripePlans();

      return reply.send({
        success: true,
        plans: plans || []
      });

    } catch (error) {
      console.error('Error fetching Stripe plans:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch Stripe plans',
        details: error.message
      });
    }
  });
  
  fastify.post("/webhook/stripe", {
    schema: {
      body: {
        type: 'object'
      }
    }
  }, async (request, reply) => {
    try {
      const signature = request.headers['stripe-signature'];
      const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
      
      if (!signature) {
        return reply.status(400).send({ error: 'Missing stripe-signature header' });
      }
      
      if (!endpointSecret) {
        fastify.log.warn('STRIPE_WEBHOOK_SECRET not configured');
        return reply.status(400).send({ error: 'Webhook secret not configured' });
      }

      let event;
      
      try {
        // Get raw body for signature verification (set by custom content parser)
        const rawBody = request.rawBody;
        
        if (!rawBody) {
          throw new Error('Raw body not available for signature verification');
        }
        
        // Verify webhook signature
        const stripe = (await import('stripe')).default;
        const stripeClient = new stripe(process.env.STRIPE_SECRET_KEY);
        
        event = stripeClient.webhooks.constructEvent(
          rawBody,
          signature,
          endpointSecret
        );
      } catch (err) {
        fastify.log.error('Webhook signature verification failed:', err.message);
        return reply.status(400).send({ error: 'Invalid signature' });
      }

      fastify.log.info(`Received Stripe webhook: ${event.type} (${event.id})`);

      // Idempotency: Stripe retries webhooks on timeout/non-2xx, which would
      // otherwise double-process events (double credit grants, duplicate
      // transaction rows). Record the event id before handling; if it's
      // already recorded, this is a retry - skip re-processing.
      try {
        await fastify.prisma.webhookEvent.create({
          data: {
            provider: 'STRIPE',
            dedupKey: event.id,
            payload: event,
          },
        });
      } catch (dedupError) {
        if (dedupError.code === 'P2002') {
          fastify.log.info(`Duplicate Stripe webhook ${event.id}, skipping`);
          return reply.send({ received: true, duplicate: true });
        }
        throw dedupError;
      }

      // Get the appropriate handler for this event type
      const handler = getWebhookHandler(event.type);

      // Execute the handler
      await handler(fastify, event);

      // Return a response to acknowledge receipt of the event
      return reply.send({ received: true });
      
    } catch (error) {
      fastify.log.error('Error processing Stripe webhook:', error);
      return reply.status(500).send({ error: 'Webhook processing failed' });
    }
  });

  fastify.post('/checkout/session', {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('billing', 'write'),
    ],
  }, async (request, reply) => {
    try {
      const { 
        priceId, 
        successUrl, 
        cancelUrl, 
        customerEmail, 
        mode = 'subscription',
        quantity = 1,
        metadata = {}
      } = request.body;

      const organizationId = request.user.currentOrganizationId;
      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      // Add organization context to metadata
      const sessionMetadata = {
        ...metadata,
        organizationId: organizationId.toString(),
        userId: request.user.id.toString(),
        createdBy: request.user.email || 'unknown'
      };

      const sessionData = {
        priceId,
        successUrl,
        cancelUrl,
        customerEmail: customerEmail || request.user.email,
        mode,
        quantity,
        metadata: sessionMetadata
      };

      const session = await gatewayBillingService.createStripeCheckoutSession(sessionData);

      return reply.send({
        success: true,
        data: {
          sessionId: session.id,
          url: session.url,
          sessionData: {
            id: session.id,
            mode: session.mode,
            status: session.status,
            customerEmail: session.customer_email,
            amountTotal: session.amount_total,
            currency: session.currency,
            createdAt: new Date(session.created * 1000),
            expiresAt: new Date(session.expires_at * 1000)
          }
        }
      });

    } catch (error) {
      console.error('Error creating Stripe checkout session:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to create checkout session',
        details: error.message
      });
    }
  });

  fastify.post('/checkout/session/:sessionId/expire', {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('billing', 'write'),
    ],
  }, async (request, reply) => {
    try {
      const { sessionId } = request.params;

      const session = await gatewayBillingService.expireStripeCheckoutSession(sessionId);

      return reply.send({
        success: true,
        data: {
          sessionId: session.id,
          status: session.status,
          expiredAt: new Date(session.created * 1000)
        }
      });

    } catch (error) {
      console.error('Error expiring Stripe checkout session:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to expire checkout session',
        details: error.message
      });
    }
  });

  /**
   * GET /api/billing/subscription/current
   * Get current subscription details for the organization
   */
  fastify.get('/subscription/current', {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('billing', 'read'),
    ],
  }, async (request, reply) => {
    try {
      const organizationId = request.user.currentOrganizationId;
      const { includeCredits = true, includeTransactions = false, includeStripeDetails = false } = request.query;

      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      // Get current subscription from database
      const subscription = await fastify.prisma.billingSubscription.findFirst({
        where: { 
          organizationId,
          status: { in: ['ACTIVE', 'TRIAL'] }
        },
        orderBy: { createdAt: 'desc' },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              email: true,
              paymentGatewayCustomerID: true,
              paymentStatus: true,
              isPaid: true,
              lastPaymentDate: true
            }
          }
        }
      });

      let response = {
        success: true,
        data: {
          hasActiveSubscription: !!subscription,
          subscription: null,
          organization: null,
          credits: null,
          transactions: null,
          stripeDetails: null
        }
      };

      if (subscription) {
        // Basic subscription data
        response.data.subscription = {
          id: subscription.id,
          billingPlanId: subscription.billingPlanId,
          gatewayType: subscription.gatewayType,
          gatewaySubscriptionId: subscription.gatewaySubscriptionId,
          status: subscription.status,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
          cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
          cancelledAt: subscription.cancelledAt,
          createdAt: subscription.createdAt,
          updatedAt: subscription.updatedAt
        };

        response.data.organization = subscription.organization;

        // Include credit information if requested
        if (includeCredits) {
          const credits = await fastify.prisma.organizationCredit.findMany({
            where: { organizationId }
          });

          const creditSummary = credits.reduce((acc, credit) => {
            const availableCredits = parseFloat(credit.subscriptionCredits) + parseFloat(credit.boosterCredits) - parseFloat(credit.consumedCredits);
            
            acc[credit.serviceType] = {
              subscriptionCredits: parseFloat(credit.subscriptionCredits),
              boosterCredits: parseFloat(credit.boosterCredits),
              consumedCredits: parseFloat(credit.consumedCredits),
              availableCredits: Math.max(0, availableCredits),
              subscriptionId: credit.subscriptionId,
              lastUpdated: credit.lastUpdated
            };
            
            acc.totalAvailable = (acc.totalAvailable || 0) + Math.max(0, availableCredits);
            acc.totalConsumed = (acc.totalConsumed || 0) + parseFloat(credit.consumedCredits);
            acc.totalSubscription = (acc.totalSubscription || 0) + parseFloat(credit.subscriptionCredits);
            acc.totalBooster = (acc.totalBooster || 0) + parseFloat(credit.boosterCredits);
            
            return acc;
          }, {});

          response.data.credits = creditSummary;
        }

        // Include recent transactions if requested
        if (includeTransactions) {
          const transactions = await fastify.prisma.billingTransaction.findMany({
            where: { organizationId },
            orderBy: { createdAt: 'desc' },
            take: 10,
            select: {
              id: true,
              amount: true,
              currency: true,
              status: true,
              gatewayType: true,
              gatewayTransactionId: true,
              billingPlanId: true,
              failureReason: true,
              createdAt: true
            }
          });

          response.data.transactions = transactions;
        }

        // Include detailed Stripe information if requested
        if (includeStripeDetails && subscription.gatewayType === 'STRIPE') {
          try {
            const stripeSubscription = await gatewayBillingService.getStripeService().subscriptions.retrieve(
              subscription.gatewaySubscriptionId,
              {
                expand: ['latest_invoice', 'default_payment_method', 'items.data.price.product']
              }
            );

            response.data.stripeDetails = {
              id: stripeSubscription.id,
              status: stripeSubscription.status,
              cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
              currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
              currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
              trialStart: stripeSubscription.trial_start ? new Date(stripeSubscription.trial_start * 1000) : null,
              trialEnd: stripeSubscription.trial_end ? new Date(stripeSubscription.trial_end * 1000) : null,
              customer: stripeSubscription.customer,
              defaultPaymentMethod: stripeSubscription.default_payment_method,
              latestInvoice: stripeSubscription.latest_invoice,
              items: stripeSubscription.items.data.map(item => ({
                id: item.id,
                priceId: item.price.id,
                productId: item.price.product?.id,
                productName: item.price.product?.name,
                unitAmount: item.price.unit_amount,
                currency: item.price.currency,
                interval: item.price.recurring?.interval,
                intervalCount: item.price.recurring?.interval_count,
                quantity: item.quantity
              })),
              metadata: stripeSubscription.metadata
            };
          } catch (stripeError) {
            console.error('Error fetching Stripe subscription details:', stripeError);
            response.data.stripeDetails = { error: 'Failed to fetch Stripe details' };
          }
        }
      }

      return reply.send(response);

    } catch (error) {
      console.error('Error fetching current subscription:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch subscription details',
        details: error.message
      });
    }
  });

  /**
   * DELETE /api/billing/subscription
   * Cancel the organization's active subscription
   */
  fastify.delete('/subscription', {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('billing', 'write'),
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

      const subscription = await fastify.prisma.billingSubscription.findFirst({
        where: {
          organizationId,
          status: { in: ['ACTIVE', 'TRIAL'] }
        },
        orderBy: { createdAt: 'desc' }
      });

      if (!subscription) {
        return reply.status(404).send({
          success: false,
          error: 'No active subscription found to cancel'
        });
      }

      const { cancelAtPeriodEnd = true } = request.body || {};

      if (subscription.gatewayType === 'STRIPE') {
        await gatewayBillingService.cancelStripeSubscription(subscription.gatewaySubscriptionId, cancelAtPeriodEnd);
      } else if (subscription.gatewayType === 'RAZORPAY') {
        await gatewayBillingService.cancelRazorpaySubscription(subscription.gatewaySubscriptionId, cancelAtPeriodEnd);
      } else {
        return reply.status(400).send({
          success: false,
          error: `Unsupported gateway type: ${subscription.gatewayType}`
        });
      }

      const updated = await fastify.prisma.billingSubscription.update({
        where: { id: subscription.id },
        data: {
          cancelAtPeriodEnd,
          status: cancelAtPeriodEnd ? subscription.status : 'CANCELLED',
          cancelledAt: cancelAtPeriodEnd ? subscription.cancelledAt : new Date()
        }
      });

      return reply.send({
        success: true,
        data: { subscription: updated }
      });

    } catch (error) {
      console.error('Error cancelling subscription:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to cancel subscription',
        details: error.message
      });
    }
  });

  /**
   * GET /api/billing/consumption/status
   * Get detailed consumption status and statistics for the organization
   */
  fastify.get('/consumption/status', {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('billing', 'read'),
    ],
  }, async (request, reply) => {
    try {
      const organizationId = request.user.currentOrganizationId;
      const { 
        period = 'current_month', 
        serviceType, 
        includeRates = true, 
        includeTransactions = true,
        includeProjections = true 
      } = request.query;

      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      // Calculate date ranges based on period
      const now = new Date();
      let startDate, endDate;

      switch (period) {
        case 'current_month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
          break;
        case 'last_month':
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
          break;
        case 'last_30_days':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          endDate = now;
          break;
        case 'last_7_days':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          endDate = now;
          break;
        case 'current_period':
          // Get current subscription period
          const subscription = await fastify.prisma.billingSubscription.findFirst({
            where: { 
              organizationId,
              status: { in: ['ACTIVE', 'TRIAL'] }
            },
            orderBy: { createdAt: 'desc' }
          });
          
          if (subscription) {
            startDate = subscription.currentPeriodStart;
            endDate = subscription.currentPeriodEnd;
          } else {
            // Fallback to current month if no subscription
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
          }
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      }

      // Build where clause for service type filter
      const whereClause = { organizationId };
      if (serviceType) {
        whereClause.serviceType = serviceType;
      }

      // Get current credit status
      const credits = await fastify.prisma.organizationCredit.findMany({
        where: whereClause
      });

      // Get consumption transactions for the period
      const transactionWhere = {
        organizationId,
        transactionType: 'CONSUMED',
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      };

      if (serviceType) {
        transactionWhere.serviceType = serviceType;
      }

      const consumptionTransactions = await fastify.prisma.creditTransaction.findMany({
        where: transactionWhere,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          serviceType: true,
          amount: true,
          description: true,
          metadata: true,
          createdAt: true
        }
      });

      // Calculate consumption statistics
      const consumptionStats = consumptionTransactions.reduce((acc, transaction) => {
        const service = transaction.serviceType;
        const amount = parseFloat(transaction.amount);
        
        if (!acc[service]) {
          acc[service] = {
            totalConsumed: 0,
            transactionCount: 0,
            averagePerTransaction: 0,
            lastConsumption: null
          };
        }
        
        acc[service].totalConsumed += amount;
        acc[service].transactionCount += 1;
        acc[service].averagePerTransaction = acc[service].totalConsumed / acc[service].transactionCount;
        
        if (!acc[service].lastConsumption || transaction.createdAt > acc[service].lastConsumption) {
          acc[service].lastConsumption = transaction.createdAt;
        }
        
        // Aggregate totals
        acc.totalConsumed = (acc.totalConsumed || 0) + amount;
        acc.totalTransactions = (acc.totalTransactions || 0) + 1;
        
        return acc;
      }, {});

      // Calculate overall averages
      if (consumptionStats.totalConsumed && consumptionStats.totalTransactions) {
        consumptionStats.overallAverage = consumptionStats.totalConsumed / consumptionStats.totalTransactions;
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
          currentCredits: credits.reduce((acc, credit) => {
            const available = parseFloat(credit.subscriptionCredits) + parseFloat(credit.boosterCredits) - parseFloat(credit.consumedCredits);
            acc[credit.serviceType] = {
              subscriptionCredits: parseFloat(credit.subscriptionCredits),
              boosterCredits: parseFloat(credit.boosterCredits),
              consumedCredits: parseFloat(credit.consumedCredits),
              availableCredits: Math.max(0, available),
              subscriptionId: credit.subscriptionId,
              lastUpdated: credit.lastUpdated
            };
            return acc;
          }, {}),
          consumptionStats,
          rates: null,
          recentTransactions: null,
          projections: null
        }
      };

      // Include consumption rates if requested
      if (includeRates) {
        const rateWhere = {};
        if (serviceType) {
          rateWhere.serviceName = serviceType;
        }

        const rates = await fastify.prisma.creditConsumptionRate.findMany({
          where: rateWhere,
          select: {
            id: true,
            serviceName: true,
            credits: true,
            createdAt: true,
            updatedAt: true
          }
        });

        response.data.rates = rates.reduce((acc, rate) => {
          if (!acc[rate.serviceName]) {
            acc[rate.serviceName] = [];
          }
          acc[rate.serviceName].push({
            credits: parseFloat(rate.credits),
            lastUpdated: rate.updatedAt
          });
          return acc;
        }, {});
      }

      // Include recent transactions if requested
      if (includeTransactions) {
        response.data.recentTransactions = consumptionTransactions.slice(0, 20);
      }

      // Include projections if requested
      if (includeProjections) {
        const projections = {};
        
        for (const [service, stats] of Object.entries(consumptionStats)) {
          if (service.startsWith('total') || service === 'overallAverage') continue;
          
          const credit = credits.find(c => c.serviceType === service);
          if (credit && stats.totalConsumed > 0) {
            const availableCredits = parseFloat(credit.subscriptionCredits) + parseFloat(credit.boosterCredits) - parseFloat(credit.consumedCredits);
            const dailyAverage = stats.totalConsumed / response.data.period.daysInPeriod;
            const daysRemaining = availableCredits > 0 ? Math.floor(availableCredits / dailyAverage) : 0;
            
            projections[service] = {
              dailyAverageConsumption: dailyAverage,
              estimatedDaysRemaining: daysRemaining,
              estimatedDepletionDate: daysRemaining > 0 ? new Date(now.getTime() + daysRemaining * 24 * 60 * 60 * 1000) : null,
              recommendedAction: daysRemaining < 7 ? 'LOW_CREDITS' : daysRemaining < 30 ? 'MONITOR' : 'OK'
            };
          }
        }
        
        response.data.projections = projections;
      }

      return reply.send(response);

    } catch (error) {
      console.error('Error fetching consumption status:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch consumption status',
        details: error.message
      });
    }
  });

  /**
   * GET /api/billing/transactions
   * Get paginated transaction history for the organization
   */
  fastify.get('/transactions', {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('billing', 'read'),
    ],
  }, async (request, reply) => {
    try {
      const organizationId = request.user.currentOrganizationId;
      const { page = 1, limit = 10, type, dateFrom, dateTo } = request.query;

      if (!organizationId) {
        return reply.status(400).send({
          success: false,
          error: "No current organization selected."
        });
      }

      const pageInt = Math.max(1, parseInt(page, 10) || 1);
      const limitInt = Math.max(1, parseInt(limit, 10) || 10);

      const whereClause = { organizationId };
      if (type === 'subscription') {
        whereClause.billingPlanId = { not: null };
      } else if (type === 'credit_purchase') {
        whereClause.billingPlanId = null;
      }
      if (dateFrom || dateTo) {
        whereClause.createdAt = {};
        if (dateFrom) whereClause.createdAt.gte = new Date(dateFrom);
        if (dateTo) whereClause.createdAt.lte = new Date(dateTo);
      }

      const [transactions, total] = await Promise.all([
        fastify.prisma.billingTransaction.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          skip: (pageInt - 1) * limitInt,
          take: limitInt,
        }),
        fastify.prisma.billingTransaction.count({ where: whereClause }),
      ]);

      const statusMap = { COMPLETED: 'completed', PENDING: 'pending', FAILED: 'failed', REFUNDED: 'refunded' };

      return reply.send({
        success: true,
        data: {
          transactions: transactions.map(txn => ({
            id: String(txn.id),
            type: txn.billingPlanId ? 'subscription' : 'credit_purchase',
            amount: Math.round(Number(txn.amount) * 100),
            currency: txn.currency,
            description: txn.billingPlanId ? `Subscription payment (${txn.billingPlanId})` : 'Credit purchase',
            status: statusMap[txn.status] || txn.status?.toLowerCase() || 'pending',
            created_at: txn.createdAt,
            invoice_id: txn.invoiceId || undefined,
            payment_method: txn.gatewayType,
          })),
          pagination: {
            total,
            page: pageInt,
            limit: limitInt,
            totalPages: Math.ceil(total / limitInt),
          }
        }
      });

    } catch (error) {
      console.error('Error fetching transaction history:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch transaction history',
        details: error.message
      });
    }
  });

  /**
   * GET /api/billing/invoices/:invoiceId/url
   * Resolve the Stripe-hosted invoice URL for a given invoice
   */
  fastify.get('/invoices/:invoiceId/url', {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('billing', 'read'),
    ],
  }, async (request, reply) => {
    try {
      const organizationId = request.user.currentOrganizationId;
      const { invoiceId } = request.params;

      // Verify this invoice belongs to a transaction of the current organization
      const transaction = await fastify.prisma.billingTransaction.findFirst({
        where: { organizationId, invoiceId }
      });

      if (!transaction) {
        return reply.status(404).send({ success: false, error: 'Invoice not found' });
      }

      const invoice = await gatewayBillingService.getStripeService().invoices.retrieve(invoiceId);

      return reply.send({
        success: true,
        data: { url: invoice.hosted_invoice_url }
      });

    } catch (error) {
      console.error('Error resolving invoice URL:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to resolve invoice URL',
        details: error.message
      });
    }
  });

  /**
   * GET /api/billing/subscription/history
   * Get subscription history for the organization
   */
  fastify.get('/subscription/history', {
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('billing', 'read'),
    ],
  }, async (request, reply) => {
    try {
      const organizationId = request.user.currentOrganizationId;
      const { 
        limit = 20, 
        offset = 0, 
        status, 
        gatewayType,
        includeTransactions = false 
      } = request.query;

      // Convert string parameters to integers
      const limitInt = parseInt(limit, 10);
      const offsetInt = parseInt(offset, 10);

      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      // Build where clause
      const whereClause = { organizationId };
      if (status) {
        whereClause.status = status;
      }
      if (gatewayType) {
        whereClause.gatewayType = gatewayType;
      }

      // Get subscription history
      const subscriptions = await fastify.prisma.billingSubscription.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip: offsetInt,
        take: limitInt,
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });

      // Get total count for pagination
      const totalCount = await fastify.prisma.billingSubscription.count({
        where: whereClause
      });

      let response = {
        success: true,
        data: {
          subscriptions: subscriptions.map(sub => ({
            id: sub.id,
            billingPlanId: sub.billingPlanId,
            gatewayType: sub.gatewayType,
            gatewaySubscriptionId: sub.gatewaySubscriptionId,
            status: sub.status,
            currentPeriodStart: sub.currentPeriodStart,
            currentPeriodEnd: sub.currentPeriodEnd,
            cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
            cancelledAt: sub.cancelledAt,
            createdAt: sub.createdAt,
            updatedAt: sub.updatedAt,
            organization: sub.organization
          })),
          pagination: {
            total: totalCount,
            limit: limitInt,
            offset: offsetInt,
            hasMore: offsetInt + limitInt < totalCount,
            currentPage: Math.floor(offsetInt / limitInt) + 1,
            totalPages: Math.ceil(totalCount / limitInt)
          }
        }
      };

      // Include related transactions if requested
      if (includeTransactions && subscriptions.length > 0) {
        const subscriptionIds = subscriptions.map(sub => sub.id);
        
        const transactions = await fastify.prisma.billingTransaction.findMany({
          where: {
            organizationId,
            billingPlanId: {
              in: subscriptions.map(sub => sub.billingPlanId).filter(Boolean)
            }
          },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            amount: true,
            currency: true,
            status: true,
            gatewayType: true,
            gatewayTransactionId: true,
            billingPlanId: true,
            failureReason: true,
            createdAt: true
          }
        });

        // Group transactions by billing plan ID
        const transactionsByPlan = transactions.reduce((acc, transaction) => {
          const planId = transaction.billingPlanId;
          if (!acc[planId]) {
            acc[planId] = [];
          }
          acc[planId].push(transaction);
          return acc;
        }, {});

        // Add transactions to each subscription
        response.data.subscriptions = response.data.subscriptions.map(sub => ({
          ...sub,
          relatedTransactions: transactionsByPlan[sub.billingPlanId] || []
        }));
      }

      return reply.send(response);

    } catch (error) {
      console.error('Error fetching subscription history:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch subscription history',
        details: error.message
      });
    }
  });

  /**
   * GET /api/billing/overview
   * Get billing overview summary for the organization
   */
  fastify.get('/overview', {
    
    preValidation: [
      fastify.authenticate,
      fastify.checkOrganizationMembership,
      fastify.requirePermission('billing', 'read'),
    ],
  }, async (request, reply) => {
    try {
      const organizationId = request.user.currentOrganizationId;
      const { includePredictions = true } = request.query;

      if (!organizationId) {
        return reply.status(400).send({ 
          success: false,
          error: "No current organization selected." 
        });
      }

      // Get organization details
      const organization = await fastify.prisma.organizations.findUnique({
        where: { id: organizationId },
        select: {
          id: true,
          name: true,
          email: true,
          paymentGatewayCustomerID: true,
          paymentStatus: true,
          isPaid: true,
          lastPaymentDate: true
        }
      });

      // Get current active subscription
      const currentSubscription = await fastify.prisma.billingSubscription.findFirst({
        where: { 
          organizationId,
          status: { in: ['ACTIVE', 'TRIAL'] }
        },
        orderBy: { createdAt: 'desc' }
      });

      // Get current credits summary
      const credits = await fastify.prisma.organizationCredit.findMany({
        where: { organizationId }
      });

      const creditSummary = credits.reduce((acc, credit) => {
        const available = parseFloat(credit.subscriptionCredits) + parseFloat(credit.boosterCredits) - parseFloat(credit.consumedCredits);
        
        acc.totalAvailable = (acc.totalAvailable || 0) + Math.max(0, available);
        acc.totalConsumed = (acc.totalConsumed || 0) + parseFloat(credit.consumedCredits);
        acc.totalSubscription = (acc.totalSubscription || 0) + parseFloat(credit.subscriptionCredits);
        acc.totalBooster = (acc.totalBooster || 0) + parseFloat(credit.boosterCredits);
        
        return acc;
      }, {
        totalAvailable: 0,
        totalConsumed: 0,
        totalSubscription: 0,
        totalBooster: 0
      });

      // Get recent transactions (last 5)
      const recentTransactions = await fastify.prisma.billingTransaction.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          amount: true,
          currency: true,
          status: true,
          gatewayType: true,
          createdAt: true
        }
      });

      // Calculate current month consumption
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

      const monthlyConsumption = await fastify.prisma.creditTransaction.findMany({
        where: {
          organizationId,
          transactionType: 'CONSUMED',
          createdAt: {
            gte: startOfMonth,
            lte: endOfMonth
          }
        },
        select: {
          amount: true,
          serviceType: true,
          createdAt: true
        }
      });

      const monthlyStats = monthlyConsumption.reduce((acc, transaction) => {
        const amount = parseFloat(transaction.amount);
        acc.totalConsumedThisMonth = (acc.totalConsumedThisMonth || 0) + amount;
        acc.transactionCount = (acc.transactionCount || 0) + 1;
        return acc;
      }, {
        totalConsumedThisMonth: 0,
        transactionCount: 0
      });

      // Build response
      let response = {
        success: true,
        data: {
          organization,
          subscription: {
            isActive: !!currentSubscription,
            current: currentSubscription ? {
              id: currentSubscription.id,
              billingPlanId: currentSubscription.billingPlanId,
              status: currentSubscription.status,
              currentPeriodStart: currentSubscription.currentPeriodStart,
              currentPeriodEnd: currentSubscription.currentPeriodEnd,
              cancelAtPeriodEnd: currentSubscription.cancelAtPeriodEnd
            } : null
          },
          credits: creditSummary,
          usage: {
            currentMonth: {
              period: {
                start: startOfMonth,
                end: endOfMonth
              },
              consumed: monthlyStats.totalConsumedThisMonth,
              transactionCount: monthlyStats.transactionCount,
              averagePerTransaction: monthlyStats.transactionCount > 0 ? 
                monthlyStats.totalConsumedThisMonth / monthlyStats.transactionCount : 0
            }
          },
          recentTransactions,
          status: {
            hasActiveSubscription: !!currentSubscription,
            hasAvailableCredits: creditSummary.totalAvailable > 0,
            paymentStatus: organization.paymentStatus,
            isPaid: organization.isPaid,
            lastPaymentDate: organization.lastPaymentDate
          },
          predictions: null
        }
      };

      // Include predictions if requested
      if (includePredictions && creditSummary.totalAvailable > 0 && monthlyStats.totalConsumedThisMonth > 0) {
        const daysInMonth = now.getDate();
        const dailyAverage = monthlyStats.totalConsumedThisMonth / daysInMonth;
        const estimatedDaysRemaining = Math.floor(creditSummary.totalAvailable / dailyAverage);
        
        response.data.predictions = {
          dailyAverageConsumption: dailyAverage,
          estimatedDaysRemaining,
          estimatedDepletionDate: new Date(now.getTime() + estimatedDaysRemaining * 24 * 60 * 60 * 1000),
          recommendedAction: estimatedDaysRemaining < 7 ? 'URGENT_LOW_CREDITS' : 
                           estimatedDaysRemaining < 15 ? 'LOW_CREDITS' : 
                           estimatedDaysRemaining < 30 ? 'MONITOR' : 'OK',
          monthlyProjection: dailyAverage * 30,
          creditsNeededForNextMonth: Math.max(0, dailyAverage * 30 - creditSummary.totalAvailable)
        };
      }

      return reply.send(response);

    } catch (error) {
      console.error('Error fetching billing overview:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch billing overview',
        details: error.message
      });
    }
  });

}

export default billingRoutes;
