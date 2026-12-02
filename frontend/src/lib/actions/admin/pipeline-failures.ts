'use server';

import { authGet, authPost } from '@/lib/api';
import { handleResponse, type ApiResponse } from '@/lib/response-handler';

export const getPipelineQueueMetrics = async () => {
  const res = await authGet('/admin/queues/metrics');
  return handleResponse({
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined
  } as ApiResponse, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load pipeline metrics'
  });
};

export const getFailedJobs = async (queueName: string, page = 1, pageSize = 20) => {
  const res = await authGet(
    `/admin/queues/${queueName}?page=${page}&pageSize=${pageSize}&status=failed`
  );
  return handleResponse({
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined
  } as ApiResponse, {
    showErrorToast: false,
    errorToastMessage: `Failed to load failed jobs for ${queueName}`
  });
};

export const retryFailedJobs = async (queueName: string) => {
  const res = await authPost(`/admin/queues/${queueName}/retry-failed`, {});
  return {
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Retry initiated successfully'
  };
};

export const cleanupQueue = async (queueName: string, keepLast = 50) => {
  const res = await authPost(`/admin/queues/${queueName}/cleanup`, { keepLast });
  return {
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Cleanup initiated successfully'
  };
};

export const getQueueInfo = async (queueName: string) => {
  const res = await authGet(`/admin/queues/${queueName}`);
  return handleResponse({
    success: !res.error,
    data: res.data?.data ?? res.data,
    error: res.error ? res.message : undefined
  } as ApiResponse, {
    showErrorToast: false,
    errorToastMessage: `Failed to load queue info for ${queueName}`
  });
};
