'use server'

import { revalidatePath } from 'next/cache'
import { authGet, authPost, authDelete } from "../api"

//Bilings 
export const getBillingAccount = async (id: number) => {
  const res = await authGet(`/billing/account/${id}`)
  if (res.error) {
    throw new Error(`Failed to fetch billing account ${id}: ${res.message}`)
  }
  return res.data
}


export const getStripePlans = async () => {
  const res = await authGet(`/billing/plans/stripe`)
  return res
}

/**
 * Create a Stripe checkout session
 */
export const createCheckoutSession = async (sessionData: {
  priceId: string;
  successUrl: string;
  cancelUrl: string;
  customerEmail?: string;
  mode?: 'subscription' | 'payment';
  quantity?: number;
  metadata?: Record<string, string>;
}) => {
  const res = await authPost('/billing/checkout/session', sessionData)
  if (res.error) {
   return res
  }
  return res.data
}

export const getCurrentSubscription = async (params?: {
  includeCredits?: boolean;
  includeTransactions?: boolean;
  includeStripeDetails?: boolean;
}) => {
  const searchParams = new URLSearchParams()

  if (params?.includeCredits !== undefined) {
    searchParams.append('includeCredits', params.includeCredits.toString())
  }
  if (params?.includeTransactions !== undefined) {
    searchParams.append('includeTransactions', params.includeTransactions.toString())
  }
  if (params?.includeStripeDetails !== undefined) {
    searchParams.append('includeStripeDetails', params.includeStripeDetails.toString())
  }

  const queryString = searchParams.toString()
  const url = `/billing/subscription/current${queryString ? `?${queryString}` : ''}`

  const res = await authGet(url)
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to fetch current subscription',
    }
  }
  return res.data
}

/**
 * Cancel the organization's active subscription
 */
export const cancelSubscription = async (params?: { cancelAtPeriodEnd?: boolean }) => {
  const res = await authDelete('/billing/subscription', { cancelAtPeriodEnd: params?.cancelAtPeriodEnd ?? true })
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to cancel subscription',
    }
  }
  revalidatePath('/dashboard/billing')
  revalidatePath('/dashboard/billing/details')
  return res.data
}

/**
 * Get consumption status with usage metrics
 */
export const getConsumptionStatus = async (params?: {
  period?: 'current_month' | 'last_month' | 'last_30_days' | 'last_7_days' | 'current_period';
  serviceType?: string;
  includeRates?: boolean;
  includeTransactions?: boolean;
  includeProjections?: boolean;
}) => {
  const searchParams = new URLSearchParams()

  if (params?.period) searchParams.append('period', params.period)
  if (params?.serviceType) searchParams.append('serviceType', params.serviceType)
  if (params?.includeRates !== undefined) {
    searchParams.append('includeRates', params.includeRates.toString())
  }
  if (params?.includeTransactions !== undefined) {
    searchParams.append('includeTransactions', params.includeTransactions.toString())
  }
  if (params?.includeProjections !== undefined) {
    searchParams.append('includeProjections', params.includeProjections.toString())
  }

  const queryString = searchParams.toString()
  const url = `/billing/consumption/status${queryString ? `?${queryString}` : ''}`

  const res = await authGet(url)
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to fetch consumption status',
    }
  }
  return res.data
}

export const getCreditBalance = async (params?: { serviceType?: string }) => {
  const searchParams = new URLSearchParams()

  if (params?.serviceType) searchParams.append('serviceType', params.serviceType)

  const queryString = searchParams.toString()
  const url = `/billing/credits/balance${queryString ? `?${queryString}` : ''}`

  const res = await authGet(url)
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to fetch credit balance',
    }
  }
  return res.data
}

/**
 * Resolve the hosted invoice URL for a given invoice
 */
export const getInvoiceUrl = async (invoiceId: string) => {
  const res = await authGet(`/billing/invoices/${invoiceId}/url`)
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to resolve invoice URL',
    }
  }
  return res.data?.data
}

/**
 * Get billing overview with comprehensive analytics
 */
