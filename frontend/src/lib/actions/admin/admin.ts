'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';

// Job Categories API
export const getJobCategories = async (
  page = 1,
  pageSize = 10,
  search?: string,
  name?: string,
  isActive?: boolean,
  sortBy = 'name',
  sortOrder = 'asc'
) => {
  const params = new URLSearchParams();
  params.append('page', String(page));
  params.append('pageSize', String(pageSize));
  params.append('sortBy', sortBy);
  params.append('sortOrder', sortOrder);
  if (search !== undefined && search !== null && search !== '') {
    params.append('search', search);
  }
  if (name !== undefined && name !== null && name !== '') {
    params.append('name', name);
  }
  if (isActive !== undefined && isActive !== null) {
    params.append('isActive', String(isActive));
  }
  const res = await authGet(`/admin/job-categories?${params.toString()}`);
  if (res.error) {
    throw new Error(`Failed to fetch job categories: ${res.message}`);
  }
  return res.data;
};

export const createJobCategory = async (data: { name: string }) => {
  const res = await authPost('/admin/job-categories', data);
  if (res.error) {
    throw new Error(`Failed to create job category: ${res.message}`);
  }
  revalidatePath('/admin/job-categories');
  return res.data;
};

export const updateJobCategory = async (
  id: number,
  data: { name: string; isActive: boolean }
) => {
  const res = await authPut(`/admin/job-categories/${id}`, data);
  if (res.error) {
    throw new Error(`Failed to update job category ${id}: ${res.message}`);
  }
  revalidatePath('/admin/job-categories');
  return { success: true };
};

export const deleteJobCategory = async (id: string) => {
  const res = await authDelete(`/admin/job-categories/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete job category ${id}: ${res.message}`);
  }
  revalidatePath('/admin/job-categories');
  return { success: true };
};

// Job Industries API
export const getJobIndustries = async (
  page = 1,
  pageSize = 10,
  search?: string,
  name?: string,
  isActive?: boolean,
  sortBy = 'name',
  sortOrder = 'asc'
) => {
  const params = new URLSearchParams();
  params.append('page', String(page));
  params.append('pageSize', String(pageSize));
  params.append('sortBy', sortBy);
  params.append('sortOrder', sortOrder);
  if (search !== undefined && search !== null && search !== '') {
    params.append('search', search);
  }
  if (name !== undefined && name !== null && name !== '') {
    params.append('name', name);
  }
  if (isActive !== undefined && isActive !== null) {
    params.append('isActive', String(isActive));
  }
  const res = await authGet(`/admin/job-industries?${params.toString()}`);
  if (res.error) {
    throw new Error(`Failed to fetch job industries: ${res.message}`);
  }
  return res.data;
};

export const createJobIndustry = async (data: { name: string }) => {
  const res = await authPost('/admin/job-industries', data);
  if (res.error) {
    throw new Error(`Failed to create job industry: ${res.message}`);
  }
  revalidatePath('/admin/job-industries');
  return res.data;
};

export const updateJobIndustry = async (
  id: number,
  data: { name: string; isActive: boolean }
) => {
  const res = await authPut(`/admin/job-industries/${id}`, data);
  if (res.error) {
    throw new Error(`Failed to update job industry ${id}: ${res.message}`);
  }
  revalidatePath('/admin/job-industries');
  return { success: true };
};

export const deleteJobIndustry = async (id: number) => {
  const res = await authDelete(`/admin/job-industries/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete job industry ${id}: ${res.message}`);
  }
  revalidatePath('/admin/job-industries');
  return { success: true };
};

// Max Educations API
export const getMaxEducations = async (
  search?: string,
  name?: string,
  isActive?: boolean,
  sortBy = 'name',
  sortOrder = 'asc'
) => {
  const params = new URLSearchParams();
  if (search !== undefined && search !== null && search !== '') {
    params.append('search', search);
  }
  if (name !== undefined && name !== null && name !== '') {
    params.append('name', name);
  }
  if (isActive !== undefined && isActive !== null) {
    params.append('isActive', String(isActive));
  }
  params.append('sortBy', sortBy);
  params.append('sortOrder', sortOrder);
  const queryString = params.toString() ? `?${params.toString()}` : '';
  const res = await authGet(`/admin/max-educations${queryString}`);
  if (res.error) {
    throw new Error(`Failed to fetch max educations: ${res.message}`);
  }
  return res.data;
};

export const createMaxEducation = async (data: { name: string }) => {
  const res = await authPost('/admin/max-educations', data);
  if (res.error) {
    throw new Error(`Failed to create max education: ${res.message}`);
  }
  revalidatePath('/admin/max-educations');
  return res.data;
};

export const updateMaxEducation = async (
  id: number,
  data: { name: string; isActive: boolean }
) => {
  const res = await authPut(`/admin/max-educations/${id}`, data);
  if (res.error) {
    throw new Error(`Failed to update max education ${id}: ${res.message}`);
  }
  revalidatePath('/admin/max-educations');
  return { success: true };
};

export const deleteMaxEducation = async (id: number) => {
  const res = await authDelete(`/admin/max-educations/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete max education ${id}: ${res.message}`);
  }
  revalidatePath('/admin/max-educations');
  return { success: true };
};

