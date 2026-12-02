'use server';

import { authDelete, authGet, authPost, authPut } from '@/lib/api';
import { revalidatePath } from 'next/cache';

// Coupons API
export const getCoupons = async (filters: {
  page?: number;
  pageSize?: number;
  uniqueId?: string;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: string;
}) => {
  const params = new URLSearchParams();

  // Add parameters only if they are defined
  if (filters.page !== undefined) {
    params.append('page', String(filters.page));
  }

  if (filters.pageSize !== undefined) {
    params.append('pageSize', String(filters.pageSize));
  }

  if (
    filters.uniqueId !== undefined &&
    filters.uniqueId !== null &&
    filters.uniqueId !== ''
  ) {
    params.append('uniqueId', filters.uniqueId);
  }

  if (filters.isActive !== undefined && filters.isActive !== null) {
    params.append('isActive', String(filters.isActive));
  }

  if (
    filters.sortBy !== undefined &&
    filters.sortBy !== null &&
    filters.sortBy !== ''
  ) {
    params.append('sortBy', filters.sortBy);
  }

  if (
    filters.sortOrder !== undefined &&
    filters.sortOrder !== null &&
    filters.sortOrder !== ''
  ) {
    params.append('sortOrder', filters.sortOrder);
  }

  const res = await authGet(`/coupons?${params.toString()}`);
  if (res.error) {
    throw new Error(`Failed to fetch coupons: ${res.message}`);
  }
  return res.data;
};

export const getCoupon = async (id: number) => {
  const res = await authGet(`/coupons/${id}`);
  if (res.error) {
    throw new Error(`Failed to fetch coupon ${id}: ${res.message}`);
  }
  return res.data;
};

export const createCoupon = async (data: {
  uniqueId: string;
  redeemLimit?: number | null;
  amount: number;
  creationReason: string;
  description?: string | null;
  expiryDate: string;
  forSpecificOrganizations: boolean;
  oneTime: boolean;
  forOrganizationIds?: number[];
}) => {
  const res = await authPost('/coupons', data);
  if (res.error) {
    throw new Error(`Failed to create coupon: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/coupons');
  return res.data;
};

export const updateCoupon = async (
  id: number,
  data: {
    redeemLimit?: number | null;
    amount: number;
    description?: string | null;
    expiryDate: string;
    isActive: boolean;
    forSpecificOrganizations: boolean;
    oneTime: boolean;
    forOrganizationIds?: number[];
  }
) => {
  const res = await authPut(`/coupons/${id}`, data);
  if (res.error) {
    throw new Error(`Failed to update coupon ${id}: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/coupons');
  return res.data;
};

export const updateCouponStatus = async (id: number, isActive: boolean) => {
  // Get the current coupon data
  const currentCoupon = await getCoupon(id);
  const res = await authPut(`/coupons/${id}`, {
    ...currentCoupon,
    isActive
  });
  if (res.error) {
    throw new Error(`Failed to update coupon status ${id}: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/coupons');
  return res.data;
};

export const deleteCoupon = async (id: number) => {
  const res = await authDelete(`/coupons/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete coupon ${id}: ${res.message}`);
  }
  revalidatePath('/dashboard/admin/coupons');
  return res.data;
};

// Get organizations for dropdown
export const getOrganizationsList = async () => {
  const res = await authGet('/organization/options');
  if (res.error) {
    throw new Error(`Failed to fetch organizations: ${res.message}`);
  }
  return res.data;
};