export const getBillingOverview = async (params?: { includePredictions?: boolean }) => {
  const searchParams = new URLSearchParams()

  if (params?.includePredictions !== undefined) {
    searchParams.append('includePredictions', params.includePredictions.toString())
  }

  const queryString = searchParams.toString()
  const url = `/billing/overview${queryString ? `?${queryString}` : ''}`

  const res = await authGet(url)
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to fetch billing overview',
    }
  }
  return res.data
}

/**
 * Get transaction history with pagination and filtering
 */
export const getTransactionHistory = async (params?: {
  page?: number;
  limit?: number;
  type?: string;
  dateFrom?: string;
  dateTo?: string;
}) => {
  const searchParams = new URLSearchParams()
  
  if (params?.page) searchParams.append('page', params.page.toString())
  if (params?.limit) searchParams.append('limit', params.limit.toString())
  if (params?.type) searchParams.append('type', params.type)
  if (params?.dateFrom) searchParams.append('dateFrom', params.dateFrom)
  if (params?.dateTo) searchParams.append('dateTo', params.dateTo)
  
  const queryString = searchParams.toString()
  const url = `/billing/transactions${queryString ? `?${queryString}` : ''}`

  const res = await authGet(url)
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to fetch transaction history'
    }
  }
  return res.data?.data
}

export const getSubscriptionHistory = async (params?: {
  limit?: number;
  offset?: number;
  status?: string;
  gatewayType?: string;
  includeTransactions?: boolean;
}) => {
  const searchParams = new URLSearchParams()

  if (params?.limit) searchParams.append('limit', params.limit.toString())
  if (params?.offset) searchParams.append('offset', params.offset.toString())
  if (params?.status) searchParams.append('status', params.status)
  if (params?.gatewayType) searchParams.append('gatewayType', params.gatewayType)
  if (params?.includeTransactions !== undefined) {
    searchParams.append('includeTransactions', params.includeTransactions.toString())
  }

  const queryString = searchParams.toString()
  const url = `/billing/subscription/history${queryString ? `?${queryString}` : ''}`

  const res = await authGet(url)
  if (res.error) {
    throw new Error(`Failed to fetch subscription history: ${res.message}`)
  }
  return res.data
}

export const getCreditHistory = async (params?: {
  limit?: number;
  offset?: number;
  serviceType?: string;
  transactionType?: 'CREDIT' | 'DEBIT' | 'RESET' | 'CONSUMPTION';
  startDate?: string;
  endDate?: string;
}) => {
  const searchParams = new URLSearchParams()

  if (params?.limit) searchParams.append('limit', params.limit.toString())
  if (params?.offset) searchParams.append('offset', params.offset.toString())
  if (params?.serviceType) searchParams.append('serviceType', params.serviceType)
  if (params?.transactionType) searchParams.append('transactionType', params.transactionType)
  if (params?.startDate) searchParams.append('startDate', params.startDate)
  if (params?.endDate) searchParams.append('endDate', params.endDate)

  const queryString = searchParams.toString()
  const url = `/billing/credits/history${queryString ? `?${queryString}` : ''}`

  const res = await authGet(url)
  if (res.error) {
    throw new Error(`Failed to fetch credit history: ${res.message}`)
  }
  return res.data
}

export const getCreditAnalytics = async (params?: {
  period?: 'last_7_days' | 'last_30_days' | 'current_month' | 'last_month';
  serviceType?: string;
  groupBy?: 'day' | 'week' | 'month';
  includeComparisons?: boolean;
  includeProjections?: boolean;
}) => {
  const searchParams = new URLSearchParams()

  if (params?.period) searchParams.append('period', params.period)
  if (params?.serviceType) searchParams.append('serviceType', params.serviceType)
  if (params?.groupBy) searchParams.append('groupBy', params.groupBy)
  if (params?.includeComparisons !== undefined) {
    searchParams.append('includeComparisons', params.includeComparisons.toString())
  }
  if (params?.includeProjections !== undefined) {
    searchParams.append('includeProjections', params.includeProjections.toString())
  }

  const queryString = searchParams.toString()
  const url = `/billing/credits/analytics${queryString ? `?${queryString}` : ''}`

  const res = await authGet(url)
  if (res.error) {
    throw new Error(`Failed to fetch credit analytics: ${res.message}`)
  }
  return res.data
}

