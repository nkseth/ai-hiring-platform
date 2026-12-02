'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { parseTimestampRangeToParams } from '@/lib/format';
import { revalidatePath } from 'next/cache';
import { handleResponse, handlePaginatedResponse } from '@/lib/response-handler';

// Organization API functions
export const getAdminUsers = async (filters: {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: string;
  sortBy?: string;
  sortOrder?: string;
  title?: string;
  claimed?: string;
  createdAt?: string;
  createdAtStart?: string;
  createdAtEnd?: string;
  emailVerified?: string;
  mobileVerified?: string;
  accountStatus?: string;
}) => {
  const {
    page = 1,
    pageSize = 10,
    search,
    role,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    title,
    claimed,
    createdAt,
    createdAtStart,
    createdAtEnd,
    emailVerified,
    mobileVerified,
    accountStatus
  } = filters;

  // Validate pagination parameters
  const validPage = Math.max(1, page);
  const validPageSize = Math.min(100, Math.max(1, pageSize));

  // Build URL parameters
  const params = new URLSearchParams({
    page: validPage.toString(),
    pageSize: validPageSize.toString(),
    sortBy,
    sortOrder
  });

  // Add optional parameters only if they exist and are valid
  if (search && search.trim()) {
    params.append('search', search.trim());
  }

  if (role && role.trim()) {
    params.append('role', role.trim());
  }

  if (title && title.trim()) {
    params.append('title', title.trim());
  }

  if (claimed && claimed) {
    params.append('claimed', claimed);
  }

  if (emailVerified && emailVerified) {
    params.append('emailVerified', emailVerified);
  }

  if (mobileVerified && mobileVerified) {
    params.append('mobileVerified', mobileVerified);
  }

  if (accountStatus && accountStatus) {
    params.append('accountStatus', accountStatus);
  }

  // Handle date range filters
  if (createdAtStart?.trim()) {
    params.append('createdAtStart', createdAtStart.trim());
  }

  if (createdAtEnd?.trim()) {
    params.append('createdAtEnd', createdAtEnd.trim());
  }

  // Handle single createdAt filter with range parsing (similar to getJobs)
  if (!createdAtStart && !createdAtEnd && createdAt?.includes(',')) {
    const rangeParams = parseTimestampRangeToParams(
      createdAt,
      'createdAtStart',
      'createdAtEnd'
    );
    for (const [key, value] of Object.entries(rangeParams)) {
      params.append(key, value);
    }
  }
console.log('Fetching admin users with params:', params.toString());
  const res = await authGet(`/admin/users?${params.toString()}`);
  
  if (res.error) {
    return { data: [], pagination: { total: 0, page: validPage, pageSize: validPageSize, totalPages: 0 } };
  }
  
  const result = handlePaginatedResponse({
    success: !res.error,
    data: res.data?.data || res.data || [],
    pagination: res.data?.pagination || { total: 0, page: validPage, pageSize: validPageSize, totalPages: 0 }
  }, {
    showErrorToast: false,
    errorToastMessage: 'Failed to fetch admin users'
  });
  
  return result || { data: [], pagination: { total: 0, page: validPage, pageSize: validPageSize, totalPages: 0 } };
};

export const getAdminUser = async (id: number) => {
  const res = await authGet(`/admin/users/${id}`);
  
  const result = handleResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.message
  }, {
    showErrorToast: false,
    errorToastMessage: `Failed to fetch admin user ${id}`
  });
  
  return result;
};

export const createAdminUser = async (adminUserData: any) => {
  const res = await authPost(`/admin/users/`, adminUserData);
  
  // Revalidate path if successful
  if (!res.error) {
    revalidatePath('/dashboard/admin/users');
  }
  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Admin user created successfully'
  };
};

export const updateAdminUser = async (id: number, adminUserData: any) => {
  const res = await authPut(`/admin/users/${id}`, adminUserData);
  
  // Revalidate path if successful
  if (!res.error) {
    revalidatePath('/dashboard/admin/users');
  }
  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Admin user updated successfully'
  };
};

export const deleteAdminUser = async (id: number) => {
  const res = await authDelete(`/admin/users/${id}`);
  
  // Revalidate path if successful
  if (!res.error) {
    revalidatePath('/dashboard/admin/users');
  }
  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Admin user deleted successfully'
  };
};

// Login as User
export const generateTempToken = async (data: any) => {
  const res = await authPost(`/admin/users/generate-temp-token`, data);
  
  const result = handleResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.message
  }, {
    showErrorToast: false,
    errorToastMessage: 'Failed to generate temp token'
  });
  
  return result;
};

// Generate Password for User
export const generatePassword = async (userId: number) => {
  const res = await authPost(`/admin/users/${userId}/generate-password`, {});
  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'New password generated and sent to user'
  };
};
