'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';
import { handleResponse, handlePaginatedResponse, type ApiResponse } from '@/lib/response-handler';


export const getPhoneAgents = async (filters: {
  page?: number;
  pageSize?: number;
  search?: string;
  timezone?: string;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
} = {}) => {
  const query = new URLSearchParams();

  if (filters.page) query.append('page', filters.page.toString());
  if (filters.pageSize) query.append('pageSize', filters.pageSize.toString());
  if (filters.search) query.append('search', filters.search);
  if (filters.isActive !== undefined) query.append('isActive', filters.isActive.toString());
  if (filters.sortBy) query.append('sortBy', filters.sortBy);
  if (filters.sortOrder) query.append('sortOrder', filters.sortOrder);

  const response = await authGet(`/admin/agent-phone?${query.toString()}`);
  const result = handlePaginatedResponse({
    success: !response.error,
    data: response.data?.data || response.data || [],
    pagination: response.data?.pagination || { total: 0, page: 1, pageSize: 10, totalPages: 0 },
    error: response.error ? response.message : undefined,
    message: response.error ? undefined : 'Phone Agents fetched successfully'
  } as ApiResponse<any[]>, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load phone agents'
  });
  
  return result || { 
    success: false,
    data: [], 
    pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 },
    error: 'Failed to fetch phone agents'
  };
};

export const createPhoneAgent = async (data: {
  agentId: string;
  phoneNoId: string;
  countryCode: string;
  country: string;
  phoneNumber?: string;
  provider?: string;
  isActive?: boolean;
  priority?: number;
  maxConcurrentCalls?: number;
  timezone?: string;
  firstMessage?: string;
}) => {
  const response = await authPost('/admin/agent-phone', data);
  const result = handleResponse({
    success: !response.error,
    data: response.data,
    error: response.error ? response.message : undefined,
    message: response.error ? undefined : 'Phone agent created successfully'
  } as ApiResponse<any>, {
    showSuccessToast: true,
    successToastMessage: 'Phone agent created successfully',
    showErrorToast: true,
    errorToastMessage: 'Failed to create phone agent'
  });

  if (result.success) {
    revalidatePath('/dashboard/admin/admin-settings/phone-agents');
  }

  return result;
};

export const updatePhoneAgent = async (id: number, data: {
  agentId?: string;
  phoneNoId?: string;
  countryCode?: string;
  country?: string;
  phoneNumber?: string;
  provider?: string;
  isActive?: boolean;
  priority?: number;
  maxConcurrentCalls?: number;
  timezone?: string;
  firstMessage?: string;
}) => {
  const response = await authPut(`/admin/agent-phone/${id}`, data);
  const result = handleResponse({
    success: !response.error,
    data: response.data,
    error: response.error ? response.message : undefined,
    message: response.error ? undefined : 'Phone agent updated successfully'
  } as ApiResponse<any>, {
    showSuccessToast: true,
    successToastMessage: 'Phone agent updated successfully',
    showErrorToast: true,
    errorToastMessage: 'Failed to update phone agent'
  });

  if (result.success) {
    revalidatePath('/dashboard/admin/admin-settings/phone-agents');
  }

  return result;
};

export const deletePhoneAgent = async (id: number) => {
  const response = await authDelete(`/admin/agent-phone/${id}`);
  const result = handleResponse({
    success: !response.error,
    data: response.data,
    error: response.error ? response.message : undefined,
    message: response.error ? undefined : 'Phone agent deleted successfully'
  } as ApiResponse<any>, {
    showSuccessToast: true,
    successToastMessage: 'Phone agent deleted successfully',
    showErrorToast: true,
    errorToastMessage: 'Failed to delete phone agent'
  });

  if (result.success) {
    revalidatePath('/dashboard/admin/admin-settings/phone-agents');
  }

  return result;
};
