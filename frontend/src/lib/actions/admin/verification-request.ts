'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';

// Types
interface VerificationRequestFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  category?: string;
  industry?: string;
  countryCode?: string;
  sortBy?: string;
  sortOrder?: string;
}

interface UpdateVerificationStatusPayload {
  status: 'APPROVED' | 'REJECTED';
  rejectionReason?: string | null;
  currencyId: number;
}

// Get all verification requests (Admin)
export const getVerificationRequests = async (
  filters: VerificationRequestFilters
) => {
  const {
    page = 1,
    pageSize = 10,
    search,
    status = 'ALL',
    category,
    industry,
    countryCode,
    sortBy = 'submittedAt',
    sortOrder = 'desc'
  } = filters;

  const validPage = Math.max(1, page);
  const validPageSize = Math.min(100, Math.max(1, pageSize));

  const params = new URLSearchParams({
    page: validPage.toString(),
    pageSize: validPageSize.toString()
  });

  if (search?.trim()) params.append('search', search.trim());
  if (status && status !== 'ALL') params.append('status', status);
  if (category?.trim()) params.append('category', category.trim());
  if (industry?.trim()) params.append('industry', industry.trim());
  if (countryCode?.trim()) params.append('countryCode', countryCode.trim());
  if (sortBy?.trim()) params.append('sortBy', sortBy.trim());
  if (sortOrder?.trim()) params.append('sortOrder', sortOrder.trim());

  const res = await authGet(
    `/admin/organizations/verification-requests?${params.toString()}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch verification requests: ${res.message}`);
  }
  return {
    ...res.data,
    pagination: {
      page: res.data.page,
      pageSize: res.data.pageSize,
      total: res.data.total,
      totalPages: res.data.totalPages
    }
  };
};

// Get single verification request details (Admin)
export const getVerificationRequestById = async (id: number) => {
  const res = await authGet(
    `/admin/organizations/verification-requests/${id}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch verification request details: ${res.message}`);
  }
  return res.data;
};

// File access
export const getFileAccess = async (filename: string) => {
  // Use 'file-name' as the query parameter (with hyphen)
  const res = await authGet(
    `/common/file-access?file-name=${encodeURIComponent(filename)}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch file access: ${res.message}`);
  }
  return res.data;
};
export const getFileAccessAdmin = async (filename: string, OrganizationId: number) => {
  // Use 'file-name' as the query parameter (with hyphen)
  const res = await authGet(
    `/common/admin/file-access?file-name=${encodeURIComponent(filename)}&organization-id=${encodeURIComponent(OrganizationId)}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch file access: ${res.message}`);
  }
  return res.data;
};

// Update verification Document status (Admin)
export const updateVerificationDocumentStatus = async (
  verificationRequestId: number,
  documentReviewId: number,
  payload: any
) => {
  const res = await authPut(
    `/admin/organizations/verification-requests/${verificationRequestId}/documents/${documentReviewId}/review`,
    payload
  );
  if (res.error) {
    throw new Error(`Failed to update verification status: ${res.message}`);
  }

  return res.data;
};

// Update verification request status (Admin)
export const updateVerificationStatus = async (
  id: number,
  payload: UpdateVerificationStatusPayload
) => {
  const res = await authPut(
    `/admin/organizations/verification-requests/${id}/status`,
    payload
  );

  if (res.error) {
    console.log('Error details:', res); // Debugging line
    throw new Error(`Failed to update verification status: ${res.message}`);
  }
  revalidatePath('/admin/verification-requests');
  return res.data;
};

// Get verification statistics (Admin)
export const getVerificationStats = async (
  timeframe: '7d' | '30d' | '90d' = '30d'
) => {
  const params = new URLSearchParams({ timeframe });
  const res = await authGet(
    `/admin/verification-requests/stats?${params.toString()}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch verification statistics: ${res.message}`);
  }
  return res.data;
};

// Organization APIs
// Submit verification request (Organization)
export const submitVerificationRequest = async (
  documents: Array<{ name: string; filename: string }>
) => {
  const res = await authPost('/organization/verify-request', { documents });
  if (res.error) {
    throw new Error(`Failed to submit verification request: ${res.message}`);
  }

  return res.data;
};

// Get required documents for organization's country (Organization)
export const getOrganizationRequiredDocuments = async () => {
  const res = await authGet('/organization/required-documents');
  if (res.error) {
    throw new Error(`Failed to fetch required documents: ${res.message}`);
  }
  return res.data.requiredDocuments || [];
};
