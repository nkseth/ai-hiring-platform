'use server';

import { authGet } from '@/lib/api';
import { handleResponse, handlePaginatedResponse, type ApiResponse } from '@/lib/response-handler';

export const getOrganizationHealthSummary = async (params: Record<string, any> = {}) => {
  const queryParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, String(value));
    }
  });

  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
  const res = await authGet(`/admin/organizations/health-summary${queryString}`);

  const result = handlePaginatedResponse({
    success: !res.error,
    data: res.data?.data || res.data || [],
    pagination: res.data?.pagination || { total: 0, page: 1, pageSize: 10, totalPages: 0 },
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Organization health summary fetched successfully'
  } as ApiResponse<any[]>, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load organization health summary'
  });

  return result || { data: [], pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 } };
};

export const getOrganizationHealth = async (id: number) => {
  const res = await authGet(`/admin/organizations/${id}/health`);
  return handleResponse({
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined
  } as ApiResponse, {
    showErrorToast: false,
    errorToastMessage: `Failed to fetch health for organization ${id}`
  });
};
