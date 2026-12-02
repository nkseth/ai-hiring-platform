'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';

// Job Titles API
export const getJobTitles = async (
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
  const res = await authGet(`/admin/job-titles${queryString}`);
  if (res.error) {
    throw new Error(`Failed to fetch job titles: ${res.message}`);
  }
  return res.data;
};

export const createJobTitle = async (data: { name: string }) => {
  const res = await authPost('/admin/job-titles', data);
  if (res.error) {
    throw new Error(`Failed to create job title: ${res.message}`);
  }
  revalidatePath('/admin/job-titles');
  return res.data;
};

export const updateJobTitle = async (
  id: number,
  data: { name: string; isActive: boolean }
) => {
  const res = await authPut(`/admin/job-titles/${id}`, data);
  if (res.error) {
    throw new Error(`Failed to update job title ${id}: ${res.message}`);
  }
  revalidatePath('/admin/job-titles');
  return res.data;
};

export const deleteJobTitle = async (id: number) => {
  const res = await authDelete(`/admin/job-titles/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete job title ${id}: ${res.message}`);
  }
  revalidatePath('/admin/job-titles');
  return res.data;
};
