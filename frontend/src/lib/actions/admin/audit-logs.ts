'use server';

import { authGet } from '@/lib/api';
import { handlePaginatedResponse, type ApiResponse } from '@/lib/response-handler';

export const getAuditLogs = async (params: Record<string, any> = {}) => {
  const queryParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, String(value));
    }
  });

  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
  const res = await authGet(`/admin/audit-logs${queryString}`);

  const result = handlePaginatedResponse({
    success: !res.error,
    data: res.data?.data || res.data || [],
    pagination: res.data?.pagination || {
      total: 0,
      page: 1,
      pageSize: 10,
      totalPages: 0
    },
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Audit logs fetched successfully'
  } as ApiResponse<any[]>, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load audit logs'
  });

  return (
    result || {
      data: [],
      pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 }
    }
  );
};

export const getAuditLogFilters = async () => {
  const res = await authGet('/admin/audit-logs/filters');
  return {
    success: !res.error,
    data: res.data?.data || {
      actions: [],
      entityTypes: [],
      statuses: []
    },
    error: res.error ? res.message : undefined
  };
};

export const getAuditLogStats = async (hours = 24) => {
  const res = await authGet(`/admin/audit-logs/stats?hours=${hours}`);
  return {
    success: !res.error,
    data: res.data?.data || null,
    error: res.error ? res.message : undefined
  };
};
