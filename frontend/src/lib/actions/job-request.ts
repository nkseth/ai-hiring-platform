'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut, authDelete } from '../api';

// Job Requests API
export const getJobRequests = async (filters: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: string;
  jobType?: string;
  jobCategory?: string;
  location?: string;
}) => {
  const {
    page = 1,
    pageSize = 10,
    search,
    status,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    jobType,
    jobCategory,
    location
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

  if (status && status.trim()) {
    params.append('status', status.trim());
  }

  if (jobType && jobType.trim()) {
    params.append('jobType', jobType.trim());
  }

  if (jobCategory && jobCategory.trim()) {
    params.append('jobCategory', jobCategory.trim());
  }

  if (location && location.trim()) {
    params.append('location', decodeURIComponent(location.trim()));
  }

  const res = await authGet(`/job-requests?${params.toString()}`);
  if (res.error) {
    return res;
  }
  return res.data;
};

export const getJobRequest = async (id: number) => {
  const res = await authGet(`/job-requests/${id}`);
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Job request fetched successfully'
  };
};

export const createJobRequest = async (jobRequestData: any) => {
  const res = await authPost('/job-requests/draft', jobRequestData);
  if (res.error) {
    return res;
  }
  revalidatePath('/dashboard/job-requests');
  return res.data;
};

export const updateJobRequestDetails = async (
  id: number,
  jobRequestData: any
) => {
  const res = await authPut(`/job-requests/${id}/details`, jobRequestData);
  return {
    success: !res.error,
    // Extract the actual data from the nested response if it exists
    data: res.data?.data || res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Job request updated successfully'
  };
};

export const updateJobRequestAsCreator = async (
  id: number,
  jobRequestData: any
) => {
  const res = await authPut(`/job-requests/${id}/creator-edit`, jobRequestData);
  console.log(res);
  return {
    success: !res.error && res.data?.success !== false,
    // Extract the actual data from the nested response if it exists
    data: res.data?.data || res.data,
    error: res.error ? res.message : (res.data?.success === false ? res.data?.message : undefined),
    message: res.error ? res.message : (res.data?.message || 'Job request updated successfully')
  };
};

export const submitJobRequest = async (id: number, requestNote?: string) => {
  const res = await authPost(`/job-requests/${id}/submit`, { requestNote });
  if (res.error) {
    return res;
  }
  return res.data;
};

export const reviewJobRequest = async (
  id: number,
  reviewData: {
    action: 'approve' | 'reject';
    reviewNote?: string;
  }
) => {
  const res = await authPost(`/job-requests/${id}/review`, reviewData);
  if (res.error) {
    return res;
  }
  revalidatePath('/dashboard/job-requests');
  return res.data;
};

export const publishJobRequest = async (id: number) => {
  const res = await authPost(`/job-requests/${id}/publish`, {});
  if (res.error) {
    return res;
  }
  revalidatePath('/dashboard/job-requests');
  revalidatePath('/dashboard/jobs');
  return res.data;
};

export const deleteJobRequest = async (id: number) => {
  const res = await authDelete(`/job-requests/${id}`);
  if (res.error) {
    return res;
  }
  revalidatePath('/dashboard/job-requests');
  return res.data;
};

export const getJobRequestStatus = async (id: number) => {
  const res = await authGet(`/job-requests/${id}/status`);
  return {
    success: !res.error,
    // Extract the actual data from the nested response
    data: res.data?.data || res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Job request status fetched successfully'
  };
};
