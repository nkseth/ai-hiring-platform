import Stripe from 'stripe';
import Razorpay from 'razorpay';
// Note: Prisma instance is passed as parameter to methods that need it

// Lazily construct the gateway clients on first real use rather than at
// module load. Previously `new Stripe(process.env.STRIPE_SECRET_KEY)` ran
// eagerly at import time, so the entire server (and worker process) failed
// to boot whenever Stripe/Razorpay weren't configured - even though both
// are marked optional in config/env.config.js. Everything below still calls
// `stripe.x` / `razorpay.x` unchanged; only the first actual call constructs
// the client (and throws a clear, contained error if the key is missing).
function makeLazyClient(factory) {
  let instance = null;
  return new Proxy({}, {
    get(_target, prop) {
      if (!instance) {
        instance = factory();
      }
      return instance[prop];
    }
  });
}

const stripe = makeLazyClient(() => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
});

const razorpay = makeLazyClient(() => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET are not configured');
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
});

/**
 * Gateway-First Billing Service
 * Handles plan data from Stripe/Razorpay and credit management in our system
 */
class GatewayBillingService {
  
  /**
   * Get Stripe service instance
   */
  getStripeService() {
    return stripe;
  }
  
  /**
   * Get Razorpay service instance
   */
  getRazorpayService() {
    return razorpay;
  }
  
  /**
   * Get Stripe customers
   */
  async getStripeCustomers(limit = 10) {
    try {
      const customers = await stripe.customers.list({
        limit: limit
      });

      return customers.data.map(customer => ({
        id: customer.id,
        email: customer.email,
        name: customer.name,
        created: new Date(customer.created * 1000),
        metadata: customer.metadata
      }));
    } catch (error) {
      console.error('Error fetching Stripe customers:', error);
      throw new Error('Failed to fetch Stripe customers');
    }
  }

  /**
   * Get Razorpay customers
   */
  async getRazorpayCustomers(limit = 10) {
    try {
      const customers = await razorpay.customers.all({
        count: limit
      });

      return customers.items.map(customer => ({
        id: customer.id,
        email: customer.email,
        name: customer.name,
        created: new Date(customer.created_at * 1000),
        notes: customer.notes
      }));
    } catch (error) {
      console.error('Error fetching Razorpay customers:', error);
      throw new Error('Failed to fetch Razorpay customers');
    }
  }

  /**
   * Fetch plans from Stripe
   */
  async getStripePlans() {
    try {
      const products = await stripe.products.list({
        active: true,
        expand: ['data.default_price', 'data.marketing_features']
      });
      return products.data
    } catch (error) {
      console.error('Error fetching Stripe plans:', error);
      throw new Error('Failed to fetch Stripe plans');
    }
  }

   async getStripePlanById(productId) {
    try {
      const products = await stripe.products.retrieve({
        active: true,
        expand: ['data.default_price', 'data.marketing_features'],
        id: productId
      });
      return products.data
    } catch (error) {
      console.error('Error fetching Stripe plans:', error);
      throw new Error('Failed to fetch Stripe plans');
    }
  }

  /**
   * Fetch plans from Razorpay
   */
  async getRazorpayPlans() {
    try {
      const plans = await razorpay.plans.all();
      
      return plans.items.map(plan => ({
        gateway: 'razorpay',
        id: plan.id,
        name: plan.notes?.name || `Plan ${plan.id}`,
        description: plan.notes?.description || '',
        metadata: plan.notes || {},
        prices: [{
          id: plan.id,
          amount: plan.item.amount,
          currency: plan.item.currency,
          interval: plan.period,
          interval_count: plan.interval,
          metadata: plan.notes || {}
        }]
      }));
    } catch (error) {
      console.error('Error fetching Razorpay plans:', error);
      throw new Error('Failed to fetch Razorpay plans');
    }
  }

  /**
   * Get all plans from both gateways
   */
  async getAllPlans() {
    try {
      const [stripePlans, razorpayPlans] = await Promise.all([
        this.getStripePlans(),
        this.getRazorpayPlans()
      ]);

      return {
        stripe: stripePlans,
        razorpay: razorpayPlans,
        all: [...stripePlans, ...razorpayPlans]
      };
    } catch (error) {
      console.error('Error fetching all plans:', error);
      throw new Error('Failed to fetch plans from gateways');
    }
  }

  /**
   * Get all plans with booster products separated
   */
  async getAllPlansWithBoosters() {
    try {
      const [stripePlans, razorpayPlans, stripeBoosterProducts, razorpayBoosterProducts] = await Promise.all([
        this.getStripePlans(),
        this.getRazorpayPlans(),
        this.getStripeBoosterProducts(),
        this.getRazorpayBoosterProducts()
      ]);

      return {
        subscriptionPlans: {
          stripe: stripePlans,
          razorpay: razorpayPlans,
          all: [...stripePlans, ...razorpayPlans]
        },
        boosterProducts: {
          stripe: stripeBoosterProducts,
          razorpay: razorpayBoosterProducts,
          all: [...stripeBoosterProducts, ...razorpayBoosterProducts]
        }
      };
    } catch (error) {
      console.error('Error fetching plans with boosters:', error);
      throw new Error('Failed to fetch plans and booster products from gateways');
    }
  }

