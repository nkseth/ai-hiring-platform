/**
 * Webhook event handlers for billing and payment processing
 * Handles Stripe webhooks and other payment gateway events
 */

import CreditManagementService from './creditManagementService.js';

/**
 * Map Stripe subscription status to our SubscriptionStatus enum
 * @param {string} stripeStatus - Stripe subscription status
 * @returns {string} Mapped enum value
 */
function mapStripeStatusToEnum(stripeStatus) {
  switch(stripeStatus.toLowerCase()) {
    case 'active':
      return 'ACTIVE';
    case 'canceled':
    case 'cancelled':
      return 'CANCELLED';
    case 'incomplete_expired':
    case 'past_due':
    case 'unpaid':
      return 'EXPIRED';
    case 'trialing':
      return 'TRIAL';
    default:
      return 'SUSPENDED'; // Safe default for unknown statuses
  }
}

/**
 * Helper function to get combined metadata from subscription, checkout session, and plan
 * @param {Object} subscription - Stripe subscription object
 * @param {Object} fastify - Fastify instance
 * @returns {Object} Combined metadata object
 */
async function getCombinedSubscriptionMetadata(subscription, fastify) {
  const subscriptionMetadata = subscription.metadata || {};
  
  // Get checkout session metadata if this subscription was created via checkout
  let checkoutSessionMetadata = {};
  let planMetadata = {};
  
  try {
    const stripeModule = (await import('stripe')).default;
    const stripeClient = new stripeModule(process.env.STRIPE_SECRET_KEY);
    
    // Look for checkout sessions that created this subscription
    const checkoutSessions = await stripeClient.checkout.sessions.list({
      subscription: subscription.id,
      limit: 1
    });
    
    if (checkoutSessions.data.length > 0) {
      const checkoutSession = checkoutSessions.data[0];
      checkoutSessionMetadata = checkoutSession.metadata || {};
      
      console.log('Found originating checkout session:', {
        subscriptionId: subscription.id,
        sessionId: checkoutSession.id,
        sessionMetadata: checkoutSessionMetadata,
        sessionMetadataKeys: Object.keys(checkoutSessionMetadata)
      });
    }

    // Get plan metadata from subscription items
    const planItem = subscription.items?.data?.[0];
    const price = planItem?.price;
    const plan = planItem?.plan;
    
    // Extract product ID and get plan metadata
    let productId = null;
    if (price && typeof price.product === 'string') {
      productId = price.product;
    } else if (price && typeof price.product === 'object' && price.product?.id) {
      productId = price.product.id;
    } else if (plan && typeof plan.product === 'string') {
      productId = plan.product;
    } else if (plan && typeof plan.product === 'object' && plan.product?.id) {
      productId = plan.product.id;
    }

    // Get plan metadata - always fetch from Stripe API since webhook data may be incomplete
    let priceMetadata = {};
    let productMetadata = {};

    // First try to get price metadata from webhook, but if empty, fetch from API
    const webhookPriceMetadata = price?.metadata || plan?.metadata || {};
    
    if (webhookPriceMetadata && Object.keys(webhookPriceMetadata).length > 0) {
      priceMetadata = webhookPriceMetadata;
      console.log('Using price metadata from webhook payload:', { priceMetadata });
    } else if (price?.id || plan?.id) {
      // Webhook price/plan metadata is empty, fetch from Stripe API
      try {
        const priceId = price?.id || plan?.id;
        const expandedPrice = await stripeClient.prices.retrieve(priceId, { 
          expand: ['product'] 
        });
        priceMetadata = expandedPrice.metadata || {};
        
        // Also get product metadata from expanded price
        if (expandedPrice.product && typeof expandedPrice.product === 'object') {
          productMetadata = expandedPrice.product.metadata || {};
        }
        
        console.log('Retrieved price and product metadata from Stripe API:', {
          priceId,
          priceMetadata,
          productMetadata
        });
      } catch (priceErr) {
        console.warn('Could not retrieve price metadata from API:', {
          priceId: price?.id || plan?.id,
          error: priceErr.message
        });
      }
    }

    // If we still don't have product metadata and have a productId, fetch it separately
    if ((!productMetadata || Object.keys(productMetadata).length === 0) && productId) {
      try {
        const product = await stripeClient.products.retrieve(productId);
        productMetadata = product.metadata || {};
        console.log('Retrieved product metadata separately:', { productId, productMetadata });
      } catch (prodErr) {
        console.warn('Could not retrieve product metadata:', {
          productId,
          error: prodErr.message
        });
      }
    }

    // Prefer price metadata over product metadata, but use product as fallback
    planMetadata = (priceMetadata && Object.keys(priceMetadata).length > 0) ? priceMetadata : productMetadata;

    console.log('Plan metadata analysis:', {
      subscriptionId: subscription.id,
      webhookPriceId: price?.id || plan?.id,
      webhookPriceMetadata: price?.metadata || plan?.metadata || {},
      webhookPriceMetadataEmpty: !price?.metadata || Object.keys(price?.metadata || {}).length === 0,
      retrievedPriceMetadata: priceMetadata,
      retrievedProductMetadata: productMetadata,
      finalPlanMetadata: planMetadata,
      planMetadataKeys: Object.keys(planMetadata),
      productId
    });

  } catch (error) {
    console.warn('Could not retrieve checkout session or plan metadata for subscription:', {
      subscriptionId: subscription.id,
      error: error.message
    });
  }

  // Combine metadata: subscription -> checkout session -> plan (later takes precedence)
  const combinedMetadata = {
    ...subscriptionMetadata,
    ...checkoutSessionMetadata,
    ...planMetadata
  };

  console.log('Combined subscription metadata:', {
    subscriptionId: subscription.id,
    subscriptionMetadata: subscription.metadata,
    checkoutMetadata: checkoutSessionMetadata,
    planMetadata,
    combinedMetadata,
    combinedMetadataKeys: Object.keys(combinedMetadata)
  });
  
  return combinedMetadata;
}

