'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';
import { handleResponse, handlePaginatedResponse, type ApiResponse } from '@/lib/response-handler';


export const getLanguages = async (filters: {
  page?: number;
  pageSize?: number;
  search?: string;
  countryCode?: string;
  country?: string;
  languageName?: string;
  isNative?: boolean;
  isPrimary?: boolean;
  isActive?: boolean;
  priority?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
} = {}) => {
  const query = new URLSearchParams();

  if (filters.page) query.append('page', filters.page.toString());
  if (filters.pageSize) query.append('pageSize', filters.pageSize.toString());
  if (filters.search) query.append('search', filters.search);
  if (filters.countryCode) query.append('countryCode', filters.countryCode);
  if (filters.country) query.append('country', filters.country);
  if (filters.languageName) query.append('languageName', filters.languageName);
  if (filters.isNative !== undefined) query.append('isNative', filters.isNative.toString());
  if (filters.isPrimary !== undefined) query.append('isPrimary', filters.isPrimary.toString());
  if (filters.isActive !== undefined) query.append('isActive', filters.isActive.toString());
  if (filters.priority) query.append('priority', filters.priority.toString());
  if (filters.sortBy) query.append('sortBy', filters.sortBy);
  if (filters.sortOrder) query.append('sortOrder', filters.sortOrder);

  const response = await authGet(`/admin/languages?${query.toString()}`);
  const result = handlePaginatedResponse({
    success: !response.error,
    data: response.data?.data || response.data || [],
    pagination: response.data?.pagination || { total: 0, page: 1, pageSize: 10, totalPages: 0 },
    error: response.error ? response.message : undefined,
    message: response.error ? undefined : 'Languages fetched successfully'
  } as ApiResponse<any[]>, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load languages'
  });
  
  return result || { 
    success: false,
    data: [], 
    pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 },
    error: 'Failed to fetch languages'
  };
};

export const getLanguage = async (id: number) => {
  const res = await authGet(`/admin/languages/${id}`);
  
  const result = handleResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.message
  } as ApiResponse<any>, {
    showErrorToast: false,
    errorToastMessage: `Failed to fetch language ${id}`
  });
  
  return result;
};

export const createLanguage = async (languageData: any) => {
  const res = await authPost(`/admin/languages`, languageData);
  // Revalidate path if successful
  if (!res.error) {
    revalidatePath('/dashboard/admin/languages');
  }
  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Language created successfully'
  };
};

export const updateLanguage = async (id: number, languageData: any) => {
  const res = await authPut(`/admin/languages/${id}`, languageData);

  // Revalidate path if successful
  if (!res.error) {
    revalidatePath('/dashboard/admin/languages');
  }
  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Language updated successfully'
  };
};

export const deleteLanguage = async (id: number) => {
  const res = await authDelete(`/admin/languages/${id}`);

  // Revalidate path if successful
  if (!res.error) {
    revalidatePath('/dashboard/admin/languages');
  }
  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Language deleted successfully'
  };
};