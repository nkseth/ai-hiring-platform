'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';
import { handleResponse, handlePaginatedResponse, type ApiResponse } from '@/lib/response-handler';

// Organization API functions
export const getOrganizations = async (params: Record<string, any> = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, String(value));
    }
  });

  const queryString = queryParams.toString()
    ? `?${queryParams.toString()}`
    : '';

  const res = await authGet(`/admin/organizations${queryString}`);
  
  const result = handlePaginatedResponse({
    success: !res.error,
    data: res.data?.data || res.data || [],
    pagination: res.data?.pagination || { total: 0, page: 1, pageSize: 10, totalPages: 0 },
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Organizations fetched successfully'
  } as ApiResponse<any[]>, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load organizations'
  });
  
  return result || { data: [], pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 } };
};

export const getOrganization = async (id: number) => {
  const res = await authGet(`/admin/organizations/${id}`);
  
  const result = handleResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.message
  } as ApiResponse<any>, {
    showErrorToast: false,
    errorToastMessage: `Failed to fetch organization ${id}`
  });
  
  return result;
};

export const createOrganization = async (organizationData: any) => {
  const res = await authPost(`/admin/organizations`, organizationData);

  if (!res.error) {
    revalidatePath('/[locale]/dashboard/admin/admin-organizations');
  }

  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Organization created successfully'
  };
};

export const updateOrganization = async (id: number, organizationData: any) => {
  const res = await authPut(`/admin/organizations/${id}`, organizationData);

  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Organization updated successfully'
  };
};

export const deleteOrganization = async (id: number) => {
  const res = await authDelete(`/admin/organizations/${id}`);

  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Organization deleted successfully'
  };
};


export const getOrganizationAnalytics = async (id: number) => {
  const res = await authGet(`/admin/organizations/${id}/analytics`);
  const result = handleResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.message
  } as ApiResponse<any>, {
    showErrorToast: false,
    errorToastMessage: `Failed to fetch analytics for organization ${id}`
  });
  
  return result;
}

export const allocateOrganizationCredits = async (id: number, data: any) => {

  const res = await authPut(`/admin/organizations/${id}/credits/allocate`, data);


  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Credits allocated successfully'
  };
}

// Create promotional subscription plan for organization
export const createPromotionalSubscription = async (id: number, data: any) => {
  const res = await authPost(`/admin/organizations/${id}/promotional-subscription`, data);


  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Promotional subscription created successfully'
  };
}


export const verifyDirectOrganization = async (organizationId: any, notes: any) => {
  const res = await authPost(
    `/admin/organizations/${organizationId}/verify-direct`,
    notes
  );
  revalidatePath('/admin/organizations');
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Organization verified successfully'
  };
};