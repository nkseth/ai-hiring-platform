'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut, authDelete } from '../api';

// Template API functions
export const getTemplates = async (params: Record<string, any> = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, String(value));
    }
  });

  const queryString = queryParams.toString()
    ? `?${queryParams.toString()}`
    : '';

  const res = await authGet(`/templates${queryString}`);
  if (res.error) {
    throw new Error(`Failed to fetch templates: ${res.message}`);
  }
  return res.data;
};

export const getTemplate = async (id: number) => {
  const res = await authGet(`/templates/${id}`);
  if (res.error) {
    throw new Error(`Failed to fetch template ${id}: ${res.message}`);
  }
  return res.data;
};

export const createTemplate = async (templateData: any) => {
  const res = await authPost(`/templates`, templateData);
  if (res.error) {
    throw new Error(`Failed to create template: ${res.message}`);
  }
  revalidatePath('/dashboard/templates');
  return res.data;
};

export const updateTemplate = async (id: number, templateData: any) => {
  const res = await authPut(`/templates/${id}`, templateData);
  if (res.error) {
    throw new Error(`Failed to update template ${id}: ${res.message}`);
  }
  revalidatePath('/dashboard/templates');
  return res.data;
};

export const deleteTemplate = async (id: number) => {
  const res = await authDelete(`/templates/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete template ${id}: ${res.message}`);
  }
  revalidatePath('/dashboard/templates');
  return res.data;
};

export const generateOfferTemplate = async (
  variables: { name: string; value: string; description: string }[]
) => {
  const res = await authPost(`/templates/generate-offer-template-html`, {
    variables
  });
  if (res.error) {
    throw new Error(`Failed to generate offer template: ${res.message}`);
  }
  return res.data;
};