// Job Types API
export const getJobTypes = async (
  search?: string,
  name?: string,
  isActive?: boolean,
  sortBy = 'name',
  sortOrder = 'asc'
) => {
  const params = new URLSearchParams();
  if (search !== undefined && search !== null && search !== '') {
    params.append('search', search);
  }
  if (name !== undefined && name !== null && name !== '') {
    params.append('name', name);
  }
  if (isActive !== undefined && isActive !== null) {
    params.append('isActive', String(isActive));
  }
  params.append('sortBy', sortBy);
  params.append('sortOrder', sortOrder);
  const queryString = params.toString() ? `?${params.toString()}` : '';
  const res = await authGet(`/admin/job-types${queryString}`);
  if (res.error) {
    throw new Error(`Failed to fetch job types: ${res.message}`);
  }
  return res.data;
};

export const createJobType = async (data: { name: string }) => {
  const res = await authPost('/admin/job-types', data);
  if (res.error) {
    throw new Error(`Failed to create job type: ${res.message}`);
  }
  revalidatePath('/admin/job-types');
  return res.data;
};

export const updateJobType = async (
  id: number,
  data: { name: string; isActive: boolean }
) => {
  const res = await authPut(`/admin/job-types/${id}`, data);
  if (res.error) {
    throw new Error(`Failed to update job type ${id}: ${res.message}`);
  }
  revalidatePath('/admin/job-types');
  return { success: true };
};

export const deleteJobType = async (id: number) => {
  const res = await authDelete(`/admin/job-types/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete job type ${id}: ${res.message}`);
  }
  revalidatePath('/admin/job-types');
  return { success: true };
};

// Organization Types API
export const getOrganizationTypes = async (
  search?: string,
  name?: string,
  isActive?: boolean,
  sortBy = 'name',
  sortOrder = 'asc'
) => {
  const params = new URLSearchParams();
  if (search !== undefined && search !== null && search !== '') {
    params.append('search', search);
  }
  if (name !== undefined && name !== null && name !== '') {
    params.append('name', name);
  }
  if (isActive !== undefined && isActive !== null) {
    params.append('isActive', String(isActive));
  }
  params.append('sortBy', sortBy);
  params.append('sortOrder', sortOrder);
  const queryString = params.toString() ? `?${params.toString()}` : '';
  const res = await authGet(`/admin/organization-types${queryString}`);
  if (res.error) {
    throw new Error(`Failed to fetch organization types: ${res.message}`);
  }
  return res.data;
};

export const createOrganizationType = async (data: { name: string }) => {
  const res = await authPost('/admin/organization-types', data);
  if (res.error) {
    throw new Error(`Failed to create organization type: ${res.message}`);
  }
  revalidatePath('/admin/organization-types');
  return res.data;
};

export const updateOrganizationType = async (
  id: number,
  data: { name: string; isActive: boolean }
) => {
  const res = await authPut(`/admin/organization-types/${id}`, data);
  if (res.error) {
    throw new Error(`Failed to update organization type ${id}: ${res.message}`);
  }
  revalidatePath('/admin/organization-types');
  return { success: true };
};

export const deleteOrganizationType = async (id: number) => {
  const res = await authDelete(`/admin/organization-types/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete organization type ${id}: ${res.message}`);
  }
  revalidatePath('/admin/organization-types');
  return { success: true };
};

// Currency Rates API with improved type safety and parameter handling
export const getCurrencyRates = async (
  search?: string,
  currency?: string,
  isActive?: boolean,
  sortBy = 'currency',
  sortOrder = 'asc'
) => {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (currency) params.append('currency', currency);
  if (typeof isActive === 'boolean') {
    params.append('isActive', String(isActive));
  }
  params.append('sortBy', sortBy);
  params.append('sortOrder', sortOrder);
  const queryString = params.toString();
  const endpoint = `/admin/currency-rates${queryString ? `?${queryString}` : ''}`;
  console.log('Fetching currency rates with endpoint:', endpoint);
  const res = await authGet(endpoint);
  if (res.error) {
    throw new Error(`Failed to fetch currency rates: ${res.message}`);
  }
  console.log('Currency rates data:', res.data);
  return res.data;
};

export const createCurrencyRate = async (data: {
  currency: string;
}) => {
  const res = await authPost('/admin/currency-rates', data);
  if (res.error) {
    throw new Error(`Failed to create currency rate: ${res.message}`);
  }
  revalidatePath('/admin/currency-rates');
  return res.data;
};

export const updateCurrencyRate = async (
  id: number,
  data: { currency: string; isActive: boolean }
) => {
  const res = await authPut(`/admin/currency-rates/${id}`, data);
  if (res.error) {
    throw new Error(`Failed to update currency rate ${id}: ${res.message}`);
  }
  revalidatePath('/admin/currency-rates');
  return { success: true };
};

export const deleteCurrencyRate = async (id: number) => {
  const res = await authDelete(`/admin/currency-rates/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete currency rate ${id}: ${res.message}`);
  }
  revalidatePath('/admin/currency-rates');
  return { success: true };
};
