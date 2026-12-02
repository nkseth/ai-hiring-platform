/**
 * Razorpay Payment Integration Service
 * Handles all Razorpay-related payment operations
 */

import crypto from "crypto";
import Razorpay from "razorpay";

class RazorpayIntegration {
  constructor() {
    this.razorpay = null;
    this.initialize();
  }

  initialize() {
    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      try {
        this.razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET,
        });
        console.log("Razorpay initialized successfully");
      } catch (error) {
        console.error("Failed to initialize Razorpay:", error);
        this.razorpay = null;
      }
    } else {
      console.warn("Razorpay not initialized: RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET not found");
    }
  }

  // Check if Razorpay is available
  isAvailable() {
    return this.razorpay !== null;
  }

  // Order Management
  async createOrder({
    amount,
    currency,
    orderId,
    planName,
    organizationId,
    notes = {},
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      // Safe currency handling
      const safeCurrency = typeof currency === 'string' && currency.trim()
        ? currency.trim().toUpperCase()
        : 'INR';
        
      const order = await this.razorpay.orders.create({
        amount: Math.round(amount), // Amount in smallest currency unit (paise for INR)
        currency: safeCurrency,
        receipt: orderId,
        notes: {
          planName,
          organizationId: organizationId.toString(),
          ...notes,
        },
      });

      return {
        success: true,
        razorpayOrderId: order.id,
        amount: order.amount,
        currency: order.currency,
        key: process.env.RAZORPAY_KEY_ID,
      };
    } catch (error) {
      console.error("Razorpay order creation failed:", error);
      return {
        success: false,
        error: error.message || "Failed to create Razorpay order",
      };
    }
  }

  async getOrder(orderId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const order = await this.razorpay.orders.fetch(orderId);
      return {
        success: true,
        order,
      };
    } catch (error) {
      console.error("Razorpay order fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay order",
      };
    }
  }

  async listOrders({ count = 10, skip = 0 } = {}) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const orders = await this.razorpay.orders.all({
        count,
        skip,
      });
      return {
        success: true,
        orders: orders.items,
        count: orders.count,
      };
    } catch (error) {
      console.error("Razorpay orders fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay orders",
      };
    }
  }

  // Payment Management
  async verifyPayment({ orderId, paymentId, signature }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      // Verify signature
      const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      if (expectedSignature !== signature) {
        return {
          success: false,
          error: "Invalid payment signature",
        };
      }

      const payment = await this.razorpay.payments.fetch(paymentId);
      
      return {
        success: payment.status === 'captured',
        paymentId: payment.id,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        orderId: payment.order_id,
      };
    } catch (error) {
      console.error("Razorpay payment verification failed:", error);
      return {
        success: false,
        error: error.message || "Payment verification failed",
      };
    }
  }

  async getPayment(paymentId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const payment = await this.razorpay.payments.fetch(paymentId);
      return {
        success: true,
        payment,
      };
    } catch (error) {
      console.error("Razorpay payment fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay payment",
      };
    }
  }

  async listPayments({ count = 10, skip = 0 } = {}) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const payments = await this.razorpay.payments.all({
        count,
        skip,
      });
      return {
        success: true,
        payments: payments.items,
        count: payments.count,
      };
    } catch (error) {
      console.error("Razorpay payments fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay payments",
      };
    }
  }

  async capturePayment(paymentId, amount) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const payment = await this.razorpay.payments.capture(paymentId, amount);
      return {
        success: true,
        payment,
      };
    } catch (error) {
      console.error("Razorpay payment capture failed:", error);
      return {
        success: false,
        error: error.message || "Failed to capture Razorpay payment",
      };
    }
  }

  // Refund Management
  async createRefund({ paymentId, amount, notes = {} }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const refund = await this.razorpay.payments.refund(paymentId, {
        amount: amount ? Math.round(amount) : undefined,
        notes: {
          refund_timestamp: new Date().toISOString(),
          ...notes,
        },
      });

      return {
        success: true,
        refundId: refund.id,
        status: refund.status,
        amount: refund.amount,
      };
    } catch (error) {
      console.error("Razorpay refund failed:", error);
      return {
        success: false,
        error: error.message || "Refund processing failed",
      };
    }
  }

  async getRefund(refundId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const refund = await this.razorpay.refunds.fetch(refundId);
      return {
        success: true,
        refund,
      };
    } catch (error) {
      console.error("Razorpay refund fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay refund",
      };
    }
  }

  async listRefunds({ count = 10, skip = 0 } = {}) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const refunds = await this.razorpay.refunds.all({
        count,
        skip,
      });
      return {
        success: true,
        refunds: refunds.items,
        count: refunds.count,
      };
    } catch (error) {
      console.error("Razorpay refunds fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay refunds",
      };
    }
  }

  // Customer Management
  async createCustomer({
    name,
    email,
    contact,
    fail_existing = true,
    notes = {}
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const customerData = {
        name,
        email,
        fail_existing,
        notes,
      };
      
      if (contact) customerData.contact = contact;

      const customer = await this.razorpay.customers.create(customerData);
      return {
        success: true,
        customerId: customer.id,
        customer,
      };
    } catch (error) {
      console.error("Razorpay customer creation failed:", error);
      return {
        success: false,
        error: error.message || "Failed to create Razorpay customer",
      };
    }
  }

  async getCustomer(customerId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const customer = await this.razorpay.customers.fetch(customerId);
      return {
        success: true,
        customer,
      };
    } catch (error) {
      console.error("Razorpay customer fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay customer",
      };
    }
  }

  async updateCustomer(customerId, { name, email, contact, notes }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const updateData = {};
      if (name) updateData.name = name;
      if (email) updateData.email = email;
      if (contact) updateData.contact = contact;
      if (notes) updateData.notes = notes;

      const customer = await this.razorpay.customers.edit(customerId, updateData);
      return {
        success: true,
        customer,
      };
    } catch (error) {
      console.error("Razorpay customer update failed:", error);
      return {
        success: false,
        error: error.message || "Failed to update Razorpay customer",
      };
    }
  }

  async listCustomers({ count = 10, skip = 0 } = {}) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const customers = await this.razorpay.customers.all({
        count,
        skip,
      });
      return {
        success: true,
        customers: customers.items,
        count: customers.count,
      };
    } catch (error) {
      console.error("Razorpay customers fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay customers",
      };
    }
  }

  // Plan Management
  async createPlan({
    planId,
    amount,
    currency,
    interval,
    intervalCount = 1,
    notes = {}
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      // Safe currency handling
      const safeCurrency = typeof currency === 'string' && currency.trim()
        ? currency.trim().toUpperCase()
        : 'INR';
        
      // Use the correct Razorpay plan API format
      const planData = {
        period: interval, // 'monthly' or 'yearly'
        interval: intervalCount || 1,
        item: {
          name: `Plan ${planId || 'Default'}`,
          amount: Math.round(amount),
          currency: safeCurrency,
          description: notes.description || `${interval} plan`
        }
      };
      
      // Add notes if provided
      if (notes && Object.keys(notes).length > 0) {
        planData.notes = notes;
      }
      
      const plan = await this.razorpay.plans.create(planData);

      return {
        success: true,
        id: plan.id,
        plan,
      };
    } catch (error) {
      console.error("Razorpay plan creation failed:", error);
      return {
        success: false,
        error: error.message || "Failed to create Razorpay plan",
      };
    }
  }

  async getPlan(planId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const plan = await this.razorpay.plans.fetch(planId);
      return {
        success: true,
        plan,
      };
    } catch (error) {
      console.error("Razorpay plan fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay plan",
      };
    }
  }

  async listPlans({ count = 10, skip = 0 } = {}) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const plans = await this.razorpay.plans.all({
        count,
        skip,
      });
      return {
        success: true,
        plans: plans.items,
        count: plans.count,
      };
    } catch (error) {
      console.error("Razorpay plans fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay plans",
      };
    }
  }

  // Subscription Management
  async createSubscription({
    plan_id,
    customer_id,
    total_count,
    quantity = 1,
    start_at,
    addons,
    notes = {}
  }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const subscriptionData = {
        plan_id,
        customer_id,
        quantity,
        notes,
      };
      
      if (total_count) subscriptionData.total_count = total_count;
      if (start_at) subscriptionData.start_at = start_at;
      if (addons) subscriptionData.addons = addons;

      const subscription = await this.razorpay.subscriptions.create(subscriptionData);
      return {
        success: true,
        subscriptionId: subscription.id,
        subscription,
      };
    } catch (error) {
      console.error("Razorpay subscription creation failed:", error);
      return {
        success: false,
        error: error.message || "Failed to create Razorpay subscription",
      };
    }
  }

  async getSubscription(subscriptionId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const subscription = await this.razorpay.subscriptions.fetch(subscriptionId);
      return {
        success: true,
        subscription,
      };
    } catch (error) {
      console.error("Razorpay subscription fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay subscription",
      };
    }
  }

  async updateSubscription(subscriptionId, { quantity, remaining_count, notes }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const updateData = {};
      if (quantity) updateData.quantity = quantity;
      if (remaining_count) updateData.remaining_count = remaining_count;
      if (notes) updateData.notes = notes;

      const subscription = await this.razorpay.subscriptions.update(subscriptionId, updateData);
      return {
        success: true,
        subscription,
      };
    } catch (error) {
      console.error("Razorpay subscription update failed:", error);
      return {
        success: false,
        error: error.message || "Failed to update Razorpay subscription",
      };
    }
  }

  async cancelSubscription(subscriptionId, cancel_at_cycle_end = false) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const subscription = await this.razorpay.subscriptions.cancel(subscriptionId, {
        cancel_at_cycle_end,
      });
      return {
        success: true,
        subscription,
      };
    } catch (error) {
      console.error("Razorpay subscription cancellation failed:", error);
      return {
        success: false,
        error: error.message || "Failed to cancel Razorpay subscription",
      };
    }
  }

  async pauseSubscription(subscriptionId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const subscription = await this.razorpay.subscriptions.pause(subscriptionId);
      return {
        success: true,
        subscription,
      };
    } catch (error) {
      console.error("Razorpay subscription pause failed:", error);
      return {
        success: false,
        error: error.message || "Failed to pause Razorpay subscription",
      };
    }
  }

  async resumeSubscription(subscriptionId) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const subscription = await this.razorpay.subscriptions.resume(subscriptionId);
      return {
        success: true,
        subscription,
      };
    } catch (error) {
      console.error("Razorpay subscription resume failed:", error);
      return {
        success: false,
        error: error.message || "Failed to resume Razorpay subscription",
      };
    }
  }

  async listSubscriptions({ count = 10, skip = 0 } = {}) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const subscriptions = await this.razorpay.subscriptions.all({
        count,
        skip,
      });
      return {
        success: true,
        subscriptions: subscriptions.items,
        count: subscriptions.count,
      };
    } catch (error) {
      console.error("Razorpay subscriptions fetch failed:", error);
      return {
        success: false,
        error: error.message || "Failed to fetch Razorpay subscriptions",
      };
    }
  }

  // Virtual Accounts
  async createVirtualAccount({ receivers, description, notes = {} }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      const virtualAccount = await this.razorpay.virtualAccounts.create({
        receivers,
        description,
        notes,
      });
      return {
        success: true,
        virtualAccountId: virtualAccount.id,
        virtualAccount,
      };
    } catch (error) {
      console.error("Razorpay virtual account creation failed:", error);
      return {
        success: false,
        error: error.message || "Failed to create Razorpay virtual account",
      };
    }
  }

  // Webhooks
  async handleWebhook({ rawBody, signature }) {
    if (!this.isAvailable()) {
      return { success: false, error: "Razorpay is not initialized" };
    }
    
    try {
      if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
        return { success: false, error: "Razorpay webhook secret not configured" };
      }

      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
        .update(rawBody)
        .digest('hex');

      if (expectedSignature !== signature) {
        return { success: false, error: 'Invalid signature' };
      }

      const payload = JSON.parse(rawBody);
      
      // Handle different webhook events
      switch (payload.event) {
        case 'payment.captured':
          console.log('Razorpay payment captured:', payload.payload.payment.entity);
          break;
        case 'payment.failed':
          console.log('Razorpay payment failed:', payload.payload.payment.entity);
          break;
        case 'refund.processed':
          console.log('Razorpay refund processed:', payload.payload.refund.entity);
          break;
        case 'subscription.charged':
          console.log('Razorpay subscription charged:', payload.payload.subscription.entity);
          break;
        case 'subscription.cancelled':
          console.log('Razorpay subscription cancelled:', payload.payload.subscription.entity);
          break;
        default:
          console.log(`Unhandled Razorpay event: ${payload.event}`);
      }

      return { success: true, processed: true, event: payload.event };
    } catch (error) {
      console.error("Razorpay webhook handling failed:", error);
      return { success: false, error: error.message };
    }
  }

  // Utility Methods
  convertCurrencyToSmallestUnit(amount, currency) {
    // Most currencies use 2 decimal places (cents, paise, etc.)
    // Some currencies like JPY, KRW don't have fractional units
    const noFractionCurrencies = ["JPY", "KRW", "VND", "CLP"];
    
    const safeCurrency = typeof currency === 'string' && currency.trim()
      ? currency.trim().toUpperCase()
      : 'INR';
    
    if (noFractionCurrencies.includes(safeCurrency)) {
      return Math.round(amount);
    }
    
    return Math.round(amount * 100);
  }

  convertFromSmallestUnit(amount, currency) {
    const noFractionCurrencies = ["JPY", "KRW", "VND", "CLP"];
    
    const safeCurrency = typeof currency === 'string' && currency.trim()
      ? currency.trim().toUpperCase()
      : 'INR';
    
    if (noFractionCurrencies.includes(safeCurrency)) {
      return amount;
    }
    
    return amount / 100;
  }

  // Signature verification utility
  verifyPaymentSignature(orderId, paymentId, signature) {
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    
    return expectedSignature === signature;
  }

  verifyWebhookSignature(body, signature) {
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(body)
      .digest("hex");
    
    return expectedSignature === signature;
  }
}

export default RazorpayIntegration;
export { RazorpayIntegration };