/**
 * Helper function to get combined metadata from payment intent and related checkout session/subscription
 * @param {Object} paymentIntent - Stripe payment intent object
 * @param {Object} fastify - Fastify instance
 * @returns {Object} Combined metadata object
 */
async function getCombinedPaymentMetadata(paymentIntent, fastify) {
  const paymentMetadata = paymentIntent.metadata || {};
  
  // Get checkout session metadata if this payment was created via checkout
  let checkoutSessionMetadata = {};
  let subscriptionMetadata = {};
  
  try {
    const stripeModule = (await import('stripe')).default;
    const stripeClient = new stripeModule(process.env.STRIPE_SECRET_KEY);
    
    // Look for checkout sessions that created this payment intent
    const checkoutSessions = await stripeClient.checkout.sessions.list({
      payment_intent: paymentIntent.id,
      limit: 1
    });
    
    if (checkoutSessions.data.length > 0) {
      const checkoutSession = checkoutSessions.data[0];
      checkoutSessionMetadata = checkoutSession.metadata || {};
      
      // If the checkout session has a subscription, get subscription metadata too
      if (checkoutSession.subscription) {
        try {
          const subscription = await stripeClient.subscriptions.retrieve(checkoutSession.subscription);
          subscriptionMetadata = subscription.metadata || {};
        } catch (error) {
          console.warn('Could not retrieve subscription for payment intent:', {
            paymentIntentId: paymentIntent.id,
            subscriptionId: checkoutSession.subscription,
            error: error.message
          });
        }
      }
      
      console.log('Found originating checkout session for payment:', {
        paymentIntentId: paymentIntent.id,
        sessionId: checkoutSession.id,
        sessionMetadata: checkoutSessionMetadata,
        subscriptionMetadata: subscriptionMetadata
      });
    }
  } catch (error) {
    console.warn('Could not retrieve checkout session for payment intent:', {
      paymentIntentId: paymentIntent.id,
      error: error.message
    });
  }

  // Combine metadata (payment -> subscription -> checkout session, with later taking precedence)
  const combinedMetadata = {
    ...subscriptionMetadata,
    ...paymentMetadata,
    ...checkoutSessionMetadata
  };

  console.log('Combined payment metadata:', {
    paymentIntentId: paymentIntent.id,
    paymentMetadata,
    subscriptionMetadata,
    checkoutSessionMetadata,
    combinedMetadata,
    combinedMetadataKeys: Object.keys(combinedMetadata)
  });

  return combinedMetadata;
}

/**
 * Map subscription/payment statuses to valid PaymentStatusEnum values
 * @param {string} status - Status from payment gateway
 * @returns {string} Valid PaymentStatusEnum value
 */
function mapToPaymentStatusEnum(status) {
  const statusLower = status.toLowerCase();
  
  switch (statusLower) {
    case 'active':
    case 'completed':
    case 'succeeded':
      return 'COMPLETED';
    case 'failed':
    case 'cancelled':
    case 'canceled':
    case 'past_due':
    case 'unpaid':
      return 'FAILED';
    case 'pending':
    case 'processing':
      return 'PENDING';
    case 'refunded':
      return 'REFUNDED';
    default:
      return 'PENDING'; // Safe default
  }
}

// Define CoreServiceEnum for webhook processing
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


