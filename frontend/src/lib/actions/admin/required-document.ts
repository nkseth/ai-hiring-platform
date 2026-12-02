'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';

// Job Categories API
export const getCountryDocuments = async (filters: {
  page?: number;
  pageSize?: number;
  country?: string;
  isActive?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
}) => {
  const {
    page = 1,
    pageSize = 50,
    country,
    isActive,
    search,
    sortBy = 'countryCode',
    sortOrder = 'asc'
  } = filters;

  // Validate pagination parameters
  const validPage = Math.max(1, page);
  const validPageSize = Math.min(100, Math.max(1, pageSize));

  // Build URL parameters
  const params = new URLSearchParams({
    page: validPage.toString(),
    pageSize: validPageSize.toString()
  });

  // Add optional parameters only if they exist and are valid
  if (country && country.trim()) {
    params.append('country', country.trim());
  }

  if (isActive && ['true', 'false'].includes(isActive)) {
    params.append('isActive', isActive);
  }

  if (search && search.trim()) {
    params.append('search', search.trim());
  }

  if (sortBy && sortBy.trim()) {
    params.append('sortBy', sortBy.trim());
  }

  if (sortOrder && sortOrder.trim()) {
    params.append('sortOrder', sortOrder.trim());
  }

  const res = await authGet(
    `/admin/countries/documents?${params.toString()}`
  );
  if (res.error) {
    throw new Error(`Failed to fetch country documents: ${res.message}`);
  }
  return res.data;
};

export const getDocuments = async (countryCode: string) => {
  if (!countryCode || !countryCode.trim()) {
    throw new Error('Country code is required');
  }
  const res = await authGet(
    `/admin/countries/${countryCode.trim()}/documents`
  );
  if (res.error) {
    throw new Error(`Failed to fetch documents: ${res.message}`);
  }
  return res.data;
};

export const createDocument = async (countryCode: string, document: any) => {
  if (!countryCode || !countryCode.trim()) {
    throw new Error('Country code is required');
  }
  const res = await authPost(
    `/admin/countries/${countryCode.trim()}/documents`,
    document
  );
  if (res.error) {
    throw new Error(`Failed to create document: ${res.message}`);
  }
  revalidatePath(`/dashboard/admin/countries/${countryCode}/documents`);
  return res.data;
};

export const updateDocument = async (documentId: number, updates: any) => {
  const res = await authPut(
    `/admin/countries/documents/${documentId}`,
    updates
  );
  if (res.error) {
    throw new Error(`Failed to update document: ${res.message}`);
  }
  revalidatePath(`/dashboard/admin/admin-settings/required-documents`);
  return res.data;
};

export const deleteDocument = async (documentId: number) => {
  const res = await authDelete(`/admin/countries/documents/${documentId}`);
  if (res.error) {
    throw new Error(`Failed to delete document: ${res.message}`);
  }
  revalidatePath(`/dashboard/admin/countries/documents`);
  return res.data;
};

// Additional utility functions
export const toggleDocumentStatus = async (
  countryCode: string,
  documentId: number
) => {
  if (!countryCode || !countryCode.trim()) {
    throw new Error('Country code is required');
  }
  if (!documentId || documentId <= 0) {
    throw new Error('Valid document ID is required');
  }
  const res = await authPut(
    `/admin/countries/${countryCode.trim()}/documents/${documentId}/toggle-status`,
    {}
  );
  if (res.error) {
    throw new Error(`Failed to toggle document status: ${res.message}`);
  }
  revalidatePath(`/dashboard/admin/countries/${countryCode}/documents`);
  return res.data;
};

export const reorderDocuments = async (
  countryCode: string,
  documentOrders: Array<{ id: number; displayOrder: number }>
) => {
  if (!countryCode || !countryCode.trim()) {
    throw new Error('Country code is required');
  }
  if (!Array.isArray(documentOrders) || documentOrders.length === 0) {
    throw new Error('Document orders array is required');
  }
  // Validate document orders
  for (const order of documentOrders) {
    if (!order.id || order.id <= 0) {
      throw new Error('All document IDs must be valid positive numbers');
    }
    if (typeof order.displayOrder !== 'number' || order.displayOrder < 0) {
      throw new Error('All display orders must be non-negative numbers');
    }
  }
  const res = await authPut(
    `/admin/countries/${countryCode.trim()}/documents/reorder`,
    {
      documentOrders
    }
  );
  if (res.error) {
    throw new Error(`Failed to reorder documents: ${res.message}`);
  }
  revalidatePath(`/dashboard/admin/countries/${countryCode}/documents`);
  return res.data;
};
