'use server';

import { authGet } from '@/lib/api';
import { handleResponse, type ApiResponse } from '@/lib/response-handler';

export const getQueueHealth = async () => {
  const res = await authGet('/admin/queues/health');
  return handleResponse({
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined
  } as ApiResponse, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load queue health'
  });
};

export const getQueueMetrics = async () => {
  const res = await authGet('/admin/queues/metrics');
  return handleResponse({
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined
  } as ApiResponse, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load queue metrics'
  });
};

export const getPerformanceHealth = async () => {
  const res = await authGet('/performance/health');
  return handleResponse({
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined
  } as ApiResponse, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load system health'
  });
};

export const getPerformanceDashboard = async () => {
  const res = await authGet('/performance/dashboard');
  return handleResponse({
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined
  } as ApiResponse, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load performance dashboard'
  });
};

export const getEmailQueueStats = async () => {
  const res = await authGet('/admin/emails/queue/stats');
  const stats = res.data?.data?.bullmq ?? res.data?.bullmq ?? res.data?.data ?? res.data;

  return handleResponse({
    success: !res.error,
    data: stats,
    error: res.error ? res.message : undefined
  } as ApiResponse, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load email queue stats'
  });
};
