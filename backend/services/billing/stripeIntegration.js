/**
 * Stripe Payment Integration Service
 * Handles all Stripe-related payment operations
 */

import Stripe from "stripe";

class StripeIntegration {
  constructor() {
    this.stripe = null;
    this.initialize();
  }

  initialize() {
    if (process.env.STRIPE_SECRET_KEY) {
      try {
        this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { 
          apiVersion: "2024-06-20" // Updated to latest API version
        });
        console.log("Stripe initialized successfully");
      } catch (error) {
        console.error("Failed to initialize Stripe:", error);
        this.stripe = null;
      }
    } else {
      console.warn("Stripe not initialized: STRIPE_SECRET_KEY not found");
    }
  }

  // Check if Stripe is available
  isAvailable() {
    return this.stripe !== null;
  }

  // Product Management
  async createProduct({ 
    name, 
    description, 
    metadata = {}, 
    active = true, 
    images = [], 
    statement_descriptor, 
    unit_label 
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const productData = {
        name,
        active,
        metadata,
      };
      
      if (description) productData.description = description;
      if (images.length > 0) productData.images = images;
      if (statement_descriptor) productData.statement_descriptor = statement_descriptor;
      if (unit_label) productData.unit_label = unit_label;

      const product = await this.stripe.products.create(productData);
      return { success: true, productId: product.id, product };
    } catch (error) {
      console.error("Stripe product creation failed:", error);
      return { success: false, error: error.message || "Failed to create Stripe product" };
    }
  }

  async retrieveProduct(productId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const product = await this.stripe.products.retrieve(productId);
      return { success: true, product };
    } catch (error) {
      console.error("Stripe product retrieval failed:", error);
      return { success: false, error: error.message || "Failed to retrieve Stripe product" };
    }
  }

  async updateProduct({ productId, name, description, metadata, active, images }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (metadata !== undefined) updateData.metadata = metadata;
      if (active !== undefined) updateData.active = active;
      if (images !== undefined) updateData.images = images;

      const product = await this.stripe.products.update(productId, updateData);
      return { success: true, product };
    } catch (error) {
      console.error("Stripe product update failed:", error);
      return { success: false, error: error.message || "Failed to update Stripe product" };
    }
  }

  async getProduct(productId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const product = await this.stripe.products.retrieve(productId);
      return { success: true, product };
    } catch (error) {
      console.error("Stripe product retrieval failed:", error);
      return { success: false, error: error.message || "Failed to retrieve Stripe product" };
    }
  }

  async listProducts({ limit = 10, starting_after, ending_before, active } = {}) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const params = { limit };
      if (starting_after) params.starting_after = starting_after;
      if (ending_before) params.ending_before = ending_before;
      if (active !== undefined) params.active = active;

      const products = await this.stripe.products.list(params);
      return { success: true, products: products.data, has_more: products.has_more };
    } catch (error) {
      console.error("Stripe products listing failed:", error);
      return { success: false, error: error.message || "Failed to list Stripe products" };
    }
  }

  async deleteProduct(productId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const deleted = await this.stripe.products.del(productId);
      return { success: true, deleted: deleted.deleted };
    } catch (error) {
      console.error("Stripe product deletion failed:", error);
      return { success: false, error: error.message || "Failed to delete Stripe product" };
    }
  }

  // Price Management
  async createPrice({ 
    currency, 
    product, 
    unit_amount, 
    recurring, 
    metadata = {}, 
    nickname, 
    active = true 
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const priceData = {
        currency: currency.toLowerCase(),
        product,
        active,
        metadata,
      };

      if (unit_amount !== undefined) priceData.unit_amount = unit_amount;
      if (recurring) priceData.recurring = recurring;
      if (nickname) priceData.nickname = nickname;

      const price = await this.stripe.prices.create(priceData);
      return { success: true, priceId: price.id, price };
    } catch (error) {
      console.error("Stripe price creation failed:", error);
      return { success: false, error: error.message || "Failed to create Stripe price" };
    }
  }

  async updatePrice({ priceId, metadata, nickname, active }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const updateData = {};
      if (metadata !== undefined) updateData.metadata = metadata;
      if (nickname !== undefined) updateData.nickname = nickname;
      if (active !== undefined) updateData.active = active;

      const price = await this.stripe.prices.update(priceId, updateData);
      return { success: true, price };
    } catch (error) {
      console.error("Stripe price update failed:", error);
      return { success: false, error: error.message || "Failed to update Stripe price" };
    }
  }

  async getPrice(priceId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const price = await this.stripe.prices.retrieve(priceId);
      return { success: true, price };
    } catch (error) {
      console.error("Stripe price retrieval failed:", error);
      return { success: false, error: error.message || "Failed to retrieve Stripe price" };
    }
  }

  async listPrices({ limit = 10, starting_after, ending_before, active, currency, product } = {}) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const params = { limit };
      if (starting_after) params.starting_after = starting_after;
      if (ending_before) params.ending_before = ending_before;
      if (active !== undefined) params.active = active;
      if (currency) params.currency = currency;
      if (product) params.product = product;

      const prices = await this.stripe.prices.list(params);
      return { success: true, prices: prices.data, has_more: prices.has_more };
    } catch (error) {
      console.error("Stripe prices listing failed:", error);
      return { success: false, error: error.message || "Failed to list Stripe prices" };
    }
  }

  // Customer Management
  async createCustomer({ email, name, phone, address, metadata = {}, description }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const customerData = { metadata };
      if (email) customerData.email = email;
      if (name) customerData.name = name;
      if (phone) customerData.phone = phone;
      if (address) customerData.address = address;
      if (description) customerData.description = description;

      const customer = await this.stripe.customers.create(customerData);
      return { success: true, customerId: customer.id, customer };
    } catch (error) {
      console.error("Stripe customer creation failed:", error);
      return { success: false, error: error.message || "Failed to create Stripe customer" };
    }
  }

  async updateCustomer({ customerId, email, name, phone, address, metadata, description }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const updateData = {};
      if (email !== undefined) updateData.email = email;
      if (name !== undefined) updateData.name = name;
      if (phone !== undefined) updateData.phone = phone;
      if (address !== undefined) updateData.address = address;
      if (metadata !== undefined) updateData.metadata = metadata;
      if (description !== undefined) updateData.description = description;

      const customer = await this.stripe.customers.update(customerId, updateData);
      return { success: true, customer };
    } catch (error) {
      console.error("Stripe customer update failed:", error);
      return { success: false, error: error.message || "Failed to update Stripe customer" };
    }
  }

  async getCustomer(customerId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const customer = await this.stripe.customers.retrieve(customerId);
      return { success: true, customer };
    } catch (error) {
      console.error("Stripe customer retrieval failed:", error);
      return { success: false, error: error.message || "Failed to retrieve Stripe customer" };
    }
  }

  // Payment Intents
  async createPaymentIntent({
    amount,
    currency,
    orderId,
    planName,
    organizationId,
    metadata = {},
    customerId = null,
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount),
        currency: currency.toLowerCase(),
        metadata: {
          order_id: orderId,
          plan_name: planName,
          organization_id: organizationId.toString(),
          ...metadata,
        },
        customer: customerId,
        description: `Payment for ${planName}`,
        automatic_payment_methods: {
          enabled: true,
        },
      });

      return {
        success: true,
        paymentIntentId: paymentIntent.id,
        clientSecret: paymentIntent.client_secret,
        status: paymentIntent.status,
      };
    } catch (error) {
      console.error("Stripe payment intent creation failed:", error);
      return {
        success: false,
        error: error.message || "Failed to create payment intent",
      };
    }
  }

  async verifyPayment({ paymentIntentId }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId);
      
      return {
        success: paymentIntent.status === 'succeeded',
        paymentId: paymentIntent.id,
        status: paymentIntent.status,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        metadata: paymentIntent.metadata,
      };
    } catch (error) {
      console.error("Stripe payment verification failed:", error);
      return {
        success: false,
        error: error.message || "Payment verification failed",
      };
    }
  }

  // Refunds
  async createRefund({ paymentIntentId, amount, reason }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const refund = await this.stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount) : undefined,
        reason: reason || 'requested_by_customer',
        metadata: {
          refund_reason: reason,
          refund_timestamp: new Date().toISOString(),
        },
      });

      return {
        success: true,
        refundId: refund.id,
        status: refund.status,
        amount: refund.amount,
      };
    } catch (error) {
      console.error("Stripe refund failed:", error);
      return {
        success: false,
        error: error.message || "Refund processing failed",
      };
    }
  }

  // Subscriptions
  async createSubscription({ 
    customer, 
    items, 
    metadata = {}, 
    trial_period_days, 
    collection_method = 'charge_automatically',
    default_payment_method,
    billing_cycle_anchor
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const subscriptionData = {
        customer,
        items,
        metadata,
        collection_method,
      };

      if (trial_period_days) subscriptionData.trial_period_days = trial_period_days;
      if (default_payment_method) subscriptionData.default_payment_method = default_payment_method;
      if (billing_cycle_anchor) subscriptionData.billing_cycle_anchor = billing_cycle_anchor;

      const subscription = await this.stripe.subscriptions.create(subscriptionData);
      return { success: true, subscriptionId: subscription.id, subscription };
    } catch (error) {
      console.error("Stripe subscription creation failed:", error);
      return { success: false, error: error.message || "Failed to create Stripe subscription" };
    }
  }

  async updateSubscription({ 
    subscriptionId, 
    items, 
    metadata, 
    default_payment_method, 
    cancel_at_period_end,
    proration_behavior = 'create_prorations'
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const updateData = { proration_behavior };
      if (items !== undefined) updateData.items = items;
      if (metadata !== undefined) updateData.metadata = metadata;
      if (default_payment_method !== undefined) updateData.default_payment_method = default_payment_method;
      if (cancel_at_period_end !== undefined) updateData.cancel_at_period_end = cancel_at_period_end;

      const subscription = await this.stripe.subscriptions.update(subscriptionId, updateData);
      return { success: true, subscription };
    } catch (error) {
      console.error("Stripe subscription update failed:", error);
      return { success: false, error: error.message || "Failed to update Stripe subscription" };
    }
  }

  async getSubscription(subscriptionId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const subscription = await this.stripe.subscriptions.retrieve(subscriptionId);
      return { success: true, subscription };
    } catch (error) {
      console.error("Stripe subscription retrieval failed:", error);
      return { success: false, error: error.message || "Failed to retrieve Stripe subscription" };
    }
  }

  async cancelSubscription({ subscriptionId, at_period_end = false, invoice_now = false, prorate = false }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      let subscription;
      if (at_period_end) {
        subscription = await this.stripe.subscriptions.update(subscriptionId, {
          cancel_at_period_end: true,
        });
      } else {
        subscription = await this.stripe.subscriptions.cancel(subscriptionId, {
          invoice_now,
          prorate,
        });
      }
      return { success: true, subscription };
    } catch (error) {
      console.error("Stripe subscription cancellation failed:", error);
      return { success: false, error: error.message || "Failed to cancel Stripe subscription" };
    }
  }

  // Checkout Sessions
  async createCheckoutSession({
    line_items,
    mode,
    success_url,
    cancel_url,
    customer,
    customer_email,
    metadata = {},
    allow_promotion_codes = true,
    subscription_data
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const sessionData = {
        line_items,
        mode,
        success_url,
        cancel_url,
        metadata,
        allow_promotion_codes,
      };

      if (customer) sessionData.customer = customer;
      if (customer_email) sessionData.customer_email = customer_email;
      if (subscription_data && mode === 'subscription') sessionData.subscription_data = subscription_data;

      const session = await this.stripe.checkout.sessions.create(sessionData);
      return { success: true, sessionId: session.id, session, url: session.url };
    } catch (error) {
      console.error("Stripe checkout session creation failed:", error);
      return { success: false, error: error.message || "Failed to create Stripe checkout session" };
    }
  }

  async getCheckoutSession(sessionId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const session = await this.stripe.checkout.sessions.retrieve(sessionId);
      return { success: true, session };
    } catch (error) {
      console.error("Stripe checkout session retrieval failed:", error);
      return { success: false, error: error.message || "Failed to retrieve Stripe checkout session" };
    }
  }

  // Webhooks
  async handleWebhook({ rawBody, signature, eventHandler }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
      if (!endpointSecret) {
        return { success: false, error: "Webhook secret not configured" };
      }

      let event;
      try {
        event = this.stripe.webhooks.constructEvent(rawBody, signature, endpointSecret);
      } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return { success: false, error: 'Invalid signature' };
      }

      // Process event with custom handler if provided
      if (eventHandler && typeof eventHandler === 'function') {
        await eventHandler(event);
      }

      return { success: true, processed: true, eventType: event.type, eventId: event.id };
    } catch (error) {
      console.error("Stripe webhook handling failed:", error);
      return { success: false, error: error.message };
    }
  }

  // Utility Methods
  convertCurrencyToSmallestUnit(amount, currency) {
    const noFractionCurrencies = ["JPY", "KRW", "VND", "CLP"];
    
    if (noFractionCurrencies.includes(currency.toUpperCase())) {
      return Math.round(amount);
    }
    
    return Math.round(amount * 100);
  }

  convertFromSmallestUnit(amount, currency) {
    const noFractionCurrencies = ["JPY", "KRW", "VND", "CLP"];
    
    if (noFractionCurrencies.includes(currency.toUpperCase())) {
      return amount;
    }
    
    return amount / 100;
  }

  // Account Management
  async getBalance() {
    if (!this.isAvailable()) {
      return { success: false, error: "Stripe is not initialized" };
    }
    
    try {
      const balance = await this.stripe.balance.retrieve();
      return { success: true, balance };
    } catch (error) {
      console.error("Stripe balance retrieval failed:", error);
      return { success: false, error: error.message || "Failed to retrieve Stripe balance" };
    }
  }
}

export default StripeIntegration;
export { StripeIntegration };