export async function handlePaymentSucceeded(fastify, event) {
  const paymentIntent = event.data.object;
  console.log(paymentIntent);
  try {
    // Get combined metadata from payment intent, subscription, and checkout session
    const combinedMetadata = await getCombinedPaymentMetadata(paymentIntent, fastify);
    let organizationId = combinedMetadata.organizationId || combinedMetadata.organization_id;
    if (organizationId && typeof organizationId === 'string') {
      organizationId = parseInt(organizationId);
    }
    const billingPlanId = combinedMetadata.billing_plan_id;
    const customerId = paymentIntent.customer;
    
    // Validate required fields
    if (!customerId) {
      throw new Error('Customer ID missing from payment intent');
    }
    
    let organization = null;
    if (organizationId) {
      organization = await fastify.prisma.organizations.findUnique({
        where: { id: organizationId }
      });
    } else if (customerId) {
      // If no organization_id in metadata, try to find by customer ID
      organization = await fastify.prisma.organizations.findFirst({
        where: { paymentGatewayCustomerID: customerId }
      });
    }
    
    if (!organization) {
      return;
    }
    

    // Update organization billing status
    await fastify.prisma.organizations.update({
      where: { id: organization.id },
      data: {
        isPaid: true,
        lastPaymentDate: new Date(),
        paymentStatus: 'COMPLETED',
        paymentGatewayCustomerID: customerId
      },
    });
    
    // Create billing transaction record
    const transactionData = {
      organizationId: organization.id,
      amount: paymentIntent.amount / 100, // Convert from cents
      currency: paymentIntent.currency.toUpperCase(),
      status: 'COMPLETED',
      gatewayType: 'STRIPE',
      gatewayTransactionId: paymentIntent.id,
      gatewayData: JSON.stringify(paymentIntent)
    };
    
    // Add billing plan ID if available
    if (billingPlanId) {
      transactionData.billingPlanId = billingPlanId;
    }
    
    await fastify.prisma.billingTransaction.create({
      data: transactionData
    });
    
    // If this is a subscription payment, look for description patterns
    if (paymentIntent.description && paymentIntent.description.toLowerCase().includes('subscription')) {
      // Handle subscription-related credit allocation
      const creditService = new CreditManagementService(fastify.prisma);
      
      // Try to determine plan type from payment intent data
      const planType = creditService.getPlanType(paymentIntent.statement_descriptor || 'default');
      
      // Check if there are credits in combinedMetadata first (unlikely but possible)
      const hasCreditsInCombinedMetadata = Object.keys(combinedMetadata || {}).some(key => key.endsWith('_credits'));
      
      if (hasCreditsInCombinedMetadata) {
        await creditService.addCreditsToOrganization(
          organization.id,
          combinedMetadata,
          paymentIntent.id,
          planType
        );
        
        console.log(`Added credits for organization ${organization.id} based on payment ${paymentIntent.id} using combined metadata`);
      } else {
        // No credits in combined metadata, need to fetch plan metadata from Stripe
        // This typically happens because payment webhooks don't include product metadata
        console.log(`No credits found in combined metadata for payment ${paymentIntent.id}, would need to fetch plan metadata from Stripe if required`);
        
        // Note: For proper credit allocation, we would need to:
        // 1. Find the subscription associated with this payment
        // 2. Get the subscription's price/product metadata from Stripe
        // 3. Apply credits based on that metadata
        // However, credits are typically handled by subscription.created webhooks, not payment webhooks
      }
    }
    
    console.log(`Successfully processed payment for organization ${organization.id}`, {
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency
    });
    
  } catch (error) {
    console.error(`Error handling payment succeeded: ${error.message}`, {
      paymentIntentId: paymentIntent.id,
      error: error.stack
    });
    throw error;
  }
}