  /**
   * Get Stripe booster products (one-time purchases)
   */
  async getStripeBoosterProducts() {
    try {
      const products = await stripe.products.list({
        active: true,
        expand: ['data.default_price']
      });

      // Filter for booster products (one-time purchases)
      const boosterProducts = products.data.filter(product => 
        product.metadata.type === 'booster' || 
        product.metadata.product_type === 'credit_boost' ||
        product.name.toLowerCase().includes('booster') ||
        product.name.toLowerCase().includes('credit')
      );

      const boosters = await Promise.all(
        boosterProducts.map(async (product) => {
          const prices = await stripe.prices.list({
            product: product.id,
            active: true,
            type: 'one_time' // Only one-time prices for boosters
          });

          return {
            gateway: 'stripe',
            id: product.id,
            name: product.name,
            description: product.description,
            type: 'booster',
            credits: parseInt(product.metadata.credits || '0'),
            metadata: product.metadata,
            prices: prices.data.map(price => ({
              id: price.id,
              amount: price.unit_amount,
              currency: price.currency,
              type: price.type,
              metadata: price.metadata
            }))
          };
        })
      );

      return boosters;
    } catch (error) {
      console.error('Error fetching Stripe booster products:', error);
      throw new Error('Failed to fetch Stripe booster products');
    }
  }

  /**
   * Get Razorpay booster products (one-time purchases)
   */
  async getRazorpayBoosterProducts() {
    try {
      // Razorpay doesn't have a direct "products" concept like Stripe
      // For boosters, we'll look for items with specific metadata
      const items = await razorpay.items.all();
      
      const boosterItems = items.items.filter(item => 
        item.notes?.type === 'booster' || 
        item.notes?.product_type === 'credit_boost' ||
        item.name.toLowerCase().includes('booster') ||
        item.name.toLowerCase().includes('credit')
      );

      return boosterItems.map(item => ({
        gateway: 'razorpay',
        id: item.id,
        name: item.name,
        description: item.description || '',
        type: 'booster',
        credits: parseInt(item.notes?.credits || '0'),
        metadata: item.notes || {},
        prices: [{
          id: item.id,
          amount: item.amount,
          currency: item.currency,
          type: 'one_time',
          metadata: item.notes || {}
        }]
      }));
    } catch (error) {
      console.error('Error fetching Razorpay booster products:', error);
      throw new Error('Failed to fetch Razorpay booster products');
    }
  }

  /**
   * Create or get Razorpay customer
   */
  async createOrGetRazorpayCustomer(email, name = null, organizationId = null) {
    try {
      // Create new customer (Razorpay doesn't have a good search API)
      const customer = await razorpay.customers.create({
        email: email,
        name: name,
        notes: {
          organizationId: organizationId?.toString(),
          source: 'hireflow_api'
        }
      });

      return customer;
    } catch (error) {
      console.error('Error creating Razorpay customer:', error);
      throw new Error('Failed to create Razorpay customer');
    }
  }

  /**
   * Validate if Stripe customer exists
   */
  async validateStripeCustomer(customerId) {
    try {
      const customer = await stripe.customers.retrieve(customerId);
      return customer;
    } catch (error) {
      if (error.code === 'resource_missing') {
        return null;
      }
      throw error;
    }
  }

