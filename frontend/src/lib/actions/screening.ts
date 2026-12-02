'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';
import { handleResponse, handlePaginatedResponse, type ApiResponse } from '@/lib/response-handler';
import { parseTimestampRangeToParams } from '../format';

export const getScreenings = async (filters: {
  page?: number;
  pageSize?: number;
  search?: string;
  scheduledDateTimeFrom?: string;
  scheduledDateTimeTo?: string;
  jobId?: string;
  countryCode?: string;
  country?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  status?: string;
  type?: string;
} = {}) => {
  const query = new URLSearchParams();
  if (filters.page) query.append('page', filters.page.toString());
  if (filters.pageSize) query.append('pageSize', filters.pageSize.toString());
  if (filters.search) query.append('search', filters.search);
  if (filters.scheduledDateTimeFrom) query.append('scheduledDateTimeFrom', filters.scheduledDateTimeFrom);
  if (filters.scheduledDateTimeTo) query.append('scheduledDateTimeTo', filters.scheduledDateTimeTo);
  if (filters.jobId) query.append('jobId', filters.jobId);
  if (filters.countryCode) query.append('countryCode', filters.countryCode);
  if (filters.country) query.append('country', filters.country);
  if (filters.sortBy) query.append('sortBy', filters.sortBy);
  if (filters.sortOrder) query.append('sortOrder', filters.sortOrder);
  if (filters.status) query.append('status', filters.status);
  if (filters.type) query.append('type', filters.type);

  const response = await authGet(`/candidates/screenings?${query.toString()}`);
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




export const updateScreening = async (id: number, screeningData: any) => {
  const res = await authPut(`/candidates/screenings/${id}/reschedule`, screeningData);

  // Revalidate path if successful
  if (!res.error) {
    revalidatePath('/dashboard/screenings');
  }
  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Screening rescheduled successfully'
  };
};

export const cancelScreening = async (attemptId: number, screeningData: any) => {
  const res = await authPut(`/candidates/scheduled-calls/${attemptId}/cancel`, screeningData);

  // Revalidate path if successful
  if (!res.error) {
    revalidatePath('/dashboard/screenings');
  }
  
  // Return raw response data for client-side handling
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Screening cancelled successfully'
  };
};

// Cancel scheduled calls (for SCHEDULED status attempts)
export const cancelScheduledCall = async (attemptId: number, cancelData: { reason: string }) => {
  const res = await authPut(`/candidates/scheduled-calls/${attemptId}/cancel`, cancelData);

  // Revalidate relevant paths if successful
  if (!res.error) {
    revalidatePath('/dashboard/screenings');
    revalidatePath('/dashboard/candidates');
  }
  
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Scheduled call cancelled successfully'
  };
};