/**
 * Handle failed payment events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handlePaymentFailed(fastify, event) {
  const paymentIntent = event.data.object;
  
  try {
    console.log(`Payment failed: ${paymentIntent.id}`, {
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      customerId: paymentIntent.customer,
      status: paymentIntent.status,
      failureReason: paymentIntent.last_payment_error?.message
    });
    
    // Get combined metadata from payment intent, subscription, and checkout session
    const combinedMetadata = await getCombinedPaymentMetadata(paymentIntent, fastify);
    let organizationId = combinedMetadata.organizationId || combinedMetadata.organization_id;
    if (organizationId && typeof organizationId === 'string') {
      organizationId = parseInt(organizationId);
    }
    const billingPlanId = combinedMetadata.billing_plan_id;
    const customerId = paymentIntent.customer;
    
    // Validate required fields
    if (!customerId) {
      throw new Error('Customer ID missing from payment intent');
    }
    
    // Try to find organization by metadata first, then by customer ID
    let organization = null;
    if (organizationId) {
      organization = await fastify.prisma.organizations.findUnique({
        where: { id: organizationId }
      });
    } else if (customerId) {
      organization = await fastify.prisma.organizations.findFirst({
        where: { paymentGatewayCustomerID: customerId }
      });
    }
    
    if (!organization) {
      console.warn(`No organization found for failed payment ${paymentIntent.id}`, {
        organizationId,
        customerId
      });
      return;
    }
    
    // Extract payment method and failure details
    const paymentMethodId = paymentIntent.payment_method;
    const latestChargeId = paymentIntent.latest_charge;
    const failureReason = paymentIntent.last_payment_error?.message || 'Payment failed';
    
    // Create failed transaction record
    const transactionData = {
      organizationId: organization.id,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency.toUpperCase(),
      status: 'FAILED',
      gatewayType: 'STRIPE',
      gatewayTransactionId: paymentIntent.id,
      gatewayData: JSON.stringify(paymentIntent),
      failureReason: failureReason
    };
    
    // Add billing plan ID if available
    if (billingPlanId) {
      transactionData.billingPlanId = billingPlanId;
    }
    
    await fastify.prisma.billingTransaction.create({
      data: transactionData
    });
    
    // Update organization payment status
    await fastify.prisma.organizations.update({
      where: { id: organization.id },
      data: {
        paymentStatus: 'FAILED',
        paymentGatewayCustomerID: customerId
      },
    });
    
    console.log(`Recorded failed payment for organization ${organization.id}`, {
      paymentIntentId: paymentIntent.id,
      failureReason: failureReason
    });
    
  } catch (error) {
    console.error(`Error handling payment failed: ${error.message}`, {
      paymentIntentId: paymentIntent.id,
      error: error.stack
    });
    throw error;
  }
}

export async function handleSubscriptionCreated(fastify, event) {
  const subscription = event.data.object;
  
  try {

    const metadata = subscription.metadata || {};
    const customerId = subscription.customer;

    // Get combined metadata from subscription and checkout session
    const combinedMetadata = await getCombinedSubscriptionMetadata(subscription, fastify);

    // Now determine organization using combined metadata
    let organizationId = combinedMetadata.organizationId || combinedMetadata.organization_id;
    if (organizationId && typeof organizationId === 'string') {
      organizationId = parseInt(organizationId);
    }
    const billingPlanId = combinedMetadata.billing_plan_id;
    
    // If no organization ID in combined metadata, try to find by customer ID
    let organization = null;
    if (organizationId) {
      organization = await fastify.prisma.organizations.findUnique({
        where: { id: organizationId }
      });
    } else if (customerId) {
      organization = await fastify.prisma.organizations.findFirst({
        where: { paymentGatewayCustomerID: customerId }
      });
      if (organization) {
        organizationId = organization.id;
      }
    }
    
    if (!organization) {
      console.warn(`No organization found for subscription ${subscription.id}`, {
        customerId,
        subscriptionMetadata: metadata,
        combinedMetadata: combinedMetadata
      });
      return;
    }

    const creditService = new CreditManagementService(fastify.prisma);
    
    if (!organization) {
      console.warn(`No organization found for subscription ${subscription.id}`, {
        customerId,
        metadata
      });
      return;
    }
    
    // Get plan details from subscription items to extract product ID first
    const planItem = subscription.items.data[0];
    const price = planItem?.price;
    const plan = planItem?.plan;
    // Extract product ID from price/plan
    let productId = null;
    if (price && typeof price.product === 'string') {
      productId = price.product;
    } else if (price && typeof price.product === 'object' && price.product?.id) {
      productId = price.product.id;
    } else if (plan && typeof plan.product === 'string') {
      productId = plan.product;
    } else if (plan && typeof plan.product === 'object' && plan.product?.id) {
      productId = plan.product.id;
    }

    // Determine plan type - default to subscription since this is a subscription event
    const planType = 'subscription';
    
    // Create subscription record
    // Extract period dates from subscription items or fallback to subscription level
    const subscriptionItem = subscription.items?.data?.[0];
    const currentPeriodStart = subscription.current_period_start || subscriptionItem?.current_period_start || subscription.billing_cycle_anchor;
    const currentPeriodEnd = subscription.current_period_end || subscriptionItem?.current_period_end;
    
    // Validate dates before creating Date objects
    if (!currentPeriodStart || !currentPeriodEnd) {
      throw new Error(`Missing period dates for subscription ${subscription.id}. Start: ${currentPeriodStart}, End: ${currentPeriodEnd}`);
    }
    
    await fastify.prisma.billingSubscription.create({
      data: {
        organizationId: organization.id,
        billingPlanId: billingPlanId || productId, // Use product ID as fallback
        gatewayType: 'STRIPE',
        gatewaySubscriptionId: subscription.id,
        status: mapStripeStatusToEnum(subscription.status),
        currentPeriodStart: new Date(currentPeriodStart * 1000),
        currentPeriodEnd: new Date(currentPeriodEnd * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
        gatewayData: JSON.stringify(subscription),
      },
    });
    
    // Add credits to organization based on product metadata from Stripe
    let creditsAdded = false;

    // Log what metadata we have available from all sources
    console.log('Metadata analysis for subscription:', {
      subscriptionId: subscription.id,
      subscriptionMetadata: metadata,
      subscriptionMetadataKeys: Object.keys(metadata),
      combinedMetadata: combinedMetadata,
      combinedMetadataKeys: Object.keys(combinedMetadata),
      priceId: price?.id,
      priceMetadata: price?.metadata,
      priceMetadataKeys: price?.metadata ? Object.keys(price?.metadata) : [],
      planId: plan?.id,
      planMetadata: plan?.metadata,
      planMetadataKeys: plan?.metadata ? Object.keys(plan?.metadata) : [],
      productId: typeof price?.product === 'string' ? price?.product : price?.product?.id,
      productExpanded: typeof price?.product === 'object',
      productMetadata: typeof price?.product === 'object' ? price?.product?.metadata : null
    });

    // First try to use combined metadata (subscription + checkout session) if it has credit information
    const hasCreditsInMetadata = Object.keys(combinedMetadata || {}).some(key => key.endsWith('_credits'));

    if (hasCreditsInMetadata) {
      await creditService.addCreditsToOrganization(
        organization.id,
        combinedMetadata,
        subscription.id,
        planType
      );
      creditsAdded = true;

      console.log(`Added credits from combined metadata for organization ${organization.id}`, {
        metadataSource: 'subscription_and_checkout_session',
        creditsKeys: Object.keys(combinedMetadata).filter(key => key.endsWith('_credits'))
      });
    } else {
      // Resolve product metadata from multiple potential sources: price.metadata, expanded price.product, or product retrieved from Stripe
      try {
        const stripeModule = (await import('stripe')).default;
        const stripeClient = new stripeModule(process.env.STRIPE_SECRET_KEY);

        // 1) price.metadata may exist
        const priceMetadata = price?.metadata || plan?.metadata || {};

        if (priceMetadata && Object.keys(priceMetadata).length > 0) {
          console.log('Found metadata on price/plan object in subscription', { priceId: price?.id || null, metadata: priceMetadata });
        }

        // 2) price.product may be expanded object or an ID
        let productObj = null;
        if (price && typeof price.product === 'object' && price.product?.id) {
          productObj = price.product;
          console.log('Price.product is already expanded in the webhook payload', { productId, productObj });
        } else if (price && typeof price.product === 'string') {
          // price.product is an ID - prefer to expand via prices.retrieve with expand: ['product'] to avoid a second API call
          try {
            const expandedPrice = await stripeClient.prices.retrieve(price.id, { expand: ['product'] });
            productObj = expandedPrice.product || null;
            console.log('Expanded price via Stripe API to obtain product', { priceId: price.id, productId, productObj: productObj ? 'object' : 'id' });
          } catch (expandErr) {
            console.warn('Failed to expand price.product; falling back to product ID and separate product retrieval', { priceId: price.id, priceProduct: price.product, error: expandErr.message });
          }
        } else if (plan && typeof plan.product === 'object' && plan.product?.id) {
          productObj = plan.product;
        }

        // 3) If we don't yet have a product object but have a productId, retrieve the product
        let productMetadata = {};
        if (productObj && productObj.metadata && Object.keys(productObj.metadata).length > 0) {
          productMetadata = productObj.metadata;
        } else if (productId) {
          try {
            const product = await stripeClient.products.retrieve(productId);
            productMetadata = product.metadata || {};
            productObj = product;
            console.log('Retrieved product from Stripe to obtain metadata', { productId, metadataKeys: Object.keys(productMetadata) });
          } catch (prodErr) {
            console.error('Error retrieving product from Stripe', { productId, error: prodErr.message });
          }
        }

        // If price metadata exists and product metadata is empty, prefer price metadata
        const effectiveMetadata = (priceMetadata && Object.keys(priceMetadata).length > 0) ? priceMetadata : productMetadata;

        if (effectiveMetadata && Object.keys(effectiveMetadata).length > 0) {
          console.log('Resolved effective metadata for subscription', { subscriptionId: subscription.id, productId, source: priceMetadata && Object.keys(priceMetadata).length > 0 ? 'price' : 'product', keys: Object.keys(effectiveMetadata) });

          // Transform keys if they are service names (e.g., 'SCREENING' -> 'SCREENING_credits')
          const transformedMetadata = {};
          for (const [key, value] of Object.entries(effectiveMetadata)) {
            const upperKey = key.toUpperCase();
            if (Object.values(CoreServiceEnum).includes(upperKey)) {
              transformedMetadata[`${upperKey}_credits`] = value.toString();
            } else if (key.endsWith('_credits')) {
              // Already in expected format
              transformedMetadata[key] = value.toString();
            } else {
              console.log('Skipping metadata key that is not a recognized service or credits key', { key });
            }
          }

          if (Object.keys(transformedMetadata).length > 0) {
            await creditService.addCreditsToOrganization(
              organization.id,
              transformedMetadata,
              subscription.id,
              planType
            );
            creditsAdded = true;
            console.log('Added credits based on resolved metadata', { organizationId: organization.id, subscriptionId: subscription.id, transformedMetadataKeys: Object.keys(transformedMetadata) });
          } else {
            console.warn('Resolved metadata contained no recognizable credit entries after transformation', { subscriptionId: subscription.id, productId, effectiveMetadata });
          }
        } else {
          console.warn('No metadata present on subscription/price/product to allocate credits', { subscriptionId: subscription.id, productId });
        }
      } catch (stripeError) {
        console.error(`Error resolving product/price metadata from Stripe: ${stripeError.message}`, {
          subscriptionId: subscription.id,
          error: stripeError.stack
        });

        console.warn(`No credits allocated due to Stripe API error for subscription ${subscription.id}`, {
          organizationId: organization.id,
          productId
        });
      }
    }
    
    // Update organization subscription status
    await fastify.prisma.organizations.update({
      where: { id: organization.id },
      data: {
        isPaid: true,
        paymentStatus: 'COMPLETED',
        subscriptionStatus: mapStripeStatusToEnum(subscription.status),
        paymentGatewayCustomerID: customerId
      },
    });
    
    console.log(`Created subscription for organization ${organization.id}`, {
      subscriptionId: subscription.id,
      creditsAdded,
      planType,
      planAmount: (plan?.amount || price?.unit_amount || 0) / 100
    });
    
  } catch (error) {
    console.error(`Error handling subscription created: ${error.message}`, {
      subscriptionId: subscription.id,
      error: error.stack
    });
    throw error;
  }
}

/**
 * Handle subscription updated events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handleSubscriptionUpdated(fastify, event) {
  const subscription = event.data.object;
  
  try {
    console.log(`Subscription updated: ${subscription.id}`);
    
    // Find existing subscription record
    const existingSubscription = await fastify.prisma.billingSubscription.findFirst({
      where: {
        gatewaySubscriptionId: subscription.id,
        gatewayType: 'STRIPE',
      },
    });
    
    if (existingSubscription) {
      // Get combined metadata from subscription and checkout session
      const combinedMetadata = await getCombinedSubscriptionMetadata(subscription, fastify);
      const organizationId = parseInt(combinedMetadata.organizationId || combinedMetadata.organization_id || existingSubscription.organizationId);
      
      // Initialize credit management service
      const creditService = new CreditManagementService(fastify.prisma);
      
      // Check if this is a renewal (new billing period)
      const subscriptionItemRenewal = subscription.items?.data?.[0];
      const currentPeriodStartRenewal = subscription.current_period_start || subscriptionItemRenewal?.current_period_start || subscription.billing_cycle_anchor;
      
      const isRenewal = currentPeriodStartRenewal && currentPeriodStartRenewal > 
        Math.floor(new Date(existingSubscription.currentPeriodStart).getTime() / 1000);
      
      if (isRenewal) {
        // Get plan details from subscription items
        const planItem = subscription.items.data[0];
        const price = planItem?.price;
        const product = price?.product;
        
        // Determine plan type from statement descriptor
        const statementDescriptor = product?.statement_descriptor || metadata.statement_descriptor;
        const planType = creditService.getPlanType(statementDescriptor);
        
        // For subscription renewals, reset and add new credits
        if (planType === 'subscription') {
          await creditService.addCreditsToOrganization(
            organizationId,
            combinedMetadata,
            subscription.id,
            planType
          );
          
          console.log(`Renewed subscription credits for organization ${organizationId}`, {
            combinedMetadataKeys: Object.keys(combinedMetadata)
          });
        }
      }
      
      // Update subscription record
      // Extract period dates from subscription items or fallback to subscription level
      const subscriptionItemUpdated = subscription.items?.data?.[0];
      const currentPeriodStartUpdated = subscription.current_period_start || subscriptionItemUpdated?.current_period_start || subscription.billing_cycle_anchor;
      const currentPeriodEndUpdated = subscription.current_period_end || subscriptionItemUpdated?.current_period_end;
      
      await fastify.prisma.billingSubscription.update({
        where: { id: existingSubscription.id },
        data: {
          status: mapStripeStatusToEnum(subscription.status),
          currentPeriodStart: currentPeriodStartUpdated ? new Date(currentPeriodStartUpdated * 1000) : existingSubscription.currentPeriodStart,
          currentPeriodEnd: currentPeriodEndUpdated ? new Date(currentPeriodEndUpdated * 1000) : existingSubscription.currentPeriodEnd,
          cancelAtPeriodEnd: subscription.cancel_at_period_end,
          gatewayData: JSON.stringify(subscription),
        },
      });
      
      // Update organization status
      await fastify.prisma.organizations.update({
        where: { id: organizationId },
        data: {
          isPaid: subscription.status === 'active',
          paymentStatus: mapToPaymentStatusEnum(subscription.status),
          subscriptionStatus: mapStripeStatusToEnum(subscription.status),
        },
      });
      
      console.log(`Updated subscription for organization ${organizationId}`);
    }
  } catch (error) {
    console.error(`Error handling subscription updated: ${error.message}`);
    throw error;
  }
}

/**
 * Handle subscription deleted/cancelled events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handleSubscriptionDeleted(fastify, event) {
  const subscription = event.data.object;
  
  try {
    console.log(`Subscription deleted: ${subscription.id}`);
    
    // Find existing subscription record
    const existingSubscription = await fastify.prisma.billingSubscription.findFirst({
      where: {
        gatewaySubscriptionId: subscription.id,
        gatewayType: 'STRIPE',
      },
    });
    
    if (existingSubscription) {
      // Initialize credit management service
      const creditService = new CreditManagementService(fastify.prisma);
      
      // Clear ALL credits (subscription + booster) when subscription is cancelled
      await creditService.clearAllCredits(
        existingSubscription.organizationId,
        subscription.id
      );
      
      // Update subscription status to cancelled
      await fastify.prisma.billingSubscription.update({
        where: { id: existingSubscription.id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          gatewayData: JSON.stringify(subscription),
        },
      });
      
      // Update organization status
      await fastify.prisma.organizations.update({
        where: { id: existingSubscription.organizationId },
        data: {
          isPaid: false,
          paymentStatus: 'FAILED',
          subscriptionStatus: 'CANCELLED',
        },
      });
      
      console.log(`Cancelled subscription and cleared all credits for organization ${existingSubscription.organizationId}`);
    }
  } catch (error) {
    console.error(`Error handling subscription deleted: ${error.message}`);
    throw error;
  }
}

/**
 * Handle invoice payment succeeded events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handleInvoicePaymentSucceeded(fastify, event) {
  const invoice = event.data.object;
  
  try {
    console.log(`Invoice payment succeeded: ${invoice.id}`);
    
    const subscriptionId = invoice.subscription;
    if (subscriptionId) {
      // Find subscription record
      const subscription = await fastify.prisma.billingSubscription.findFirst({
        where: {
          gatewaySubscriptionId: subscriptionId,
          gatewayType: 'STRIPE',
        },
      });
      
      if (subscription) {
        // Create billing transaction record
        await fastify.prisma.billingTransaction.create({
          data: {
            organizationId: subscription.organizationId,
            billingPlanId: subscription.billingPlanId,
            amount: invoice.amount_paid / 100,
            currency: invoice.currency.toUpperCase(),
            status: 'COMPLETED',
            gatewayType: 'STRIPE',
            gatewayTransactionId: invoice.payment_intent,
            gatewayData: JSON.stringify(invoice),
            invoiceId: invoice.id,
          },
        });
        
        // Update organization last payment date
        await fastify.prisma.organizations.update({
          where: { id: subscription.organizationId },
          data: {
            lastPaymentDate: new Date(),
          },
        });
        
        console.log(`Recorded invoice payment for organization ${subscription.organizationId}`);
      }
    }
  } catch (error) {
    console.error(`Error handling invoice payment succeeded: ${error.message}`);
    throw error;
  }
}

/**
 * Handle invoice payment failed events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handleInvoicePaymentFailed(fastify, event) {
  const invoice = event.data.object;
  
  try {
    console.log(`Invoice payment failed: ${invoice.id}`);
    
    const subscriptionId = invoice.subscription;
    if (subscriptionId) {
      // Find subscription record
      const subscription = await fastify.prisma.billingSubscription.findFirst({
        where: {
          gatewaySubscriptionId: subscriptionId,
          gatewayType: 'STRIPE',
        },
      });
      
      if (subscription) {
        // Create failed transaction record
        await fastify.prisma.billingTransaction.create({
          data: {
            organizationId: subscription.organizationId,
            billingPlanId: subscription.billingPlanId,
            amount: invoice.amount_due / 100,
            currency: invoice.currency.toUpperCase(),
            status: 'FAILED',
            gatewayType: 'STRIPE',
            gatewayTransactionId: invoice.payment_intent,
            gatewayData: JSON.stringify(invoice),
            invoiceId: invoice.id,
            failureReason: 'Invoice payment failed',
          },
        });
        
        // Update organization payment status if this is a critical failure
        if (invoice.attempt_count >= 3) {
          await fastify.prisma.organizations.update({
            where: { id: subscription.organizationId },
            data: {
              paymentStatus: 'FAILED',
            },
          });
        }
        
        console.log(`Recorded failed invoice payment for organization ${subscription.organizationId}`);
      }
    }
  } catch (error) {
    console.error(`Error handling invoice payment failed: ${error.message}`);
    throw error;
  }
}

/**
 * Handle checkout session completed events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handleCheckoutSessionCompleted(fastify, event) {
  const session = event.data.object;
  
  try {
    console.log(`Checkout session completed: ${session.id}`);
    
    const metadata = session.metadata || {};
    const organizationId = parseInt(metadata.organizationId);
    const userId = metadata.userId;
    
    if (organizationId) {
      // Initialize credit management service
      const creditService = new CreditManagementService(fastify.prisma);
      
      // Handle credit allocation based on session mode and metadata
      if (session.mode === 'subscription' && session.subscription) {
        // For subscriptions, credits are handled by subscription webhooks
        console.log(`Subscription created via checkout: ${session.subscription}`);
      } else if (session.mode === 'payment') {
        // For one-time payments (boosters), add credits immediately
        
        // Get line items to determine what was purchased
        try {
          const stripe = (await import('stripe')).default;
          const stripeClient = new stripe(process.env.STRIPE_SECRET_KEY);
          
          const lineItems = await stripeClient.checkout.sessions.listLineItems(session.id, {
            expand: ['data.price.product']
          });
          
          // Process each line item for credit allocation
          for (const item of lineItems.data) {
            const product = item.price.product;
            const statementDescriptor = product.statement_descriptor;
            const planType = creditService.getPlanType(statementDescriptor);
            
            if (planType === 'booster') {
              // Add booster credits based on product metadata
              await creditService.addCreditsToOrganization(
                organizationId,
                product.metadata || {},
                null, // No subscription ID for one-time purchases
                'booster'
              );
              
              console.log(`Added booster credits for organization ${organizationId} from product ${product.id}`);
            }
          }
        } catch (stripeError) {
          console.error(`Error fetching checkout session line items: ${stripeError.message}`);
        }
      }
      
      // Update organization status
      await fastify.prisma.organizations.update({
        where: { id: organizationId },
        data: {
          isPaid: true,
          paymentStatus: 'COMPLETED',
          paymentGatewayCustomerID: session.customer || null,
          updatedAt: new Date(),
        },
      });
      
      // Create an audit log entry for the payment
      await fastify.prisma.auditLog.create({
        data: {
          userId: userId ? parseInt(userId) : organizationId, // Use organizationId as fallback if no userId
          organizationId: organizationId,
          action: 'PAYMENT_COMPLETED',
          entityType: 'ORGANIZATION',
          entityId: organizationId.toString(),
          status: 'SUCCESS',
          details: JSON.stringify({
            checkoutSessionId: session.id,
            amount: session.amount_total / 100,
            currency: session.currency,
            mode: session.mode,
            paymentIntent: session.payment_intent,
            subscription: session.subscription,
          }),
        },
      });
      
      console.log(`Processed checkout completion for organization ${organizationId}`);
    }
  } catch (error) {
    console.error(`Error handling checkout session completed: ${error.message}`);
    throw error;
  }
}

/**
 * Handle checkout session async payment succeeded events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handleCheckoutSessionAsyncPaymentSucceeded(fastify, event) {
  const session = event.data.object;
  
  try {
    console.log(`Checkout session async payment succeeded: ${session.id}`);
    
    const metadata = session.metadata || {};
    let organizationId = metadata.organizationId;
    if (organizationId && typeof organizationId === 'string') {
      organizationId = parseInt(organizationId);
    }
    const userId = metadata.userId;
    
    if (organizationId) {
      // Update organization payment status if not already active
      const org = await fastify.prisma.organizations.findUnique({
        where: { id: organizationId },
        select: { paymentStatus: true },
      });
      
      if (org && org.paymentStatus !== 'ACTIVE') {
        await fastify.prisma.organizations.update({
          where: { id: organizationId },
          data: {
            isPaid: true,
            paymentStatus: 'ACTIVE',
            updatedAt: new Date(),
          },
        });
        
        // Create audit log for async payment success
        await fastify.prisma.auditLog.create({
          data: {
            userId: userId ? parseInt(userId) : organizationId, // Use organizationId as fallback
            organizationId: organizationId,
            action: 'ASYNC_PAYMENT_SUCCEEDED',
            entityType: 'ORGANIZATION',
            entityId: organizationId.toString(),
            status: 'SUCCESS',
            details: JSON.stringify({
              checkoutSessionId: session.id,
              amount: session.amount_total / 100,
              currency: session.currency,
              mode: session.mode,
            }),
          },
        });
      }
    }
    
    console.log(`Processed async payment success for session ${session.id}`);
  } catch (error) {
    console.error(`Error handling checkout session async payment succeeded: ${error.message}`);
    throw error;
  }
}

/**
 * Handle checkout session async payment failed events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handleCheckoutSessionAsyncPaymentFailed(fastify, event) {
  const session = event.data.object;
  
  try {
    console.log(`Checkout session async payment failed: ${session.id}`);
    
    const metadata = session.metadata || {};
    let organizationId = metadata.organizationId;
    if (organizationId && typeof organizationId === 'string') {
      organizationId = parseInt(organizationId);
    }
    const userId = metadata.userId;
    
    if (organizationId) {
      // Update organization payment status to failed
      await fastify.prisma.organizations.update({
        where: { id: organizationId },
        data: {
          paymentStatus: 'FAILED',
          updatedAt: new Date(),
        },
      });
      
      // Create audit log for failed payment
      await fastify.prisma.auditLog.create({
        data: {
          userId: userId ? parseInt(userId) : parseInt(organizationId), // Use organizationId as fallback
          organizationId: parseInt(organizationId),
          action: 'PAYMENT_FAILED',
          entityType: 'ORGANIZATION',
          entityId: organizationId.toString(),
          status: 'FAILURE',
          details: JSON.stringify({
            checkoutSessionId: session.id,
            amount: session.amount_total / 100,
            currency: session.currency,
            mode: session.mode,
            failureReason: 'Async payment failed',
          }),
        },
      });
    }
    
    console.log(`Processed async payment failure for session ${session.id}`);
  } catch (error) {
    console.error(`Error handling checkout session async payment failed: ${error.message}`);
    throw error;
  }
}

/**
 * Handle checkout session expired events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handleCheckoutSessionExpired(fastify, event) {
  const session = event.data.object;
  
  try {
    console.log(`Checkout session expired: ${session.id}`);
    
    const metadata = session.metadata || {};
    let organizationId = metadata.organizationId;
    if (organizationId && typeof organizationId === 'string') {
      organizationId = parseInt(organizationId);
    }
    const userId = metadata.userId;
    
    if (organizationId) {
      // Create audit log for expired session
      await fastify.prisma.auditLog.create({
        data: {
          userId: userId ? parseInt(userId) : parseInt(organizationId), // Use organizationId as fallback
          organizationId: parseInt(organizationId),
          action: 'CHECKOUT_SESSION_EXPIRED',
          entityType: 'ORGANIZATION',
          entityId: organizationId.toString(),
          status: 'SUCCESS', // Expiration is a successful event
          details: JSON.stringify({
            checkoutSessionId: session.id,
            amount: session.amount_total / 100,
            currency: session.currency,
            mode: session.mode,
            expiredAt: new Date(),
          }),
        },
      });
    }
    
    console.log(`Logged expired session for ${session.id}`);
  } catch (error) {
    console.error(`Error handling checkout session expired: ${error.message}`);
    throw error;
  }
}

/**
 * Handle customer created events
 * @param {Object} fastify - Fastify instance
 * @param {Object} event - Stripe webhook event
 */
