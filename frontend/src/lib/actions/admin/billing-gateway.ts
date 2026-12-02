'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';

// Types for better type safety
export interface GatewayCustomer {
  gatewayType: 'stripe' | 'razorpay';
  email: string;
  name: string;
  organizationId: number;
}

export interface SubscriptionData {
  organizationId: number;
  gatewayType: 'stripe' | 'razorpay';
  customerId: string;
  priceId?: string; // for Stripe
  planId?: string; // for Razorpay
  trialPeriodDays?: number; // for Stripe
  trialPeriod?: number; // for Razorpay
  metadata?: Record<string, any>;
}

export interface RefundData {
  gatewayType: 'stripe' | 'razorpay';
  paymentId: string;
  amount: number;
  reason: string;
  organizationId: number;
}

export interface CreditTransaction {
  organizationId: number;
  amount: number;
  description: string;
  reference?: string;
  type?: string;
}

export interface CreditBoost {
  organizationId: number;
  gatewayType: 'stripe' | 'razorpay';
  gatewayId: string;
  credits: number;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed';
}

// =====================================
// Gateway Plans API
// =====================================

export const getAllGatewayPlans = async () => {
  const res = await authGet('/admin/gateway-billing/plans');
  if (res.error) {
    throw new Error(`Failed to fetch gateway plans: ${res.message}`);
  }
  return res.data;
};

export const getStripePlans = async () => {
  const res = await authGet('/admin/gateway-billing/plans?gateway=stripe');
  if (res.error) {
    throw new Error(`Failed to fetch stripe plans: ${res.message}`);
  }
  return res.data;
};

export const getRazorpayPlans = async () => {
  const res = await authGet('/admin/gateway-billing/plans?gateway=razorpay');
  if (res.error) {
    throw new Error(`Failed to fetch razorpay plans: ${res.message}`);
  }
  return res.data;
};

export const getGatewayPlans = async (gateway?: 'stripe' | 'razorpay') => {
  const queryString = gateway ? `?gateway=${gateway}` : '';
  const res = await authGet(`/admin/gateway-billing/plans${queryString}`);
  if (res.error) {
    throw new Error(`Failed to fetch gateway plans: ${res.message}`);
  }
  return res.data;
};

// =====================================
// Customers API
// =====================================