  /**
   * Validate if Razorpay customer exists
   */
  async validateRazorpayCustomer(customerId) {
    try {
      const customer = await razorpay.customers.fetch(customerId);
      return customer;
    } catch (error) {
      if (error.statusCode === 400 && error.error?.description?.includes('does not exist')) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Create a subscription in Stripe
   */
  async createStripeSubscription(customerId, priceId, metadata = {}, paymentMethodId = null) {
    try {
      // First validate that the customer exists
      const customer = await this.validateStripeCustomer(customerId);
      if (!customer) {
        throw new Error(`Stripe customer '${customerId}' does not exist. Please create the customer first or use a valid customer ID.`);
      }

      // Validate that the price exists
      try {
        await stripe.prices.retrieve(priceId);
      } catch (error) {
        if (error.code === 'resource_missing') {
          throw new Error(`Stripe price '${priceId}' does not exist. Please use a valid price ID.`);
        }
        throw error;
      }

      const subscriptionParams = {
        customer: customerId,
        items: [{ price: priceId }],
        metadata: {
          ...metadata,
          source: 'hireflow_api'
        }
      };

      // If payment method is provided, attach it to the customer and set as default
      if (paymentMethodId) {
        try {
          // Attach payment method to customer
          await stripe.paymentMethods.attach(paymentMethodId, {
            customer: customerId,
          });

          // Set as default payment method for the customer
          await stripe.customers.update(customerId, {
            invoice_settings: {
              default_payment_method: paymentMethodId,
            },
          });

          // Set payment behavior for the subscription
          subscriptionParams.payment_behavior = 'default_incomplete';
          subscriptionParams.payment_settings = {
            payment_method_types: ['card'],
            save_default_payment_method: 'on_subscription'
          };
          subscriptionParams.expand = ['latest_invoice.payment_intent'];
        } catch (error) {
          console.error('Error setting up payment method:', error);
          throw new Error(`Failed to setup payment method: ${error.message}`);
        }
      } else {
        // Check if customer has existing payment methods
        const paymentMethods = await stripe.paymentMethods.list({
          customer: customerId,
          type: 'card',
        });

        if (paymentMethods.data.length === 0) {
          throw new Error('No payment method provided and customer has no existing payment methods. Please provide a paymentMethodId.');
        }
      }

      const subscription = await stripe.subscriptions.create(subscriptionParams);

      return subscription;
    } catch (error) {
      console.error('Error creating Stripe subscription:', error);
      throw new Error(`Failed to create Stripe subscription: ${error.message}`);
    }
  }

  /**
   * Create a subscription in Razorpay
   */
  async createRazorpaySubscription(customerId, planId, totalCount = 12, metadata = {}) {
    try {
      // First validate that the customer exists
      const customer = await this.validateRazorpayCustomer(customerId);
      if (!customer) {
        throw new Error(`Razorpay customer '${customerId}' does not exist. Please create the customer first or use a valid customer ID.`);
      }

      // Validate that the plan exists
      try {
        await razorpay.plans.fetch(planId);
      } catch (error) {
        if (error.statusCode === 400 && error.error?.description?.includes('does not exist')) {
          throw new Error(`Razorpay plan '${planId}' does not exist. Please use a valid plan ID.`);
        }
        throw error;
      }

      const subscription = await razorpay.subscriptions.create({
        plan_id: planId,
        customer_id: customerId,
        total_count: totalCount,
        notes: {
          ...metadata,
          source: 'hireflow_api'
        }
      });

      return subscription;
    } catch (error) {
      console.error('Error creating Razorpay subscription:', error);
      throw new Error(`Failed to create Razorpay subscription: ${error.message}`);
    }
  }

  /**
   * Track subscription in our database
   */
  async trackSubscription(organizationId, gatewayType, gatewaySubscription, prismaClient) {
    try {
      // Helper function to safely convert timestamps to dates
      const safeTimestampToDate = (timestamp) => {
        if (!timestamp) return null;
        return new Date(timestamp * 1000);
      };

      const subscriptionData = {
        organizationId,
        gatewayType,
        gatewayId: gatewaySubscription.id,
        gatewayPlanId: gatewayType === 'stripe' 
          ? gatewaySubscription.items.data[0].price.id 
          : gatewaySubscription.plan_id,
        status: gatewaySubscription.status,
        currentPeriodStart: gatewayType === 'stripe' 
          ? safeTimestampToDate(gatewaySubscription.current_period_start)
          : gatewaySubscription.current_start ? new Date(gatewaySubscription.current_start) : null,
        currentPeriodEnd: gatewayType === 'stripe' 
          ? safeTimestampToDate(gatewaySubscription.current_period_end)
          : gatewaySubscription.current_end ? new Date(gatewaySubscription.current_end) : null,
        cancelAtPeriodEnd: gatewayType === 'stripe' 
          ? gatewaySubscription.cancel_at_period_end 
          : false,
        metadata: gatewaySubscription
      };

      const tracked = await prismaClient.gatewaySubscription.create({
        data: subscriptionData
      });

      return tracked;
    } catch (error) {
      console.error('Error tracking subscription:', error);
      throw new Error('Failed to track subscription in database');
    }
  }

  /**
   * Add credits to organization (from subscription or purchase)
   */
  async addCredits(organizationId, amount, type, description, reference = null, userId = null) {
    try {
      const transaction = await prisma.gatewayCreditTransaction.create({
        data: {
          organizationId,
          userId,
          type,
          amount,
          description,
          reference,
          metadata: {
            timestamp: new Date().toISOString(),
            source: 'gateway_billing'
          }
        }
      });

      return transaction;
    } catch (error) {
      console.error('Error adding credits:', error);
      throw new Error('Failed to add credits');
    }
  }

  /**
   * Use credits for organization
   */
  async useCredits(organizationId, amount, description, reference = null, userId = null) {
    try {
      // Use negative amount for credit usage
      const transaction = await prisma.gatewayCreditTransaction.create({
        data: {
          organizationId,
          userId,
          type: 'usage',
          amount: -Math.abs(amount), // Ensure negative
          description,
          reference,
          metadata: {
            timestamp: new Date().toISOString(),
            source: 'gateway_billing'
          }
        }
      });

      return transaction;
    } catch (error) {
      console.error('Error using credits:', error);
      throw new Error('Failed to use credits');
    }
  }

  /**
   * Get organization credit balance
   */
  async getCreditBalance(organizationId) {
    try {
      const result = await prisma.gatewayCreditTransaction.aggregate({
        where: { organizationId },
        _sum: { amount: true }
      });

      return result._sum.amount || 0;
    } catch (error) {
      console.error('Error getting credit balance:', error);
      throw new Error('Failed to get credit balance');
    }
  }

  /**
   * Get organization credit history
   */
  async getCreditHistory(organizationId, limit = 50, offset = 0) {
    try {
      const transactions = await prisma.gatewayCreditTransaction.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, email: true }
          }
        }
      });

      const total = await prisma.gatewayCreditTransaction.count({
        where: { organizationId }
      });

      return {
        transactions,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total
        }
      };
    } catch (error) {
      console.error('Error getting credit history:', error);
      throw new Error('Failed to get credit history');
    }
  }

  /**
   * Track credit boost purchase
   */
  async trackCreditBoost(organizationId, gatewayType, gatewayId, credits, amount, currency, status = 'pending') {
    try {
      const boost = await prisma.gatewayCreditBoost.create({
        data: {
          organizationId,
          gatewayType,
          gatewayId,
          credits,
          amount,
          currency,
          status,
          metadata: {
            timestamp: new Date().toISOString(),
            source: 'gateway_billing'
          }
        }
      });

      return boost;
    } catch (error) {
      console.error('Error tracking credit boost:', error);
      throw new Error('Failed to track credit boost');
    }
  }

  /**
   * Process credit boost completion
   */
  async completeCreditBoost(gatewayType, gatewayId) {
    try {
      const boost = await prisma.gatewayCreditBoost.findFirst({
        where: { gatewayType, gatewayId }
      });

      if (!boost) {
        throw new Error('Credit boost not found');
      }

      // Update boost status
      await prisma.gatewayCreditBoost.update({
        where: { id: boost.id },
        data: { 
          status: 'completed',
          processedAt: new Date()
        }
      });

      // Add credits to organization
      await this.addCredits(
        boost.organizationId,
        boost.credits,
        'booster_purchase',
        `Credit boost purchase - ${boost.credits} credits`,
        gatewayId
      );

      return boost;
    } catch (error) {
      console.error('Error completing credit boost:', error);
      throw new Error('Failed to complete credit boost');
    }
  }

  /**
   * Handle subscription renewal
   */
  async handleSubscriptionRenewal(gatewayType, gatewayId) {
    try {
      const subscription = await prisma.gatewaySubscription.findFirst({
        where: { gatewayType, gatewayId },
        include: { organization: true }
      });

      if (!subscription) {
        throw new Error('Subscription not found');
      }

      // Get plan details from gateway to determine credits
      let credits = 0;
      if (gatewayType === 'stripe') {
        const stripeSubscription = await stripe.subscriptions.retrieve(gatewayId);
        const price = await stripe.prices.retrieve(stripeSubscription.items.data[0].price.id);
        credits = parseInt(price.metadata.credits || '0');
      } else if (gatewayType === 'razorpay') {
        const razorpaySubscription = await razorpay.subscriptions.fetch(gatewayId);
        credits = parseInt(razorpaySubscription.notes?.credits || '0');
      }

      if (credits > 0) {
        await this.addCredits(
          subscription.organizationId,
          credits,
          'subscription_renewal',
          `Subscription renewal - ${credits} credits`,
          gatewayId
        );
      }

      return { subscription, credits };
    } catch (error) {
      console.error('Error handling subscription renewal:', error);
      throw new Error('Failed to handle subscription renewal');
    }
  }

  /**
   * Cancel Stripe subscription
   */
  async cancelStripeSubscription(subscriptionId, cancelAtPeriodEnd = true) {
    try {
      let canceledSubscription;
      
      if (cancelAtPeriodEnd) {
        // Cancel at period end (no immediate refund)
        canceledSubscription = await stripe.subscriptions.update(subscriptionId, {
          cancel_at_period_end: true,
          metadata: {
            canceled_by: 'api',
            canceled_at: new Date().toISOString()
          }
        });
      } else {
        // Cancel immediately
        canceledSubscription = await stripe.subscriptions.cancel(subscriptionId, {
          prorate: true // This will create credit balance or refund if applicable
        });
      }

      return canceledSubscription;
    } catch (error) {
      console.error('Error canceling Stripe subscription:', error);
      throw new Error(`Failed to cancel Stripe subscription: ${error.message}`);
    }
  }

  /**
   * Cancel Razorpay subscription
   */
  async cancelRazorpaySubscription(subscriptionId, cancelAtPeriodEnd = true) {
    try {
      // Razorpay doesn't have "cancel at period end" option
      // We'll cancel immediately or update notes to mark for cancellation
      if (cancelAtPeriodEnd) {
        // Update subscription notes to mark for cancellation
        const updatedSubscription = await razorpay.subscriptions.update(subscriptionId, {
          notes: {
            cancel_at_period_end: 'true',
            canceled_by: 'api',
            canceled_at: new Date().toISOString()
          }
        });
        return updatedSubscription;
      } else {
        // Cancel immediately
        const canceledSubscription = await razorpay.subscriptions.cancel(subscriptionId);
        return canceledSubscription;
      }
    } catch (error) {
      console.error('Error canceling Razorpay subscription:', error);
      throw new Error(`Failed to cancel Razorpay subscription: ${error.message}`);
    }
  }

  /**
   * Create Stripe refund
   */
  async createStripeRefund(paymentIntentId, amount = null, reason = 'requested_by_customer') {
    try {
      const refundData = {
        payment_intent: paymentIntentId,
        reason: reason,
        metadata: {
          refunded_by: 'api',
          refunded_at: new Date().toISOString()
        }
      };

      // Add amount if partial refund
      if (amount) {
        refundData.amount = amount;
      }

      const refund = await stripe.refunds.create(refundData);

      return {
        id: refund.id,
        amount: refund.amount,
        currency: refund.currency,
        status: refund.status,
        reason: refund.reason,
        created: new Date(refund.created * 1000),
        metadata: refund.metadata
      };
    } catch (error) {
      console.error('Error creating Stripe refund:', error);
      throw new Error(`Failed to create Stripe refund: ${error.message}`);
    }
  }

  /**
   * Create Razorpay refund
   */
  async createRazorpayRefund(paymentId, amount = null, notes = {}) {
    try {
      const refundData = {
        notes: {
          ...notes,
          refunded_by: 'api',
          refunded_at: new Date().toISOString()
        }
      };

      // Add amount if partial refund
      if (amount) {
        refundData.amount = amount;
      }

      const refund = await razorpay.payments.refund(paymentId, refundData);

      return {
        id: refund.id,
        amount: refund.amount,
        currency: refund.currency,
        status: refund.status,
        created: new Date(refund.created_at * 1000),
        notes: refund.notes
      };
    } catch (error) {
      console.error('Error creating Razorpay refund:', error);
      throw new Error(`Failed to create Razorpay refund: ${error.message}`);
    }
  }

  /**
   * Track refund in our database
   */
  async trackRefund(organizationId, gatewayType, gatewayRefundId, gatewayPaymentId, amount, currency, status, reason = null) {
    try {
      // For now, we'll add this as a credit transaction with negative amount
      // This represents money going back to the customer
      const transaction = await prisma.gatewayCreditTransaction.create({
        data: {
          organizationId,
          type: 'refund',
          amount: -Math.abs(amount), // Negative amount for refunds
          description: `Refund processed - ${reason || 'Customer request'}`,
          reference: gatewayRefundId,
          metadata: {
            gatewayType,
            gatewayRefundId,
            gatewayPaymentId,
            currency,
            status,
            reason,
            timestamp: new Date().toISOString(),
            source: 'gateway_billing'
          }
        }
      });

      return transaction;
    } catch (error) {
      console.error('Error tracking refund:', error);
      throw new Error('Failed to track refund in database');
    }
  }

  /**
   * Get organization's credit balances
   */
  async getOrganizationCredits(organizationId, serviceName = null, prismaClient) {
    try {
      const whereClause = {
        organizationId,
        type: {
          in: ['subscription_renewal', 'booster_purchase']
        }
      };

      if (serviceName) {
        whereClause.metadata = {
          path: ['credits', serviceName],
          not: undefined
        };
      }

      // Get all credit transactions for this organization
      const transactions = await prismaClient.gatewayCreditTransaction.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' }
      });

      // Calculate credit balances per service
      const serviceCredits = {
        'SOURCING': { total: 0, used: 0, remaining: 0, expiresAt: null, batches: [] },
        'SCREENING': { total: 0, used: 0, remaining: 0, expiresAt: null, batches: [] },
        'INTERVIEW': { total: 0, used: 0, remaining: 0, expiresAt: null, batches: [] },
        'ASSESSMENT': { total: 0, used: 0, remaining: 0, expiresAt: null, batches: [] },
        'OFFER': { total: 0, used: 0, remaining: 0, expiresAt: null, batches: [] }
      };

      // Process credit additions
      transactions.forEach(transaction => {
        if (transaction.amount > 0 && transaction.metadata?.credits) {
          const credits = transaction.metadata.credits;
          const expiresAt = transaction.metadata.expiresAt;
          
          Object.keys(credits).forEach(service => {
            if (serviceCredits[service]) {
              const creditAmount = parseFloat(credits[service]) || 0;
              serviceCredits[service].total += creditAmount;
              serviceCredits[service].remaining += creditAmount;
              
              // Track credit batch with expiration
              serviceCredits[service].batches.push({
                amount: creditAmount,
                remaining: creditAmount,
                expiresAt: expiresAt ? new Date(expiresAt) : null,
                source: transaction.type,
                createdAt: transaction.createdAt
              });

              // Set earliest expiration date
              if (expiresAt) {
                const expDate = new Date(expiresAt);
                if (!serviceCredits[service].expiresAt || expDate < serviceCredits[service].expiresAt) {
                  serviceCredits[service].expiresAt = expDate;
                }
              }
            }
          });
        }
      });

      // Get usage transactions and deduct from credits
      const usageTransactions = await prismaClient.gatewayCreditTransaction.findMany({
        where: {
          organizationId,
          type: 'usage',
          amount: { lt: 0 }
        },
        orderBy: { createdAt: 'desc' }
      });

      // Deduct usage from credit batches (FIFO - First In, First Out)
      usageTransactions.forEach(usage => {
        const serviceName = usage.metadata?.serviceName;
        const usageAmount = Math.abs(usage.amount);
        
        if (serviceName && serviceCredits[serviceName]) {
          serviceCredits[serviceName].used += usageAmount;
          serviceCredits[serviceName].remaining -= usageAmount;
          
          // Deduct from batches in FIFO order
          let remainingUsage = usageAmount;
          serviceCredits[serviceName].batches.forEach(batch => {
            if (remainingUsage > 0 && batch.remaining > 0) {
              const deduction = Math.min(remainingUsage, batch.remaining);
              batch.remaining -= deduction;
              remainingUsage -= deduction;
            }
          });
        }
      });

      // Filter expired credits
      const now = new Date();
      Object.keys(serviceCredits).forEach(service => {
        serviceCredits[service].batches = serviceCredits[service].batches.filter(batch => {
          if (batch.expiresAt && batch.expiresAt <= now) {
            // Credit batch has expired, remove from remaining
            serviceCredits[service].remaining -= batch.remaining;
            return false;
          }
          return true;
        });
      });

      // Convert to array format if specific service requested
      if (serviceName) {
        return serviceCredits[serviceName] ? [serviceCredits[serviceName]] : [];
      }

      // Convert to array format
      return Object.entries(serviceCredits).map(([service, credits]) => ({
        serviceName: service,
        totalCredits: credits.total,
        usedCredits: credits.used,
        remainingCredits: Math.max(0, credits.remaining),
        expiresAt: credits.expiresAt,
        batches: credits.batches
      }));

    } catch (error) {
      console.error('Error getting organization credits:', error);
      throw new Error('Failed to get organization credits');
    }
  }

  /**
   * Initialize credits when subscription is created
   */
  async initializeSubscriptionCredits(organizationId, planId, gatewayType, periodEnd, prismaClient) {
    try {
      // Get plan details from gateway to extract credit metadata
      let planDetails;
      if (gatewayType === 'stripe') {
        planDetails = await this.getStripePlanById(planId);
      } else if (gatewayType === 'razorpay') {
        planDetails = await this.getRazorpayPlanById(planId);
      }

      if (!planDetails || !planDetails.metadata) {
        console.warn('No plan metadata found for credit initialization');
        return;
      }

      // Extract credits from metadata
      const credits = {};
      ['SOURCING', 'SCREENING', 'INTERVIEW', 'ASSESSMENT', 'OFFER'].forEach(service => {
        if (planDetails.metadata[service]) {
          credits[service] = parseFloat(planDetails.metadata[service]) || 0;
        }
      });

      if (Object.keys(credits).length === 0) {
        console.warn('No service credits found in plan metadata');
        return;
      }

      // Create credit transaction
      await prismaClient.gatewayCreditTransaction.create({
        data: {
          organizationId,
          type: 'subscription_renewal',
          amount: Object.values(credits).reduce((sum, val) => sum + val, 0),
          description: `Subscription credits - Plan: ${planDetails.name}`,
          reference: planId,
          metadata: {
            gatewayType,
            planId,
            credits,
            expiresAt: periodEnd,
            source: 'subscription_initialization'
          }
        }
      });

      console.log(`Initialized credits for organization ${organizationId}:`, credits);
    } catch (error) {
      console.error('Error initializing subscription credits:', error);
      throw new Error('Failed to initialize subscription credits');
    }
  }

  /**
   * Process booster purchase and add credits
   */
  async processBoosterPurchase(organizationId, boosterPlanId, gatewayType, paymentId) {
    try {
      // Get current active subscription to determine expiration
      const activeSubscription = await prisma.gatewaySubscription.findFirst({
        where: {
          organizationId,
          status: {
            in: ['active', 'trialing']
          }
        }
      });

      if (!activeSubscription) {
        throw new Error('No active subscription found for booster purchase');
      }

      // Get booster plan details
      let boosterDetails;
      if (gatewayType === 'stripe') {
        boosterDetails = await this.getStripePlanById(boosterPlanId);
      } else if (gatewayType === 'razorpay') {
        boosterDetails = await this.getRazorpayPlanById(boosterPlanId);
      }

      if (!boosterDetails || !boosterDetails.metadata || boosterDetails.metadata.type !== 'booster') {
        throw new Error('Invalid booster plan');
      }

      // Extract credits from booster metadata
      const credits = {};
      ['SOURCING', 'SCREENING', 'INTERVIEW', 'ASSESSMENT', 'OFFER'].forEach(service => {
        if (boosterDetails.metadata[service]) {
          credits[service] = parseFloat(boosterDetails.metadata[service]) || 0;
        }
      });

      if (Object.keys(credits).length === 0) {
        throw new Error('No service credits found in booster metadata');
      }

      // Add booster credits with same expiration as current subscription
      await prisma.gatewayCreditTransaction.create({
        data: {
          organizationId,
          type: 'booster_purchase',
          amount: Object.values(credits).reduce((sum, val) => sum + val, 0),
          description: `Booster credits - ${boosterDetails.name}`,
          reference: paymentId,
          metadata: {
            gatewayType,
            boosterPlanId,
            paymentId,
            credits,
            expiresAt: activeSubscription.currentPeriodEnd,
            source: 'booster_purchase'
          }
        }
      });

      console.log(`Added booster credits for organization ${organizationId}:`, credits);
      return credits;
    } catch (error) {
      console.error('Error processing booster purchase:', error);
      throw new Error('Failed to process booster purchase');
    }
  }

  /**
   * Consume credits for a service
   */
  async consumeCredits(organizationId, serviceName, amount, options = {}, prismaClient) {
    try {
      // Check if organization has sufficient credits
      const credits = await this.getOrganizationCredits(organizationId, serviceName, prismaClient);
      const serviceCredit = credits.find(c => c.serviceName === serviceName);
      
      if (!serviceCredit || serviceCredit.remainingCredits < amount) {
        throw new Error(`Insufficient credits for ${serviceName}. Available: ${serviceCredit?.remainingCredits || 0}, Required: ${amount}`);
      }

      // Create usage transaction
      const transaction = await prismaClient.gatewayCreditTransaction.create({
        data: {
          organizationId,
          userId: options.consumedBy || null,
          type: 'usage',
          amount: -Math.abs(amount), // Negative amount for usage
          description: options.description || `${serviceName} service usage`,
          reference: options.referenceId || null,
          metadata: {
            serviceName,
            referenceType: options.referenceType,
            consumedBy: options.consumedBy,
            timestamp: new Date().toISOString()
          }
        }
      });

      return {
        transaction,
        remainingCredits: serviceCredit.remainingCredits - amount
      };
    } catch (error) {
      console.error('Error consuming credits:', error);
      throw error;
    }
  }

  /**
   * Get credit usage history
   */
  async getCreditUsageHistory(organizationId, options = {}, prismaClient) {
    try {
      const { service, startDate, endDate, page = 1, limit = 20 } = options;
      
      const whereClause = {
        organizationId
      };

      if (service) {
        whereClause.metadata = {
          path: ['serviceName'],
          equals: service
        };
      }

      if (startDate || endDate) {
        whereClause.createdAt = {};
        if (startDate) whereClause.createdAt.gte = startDate;
        if (endDate) whereClause.createdAt.lte = endDate;
      }

      const skip = (page - 1) * limit;

      const [transactions, total] = await Promise.all([
        prismaClient.gatewayCreditTransaction.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }),
        prismaClient.gatewayCreditTransaction.count({ where: whereClause })
      ]);

      // Calculate summary
      const summary = await prismaClient.gatewayCreditTransaction.groupBy({
        by: ['type'],
        where: whereClause,
        _sum: {
          amount: true
        }
      });

      return {
        transactions,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        },
        summary: summary.reduce((acc, item) => {
          acc[item.type] = item._sum.amount || 0;
          return acc;
        }, {})
      };
    } catch (error) {
      console.error('Error getting credit usage history:', error);
      throw new Error('Failed to get credit usage history');
    }
  }

  /**
   * Get plan by ID from Stripe
   */
  async getStripePlanById(planId) {
    try {
      const product = await stripe.products.retrieve(planId);
      const prices = await stripe.prices.list({
        product: planId,
        active: true
      });

      return {
        gateway: 'stripe',
        id: product.id,
        name: product.name,
        description: product.description,
        metadata: product.metadata,
        prices: prices.data.map(price => ({
          id: price.id,
          amount: price.unit_amount,
          currency: price.currency,
          interval: price.recurring?.interval,
          interval_count: price.recurring?.interval_count,
          metadata: price.metadata
        }))
      };
    } catch (error) {
      console.error('Error fetching Stripe plan by ID:', error);
      throw new Error('Failed to fetch Stripe plan');
    }
  }

  /**
   * Get plan by ID from Razorpay
   */
  async getRazorpayPlanById(planId) {
    try {
      const plan = await razorpay.plans.fetch(planId);
      
      return {
        gateway: 'razorpay',
        id: plan.id,
        name: plan.notes?.name || `Plan ${plan.id}`,
        description: plan.notes?.description,
        metadata: plan.notes || {},
        prices: [{
          id: plan.id,
          amount: plan.item.amount,
          currency: plan.item.currency,
          interval: plan.period,
          interval_count: plan.interval,
          metadata: plan.notes || {}
        }]
      };
    } catch (error) {
      console.error('Error fetching Razorpay plan by ID:', error);
      throw new Error('Failed to fetch Razorpay plan');
    }
  }

  /**
   * Create or get Stripe customer
   */
  async createOrGetStripeCustomer(customerData) {
    try {
      // Try to find existing customer by email
      const existingCustomers = await stripe.customers.list({
        email: customerData.email,
        limit: 1
      });

      if (existingCustomers.data.length > 0) {
        return existingCustomers.data[0].id;
      }

      // Create new customer
      const customer = await stripe.customers.create(customerData);
      return customer.id;
    } catch (error) {
      console.error('Error creating/getting Stripe customer:', error);
      throw new Error('Failed to create/get Stripe customer');
    }
  }

  /**
   * Create or get Razorpay customer
   */
  async createOrGetRazorpayCustomer(customerData) {
    try {
      // Razorpay doesn't have a direct way to search by email, so we'll create a new customer
      // In production, you might want to maintain a mapping in your database
      const customer = await razorpay.customers.create(customerData);
      return customer.id;
    } catch (error) {
      console.error('Error creating Razorpay customer:', error);
      throw new Error('Failed to create Razorpay customer');
    }
  }

  /**
   * Create Stripe payment for boosters
   */
  async createStripePayment(customerId, priceId, metadata, paymentMethodId) {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        customer: customerId,
        amount: await this.getStripePriceAmount(priceId),
        currency: 'usd',
        payment_method: paymentMethodId,
        confirmation_method: 'manual',
        confirm: true,
        metadata
      });

      return paymentIntent;
    } catch (error) {
      console.error('Error creating Stripe payment:', error);
      throw new Error('Failed to create Stripe payment');
    }
  }

  /**
   * Create Razorpay payment for boosters
   */
  async createRazorpayPayment(customerId, priceId, metadata) {
    try {
      const amount = await this.getRazorpayPriceAmount(priceId);
      
      const order = await razorpay.orders.create({
        amount: amount,
        currency: 'INR',
        customer_id: customerId,
        notes: metadata
      });

      return order;
    } catch (error) {
      console.error('Error creating Razorpay payment:', error);
      throw new Error('Failed to create Razorpay payment');
    }
  }

  /**
   * Get Stripe price amount
   */
  async getStripePriceAmount(priceId) {
    try {
      const price = await stripe.prices.retrieve(priceId);
      return price.unit_amount;
    } catch (error) {
      console.error('Error getting Stripe price amount:', error);
      throw new Error('Failed to get Stripe price amount');
    }
  }

  /**
   * Get Razorpay price amount
   */
  async getRazorpayPriceAmount(priceId) {
    try {
      const plan = await razorpay.plans.fetch(priceId);
      return plan.item.amount;
    } catch (error) {
      console.error('Error getting Razorpay price amount:', error);
      throw new Error('Failed to get Razorpay price amount');
    }
  }

  /**
   * Create Stripe checkout session for subscriptions
   */
  async createStripeCheckoutSession({
    priceId,
    customerId = null,
    customerEmail = null,
    successUrl,
    cancelUrl,
    metadata = {},
    mode = 'subscription',
    allowPromotionCodes = true,
    subscriptionData = {}
  }) {
    try {
      const sessionData = {
        mode: mode,
        payment_method_types: ['card'],
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: metadata,
        allow_promotion_codes: allowPromotionCodes,
      };

      // Add customer information
      if (customerId) {
        sessionData.customer = customerId;
      } else if (customerEmail) {
        sessionData.customer_email = customerEmail;
      }

      // Add subscription-specific data
      if (mode === 'subscription') {
        // Transfer checkout session metadata to subscription metadata
        const subscriptionMetadata = {
          ...subscriptionData.metadata || {},
          ...metadata  // Checkout session metadata takes precedence
        };
        
        sessionData.subscription_data = {
          ...subscriptionData,
          metadata: subscriptionMetadata
        };
      }

      const session = await stripe.checkout.sessions.create(sessionData);

      return {
        id: session.id,
        url: session.url,
        payment_status: session.payment_status,
        status: session.status,
        customer: session.customer,
        customer_email: session.customer_email,
        subscription: session.subscription,
        mode: session.mode,
        created: new Date(session.created * 1000),
        expires_at: new Date(session.expires_at * 1000),
        metadata: session.metadata
      };
    } catch (error) {
      console.error('Error creating Stripe checkout session:', error);
      throw new Error(`Failed to create Stripe checkout session: ${error.message}`);
    }
  }

  /**
   * Create Stripe checkout session for one-time payments (boosters)
   */
  async createStripeOneTimeCheckoutSession({
    priceId,
    customerId = null,
    customerEmail = null,
    successUrl,
    cancelUrl,
    metadata = {},
    allowPromotionCodes = true
  }) {
    return this.createStripeCheckoutSession({
      priceId,
      customerId,
      customerEmail,
      successUrl,
      cancelUrl,
      metadata,
      mode: 'payment',
      allowPromotionCodes
    });
  }

  /**
   * Retrieve Stripe checkout session
   */
  async getStripeCheckoutSession(sessionId, expand = []) {
    try {
      const expandOptions = expand.length > 0 ? { expand } : {};
      const session = await stripe.checkout.sessions.retrieve(sessionId, expandOptions);

      return {
        id: session.id,
        payment_status: session.payment_status,
        status: session.status,
        customer: session.customer,
        customer_email: session.customer_email,
        customer_details: session.customer_details,
        subscription: session.subscription,
        payment_intent: session.payment_intent,
        invoice: session.invoice,
        line_items: session.line_items,
        mode: session.mode,
        amount_total: session.amount_total,
        amount_subtotal: session.amount_subtotal,
        currency: session.currency,
        created: new Date(session.created * 1000),
        expires_at: new Date(session.expires_at * 1000),
        metadata: session.metadata,
        success_url: session.success_url,
        cancel_url: session.cancel_url
      };
    } catch (error) {
      console.error('Error retrieving Stripe checkout session:', error);
      throw new Error(`Failed to retrieve Stripe checkout session: ${error.message}`);
    }
  }

  /**
   * List Stripe checkout sessions
   */
  async listStripeCheckoutSessions(limit = 10, starting_after = null, created = null) {
    try {
      const params = { limit };
      
      if (starting_after) {
        params.starting_after = starting_after;
      }
      
      if (created) {
        params.created = created;
      }

      const sessions = await stripe.checkout.sessions.list(params);

      return {
        data: sessions.data.map(session => ({
          id: session.id,
          payment_status: session.payment_status,
          status: session.status,
          customer: session.customer,
          customer_email: session.customer_email,
          subscription: session.subscription,
          mode: session.mode,
          amount_total: session.amount_total,
          currency: session.currency,
          created: new Date(session.created * 1000),
          expires_at: new Date(session.expires_at * 1000),
          metadata: session.metadata
        })),
        has_more: sessions.has_more,
        object: sessions.object,
        url: sessions.url
      };
    } catch (error) {
      console.error('Error listing Stripe checkout sessions:', error);
      throw new Error(`Failed to list Stripe checkout sessions: ${error.message}`);
    }
  }

  /**
   * Expire a Stripe checkout session
   */
  async expireStripeCheckoutSession(sessionId) {
    try {
      const session = await stripe.checkout.sessions.expire(sessionId);

      return {
        id: session.id,
        status: session.status,
        payment_status: session.payment_status,
        expires_at: new Date(session.expires_at * 1000)
      };
    } catch (error) {
      console.error('Error expiring Stripe checkout session:', error);
      throw new Error(`Failed to expire Stripe checkout session: ${error.message}`);
    }
  }
}

export default new GatewayBillingService();