export async function handleCustomerCreated(fastify, event) {
  const customer = event.data.object;
  
  try {
    console.log(`Customer created: ${customer.id}`);
    
    const metadata = customer.metadata || {};
    let organizationId = metadata.organization_id;
    if (organizationId && typeof organizationId === 'string') {
      organizationId = parseInt(organizationId);
    }

    if (organizationId) {
      // Update organization with Stripe customer ID
      await fastify.prisma.organizations.update({
        where: { id: organizationId },
        data: {
          paymentGatewayCustomerID: customer.id,
        },
      });
      
      console.log(`Linked Stripe customer ${customer.id} to organization ${organizationId}`);
    }
  } catch (error) {
    console.error(`Error handling customer created: ${error.message}`);
    throw error;
  }
}

export async function handleCustomerUpdated(fastify, event) {
  const customer = event.data.object;
  
  try {
    console.log(`Customer updated: ${customer.id}`);
    
    // Find organization with this customer ID
    const organization = await fastify.prisma.organizations.findFirst({
      where: { paymentGatewayCustomerID: customer.id },
    });
    
    if (organization) {
      // Update organization data based on customer changes
      const updateData = {};
      
      if (customer.email && customer.email !== organization.email) {
        updateData.email = customer.email;
      }
      
      if (Object.keys(updateData).length > 0) {
        await fastify.prisma.organizations.update({
          where: { id: organization.id },
          data: updateData,
        });
        
        console.log(`Updated organization ${organization.id} from customer data`);
      }
    }
  } catch (error) {
    console.error(`Error handling customer updated: ${error.message}`);
    throw error;
  }
}