export const createOrGetCustomer = async (customerData: GatewayCustomer) => {
  const res = await authPost('/admin/gateway-billing/customers', customerData);
  if (res.error) {
    throw new Error(`Failed to create/get customer: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/customers');
  return res.data;
};

export const createOrGetStripeCustomer = async (
  customerData: Omit<GatewayCustomer, 'gatewayType'>
) => {
  const res = await authPost('/admin/gateway-billing/customers', {
    ...customerData,
    gatewayType: 'stripe'
  });
  if (res.error) {
    throw new Error(`Failed to create/get stripe customer: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/customers');
  return res.data;
};

export const createOrGetRazorpayCustomer = async (
  customerData: Omit<GatewayCustomer, 'gatewayType'>
) => {
  const res = await authPost('/admin/gateway-billing/customers', {
    ...customerData,
    gatewayType: 'razorpay'
  });
  if (res.error) {
    throw new Error(`Failed to create/get razorpay customer: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/customers');
  return res.data;
};

export const getCustomers = async (gateway?: 'stripe' | 'razorpay') => {
  const queryString = gateway ? `?gateway=${gateway}` : '';
  const res = await authGet(`/admin/gateway-billing/customers${queryString}`);
  if (res.error) {
    throw new Error(`Failed to fetch customers: ${res.message}`);
  }
  return res.data;
};

export const getStripeCustomers = async () => {
  const res = await authGet('/admin/gateway-billing/customers?gateway=stripe');
  if (res.error) {
    throw new Error(`Failed to fetch stripe customers: ${res.message}`);
  }
  return res.data;
};

export const getRazorpayCustomers = async () => {
  const res = await authGet(
    '/admin/gateway-billing/customers?gateway=razorpay'
  );
  if (res.error) {
    throw new Error(`Failed to fetch razorpay customers: ${res.message}`);
  }
  return res.data;
};

// =====================================
// Subscriptions API
// =====================================

export const createSubscription = async (
  subscriptionData: SubscriptionData
) => {
  const res = await authPost(
    '/admin/gateway-billing/subscriptions',
    subscriptionData
  );
  if (res.error) {
    throw new Error(`Failed to create subscription: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/subscriptions');
  return res.data;
};

export const createStripeSubscription = async (
  subscriptionData: Omit<SubscriptionData, 'gatewayType' | 'planId'> & {
    priceId: string;
  }
) => {
  const res = await authPost('/admin/gateway-billing/subscriptions', {
    ...subscriptionData,
    gatewayType: 'stripe'
  });
  if (res.error) {
    throw new Error(`Failed to create stripe subscription: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/subscriptions');
  return res.data;
};

export const createRazorpaySubscription = async (
  subscriptionData: Omit<SubscriptionData, 'gatewayType' | 'priceId'> & {
    planId: string;
  }
) => {
  const res = await authPost('/admin/gateway-billing/subscriptions', {
    ...subscriptionData,
    gatewayType: 'razorpay'
  });
  if (res.error) {
    throw new Error(`Failed to create razorpay subscription: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/subscriptions');
  return res.data;
};

export const getOrganizationSubscriptions = async (organizationId: number) => {
  const res = await authGet(
    `/admin/gateway-billing/subscriptions/${organizationId}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch organization subscriptions: ${res.message}`);
  }
  return res.data;
};

export const cancelSubscription = async (
  gatewayType: 'stripe' | 'razorpay',
  subscriptionId: string
) => {
  const res = await authPost(
    `/admin/gateway-billing/subscriptions/${gatewayType}/${subscriptionId}/cancel`,
    {}
  );
  if (res.error) {
    throw new Error(`Failed to cancel subscription: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/subscriptions');
  return res.data;
};

// =====================================
// Refunds API
// =====================================

export const processRefund = async (refundData: RefundData) => {
  const res = await authPost('/admin/gateway-billing/refunds', refundData);
  if (res.error) {
    throw new Error(`Failed to process refund: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/refunds');
  return res.data;
};

export const processStripeRefund = async (
  refundData: Omit<RefundData, 'gatewayType'>
) => {
  const res = await authPost('/admin/gateway-billing/refunds', {
    ...refundData,
    gatewayType: 'stripe'
  });
  if (res.error) {
    throw new Error(`Failed to process stripe refund: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/refunds');
  return res.data;
};

export const processRazorpayRefund = async (
  refundData: Omit<RefundData, 'gatewayType'>
) => {
  const res = await authPost('/admin/gateway-billing/refunds', {
    ...refundData,
    gatewayType: 'razorpay'
  });
  if (res.error) {
    throw new Error(`Failed to process razorpay refund: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/refunds');
  return res.data;
};

// =====================================
// Credit Management API
// =====================================

export const addCredits = async (creditData: CreditTransaction) => {
  const res = await authPost('/admin/gateway-billing/credits/add', creditData);
  if (res.error) {
    throw new Error(`Failed to add credits: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/credits');
  return res.data;
};

export const useCredits = async (
  creditData: Omit<CreditTransaction, 'type'>
) => {
  const res = await authPost('/admin/gateway-billing/credits/use', creditData);
  if (res.error) {
    throw new Error(`Failed to use credits: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/credits');
  return res.data;
};

export const getCreditBalance = async (organizationId: number) => {
  const res = await authGet(
    `/admin/gateway-billing/credits/balance/${organizationId}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch credit balance: ${res.message}`);
  }
  return res.data;
};

export const getCreditHistory = async (
  organizationId: number,
  params: { limit?: number; offset?: number } = {}
) => {
  const queryParams = new URLSearchParams();

  if (params.limit) queryParams.append('limit', String(params.limit));
  if (params.offset) queryParams.append('offset', String(params.offset));

  const queryString = queryParams.toString()
    ? `?${queryParams.toString()}`
    : '';

  const res = await authGet(
    `/admin/gateway-billing/credits/history/${organizationId}${queryString}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch credit history: ${res.message}`);
  }
  return res.data;
};

// =====================================
// Credit Boosts API
// =====================================

export const trackCreditBoostPurchase = async (boostData: CreditBoost) => {
  const res = await authPost('/admin/gateway-billing/boosts', boostData);
  if (res.error) {
    throw new Error(`Failed to track credit boost purchase: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/boosts');
  return res.data;
};

export const completeCreditBoost = async (
  gatewayType: 'stripe' | 'razorpay',
  gatewayId: string
) => {
  const res = await authPut(
    `/admin/gateway-billing/boosts/${gatewayType}/${gatewayId}/complete`,
    null
  );
  if (res.error) {
    throw new Error(`Failed to complete credit boost: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/boosts');
  return res.data;
};

export const completeStripeCreditBoost = async (paymentIntentId: string) => {
  const res = await authPut(
    `/admin/gateway-billing/boosts/stripe/${paymentIntentId}/complete`,
    null
  );
  if (res.error) {
    throw new Error(`Failed to complete stripe credit boost: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/boosts');
  return res.data;
};

export const completeRazorpayCreditBoost = async (paymentId: string) => {
  const res = await authPut(
    `/admin/gateway-billing/boosts/razorpay/${paymentId}/complete`,
    null
  );
  if (res.error) {
    throw new Error(`Failed to complete razorpay credit boost: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/boosts');
  return res.data;
};

// =====================================
// Webhooks API
// =====================================

export const handleSubscriptionRenewalWebhook = async (webhookData: {
  gatewayType: 'stripe' | 'razorpay';
  gatewayId: string;
}) => {
  const res = await authPost(
    '/admin/gateway-billing/webhooks/subscription-renewal',
    webhookData
  );
  if (res.error) {
    throw new Error(`Failed to handle subscription renewal webhook: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/billing/subscriptions');
  return res.data;
};

// =====================================
// Organization Overview API
// =====================================

export const getOrganizationBillingOverview = async (
  organizationId: number
) => {
  const res = await authGet(
    `/admin/gateway-billing/organizations/${organizationId}/overview`
  );
  if (res.error) {
    throw new Error(`Failed to fetch organization billing overview: ${res.message}`);
  }
  return res.data;
};

// =====================================
// Utility Functions
// =====================================

export const getBillingDashboardData = async (organizationId: number) => {
  try {
    const [overview, subscriptions, creditBalance, creditHistory] =
      await Promise.all([
        getOrganizationBillingOverview(organizationId),
        getOrganizationSubscriptions(organizationId),
        getCreditBalance(organizationId),
        getCreditHistory(organizationId, { limit: 10 })
      ]);

    return {
      overview,
      subscriptions,
      creditBalance,
      recentCreditHistory: creditHistory
    };
  } catch (error) {
    // Error handling, optionally log or process error here
    throw error;
  }
};

export const getFullBillingData = async (organizationId: number) => {
  try {
    const [
      plans,
      customers,
      subscriptions,
      creditBalance,
      creditHistory,
      overview
    ] = await Promise.all([
      getAllGatewayPlans(),
      getCustomers(),
      getOrganizationSubscriptions(organizationId),
      getCreditBalance(organizationId),
      getCreditHistory(organizationId),
      getOrganizationBillingOverview(organizationId)
    ]);

    return {
      plans,
      customers,
      subscriptions,
      creditBalance,
      creditHistory,
      overview
    };
  } catch (error) {
    // Error handling, optionally log or process error here
    throw error;
  }
};

// =====================================
// Batch Operations
// =====================================

export const batchProcessCredits = async (
  transactions: CreditTransaction[]
) => {
  const results = await Promise.allSettled(
    transactions.map((transaction) => addCredits(transaction))
  );

  revalidatePath('/dashboard/admin/billing/credits');
  return results;
};

export const batchCancelSubscriptions = async (
  subscriptions: Array<{
    gatewayType: 'stripe' | 'razorpay';
    subscriptionId: string;
  }>
) => {
  const results = await Promise.allSettled(
    subscriptions.map((sub) =>
      cancelSubscription(sub.gatewayType, sub.subscriptionId)
    )
  );

  revalidatePath('/dashboard/admin/billing/subscriptions');
  return results;
};