export async function handleDefaultEvent(fastify, event) {
  console.log(`Unhandled webhook event: ${event.type}`);
  // Log the event for debugging purposes
  console.log(`Event data: ${JSON.stringify(event, null, 2)}`);
}

export function getWebhookHandler(eventType) {
  const handlers = {
    // Payment Intent Events
    'payment_intent.succeeded': handlePaymentSucceeded,
    'payment_intent.payment_failed': handlePaymentFailed,
    
    // Subscription Events
    'customer.subscription.created': handleSubscriptionCreated,
    'customer.subscription.updated': handleSubscriptionUpdated,
    'customer.subscription.deleted': handleSubscriptionDeleted,
    
    // Invoice Events
    'invoice.payment_succeeded': handleInvoicePaymentSucceeded,
    'invoice.payment_failed': handleInvoicePaymentFailed,
    
    // Checkout Session Events
    'checkout.session.completed': handleCheckoutSessionCompleted,
    'checkout.session.async_payment_succeeded': handleCheckoutSessionAsyncPaymentSucceeded,
    'checkout.session.async_payment_failed': handleCheckoutSessionAsyncPaymentFailed,
    'checkout.session.expired': handleCheckoutSessionExpired,
    
    // Customer Events
    'customer.created': handleCustomerCreated,
    'customer.updated': handleCustomerUpdated,
  };
  
  return handlers[eventType] || handleDefaultEvent;
}
