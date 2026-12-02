'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut, authDelete } from '../api';

export interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  htmlContent: string;
  textContent: string | null;
  allowedVars: string[] | null;
  category: string | null;
  emailType: string | null;
  isDefault?: boolean;
  isGlobal?: boolean;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

export interface EmailTemplateFilters {
  search?: string;
  category?: string;
  emailType?: string;
  page?: number;
  pageSize?: number;
  sortBy?: 'id' | 'createdAt' | 'updatedAt' | 'name';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedTemplates {
  data: EmailTemplate[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface SendTemplatedEmailParams {
  to: string;
  variables: Record<string, string>;
}

export interface SendTemplatedEmailResponse {
  success: boolean;
  jobId: string;
  message: string;
}

export interface PreviewTemplateParams {
  variables: Record<string, string>;
}

export interface PreviewTemplateResponse {
  subject: string;
  htmlContent: string;
  textContent: string;
}

export const getEmailTemplates = async (filters: EmailTemplateFilters = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, String(value));
    }
  });

  const queryString = queryParams.toString()
    ? `?${queryParams.toString()}`
    : '';

  const res = await authGet(`/email-templates${queryString}`);
  if (res.error) {
    return null;
  }
  return res.data as PaginatedTemplates;
};

export const getEmailTemplate = async (id: number) => {
  const res = await authGet(`/email-templates/${id}`);
  if (res.error) {
    throw new Error(`Failed to fetch email template ${id}: ${res.message}`);
  }
  return res.data as EmailTemplate;
};

export const createEmailTemplate = async (templateData: {
  name: string;
  subject: string;
  htmlContent: string;
  textContent?: string;
  allowedVars?: string[];
  category?: string;
  emailType?: string;
}) => {
  const res = await authPost(`/email-templates`, templateData);
  if (res.error) {
    throw new Error(`Failed to create email template: ${res.message}`);
  }
  revalidatePath('/dashboard/email-templates');
  return res.data as EmailTemplate;
};

export const updateEmailTemplate = async (
  id: number,
  templateData: {
    name?: string;
    subject?: string;
    htmlContent?: string;
    textContent?: string;
    allowedVars?: string[];
    category?: string;
    emailType?: string;
  }
) => {
  const res = await authPut(`/email-templates/${id}`, templateData);
  if (res.error) {
    throw new Error(`Failed to update email template ${id}: ${res.message}`);
  }
  revalidatePath('/dashboard/email-templates');
  return res.data as EmailTemplate;
};

export const deleteEmailTemplate = async (id: number) => {
  const res = await authDelete(`/email-templates/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete email template ${id}: ${res.message}`);
  }
  revalidatePath('/dashboard/email-templates');
  return res.data;
};

export const sendTemplatedEmail = async (
  id: number,
  params: SendTemplatedEmailParams
) => {
  const res = await authPost(`/email-templates/${id}/send`, params);
  if (res.error) {
    throw new Error(`Failed to send templated email: ${res.message}`);
  }
  return res.data as SendTemplatedEmailResponse;
};

export const previewEmailTemplate = async (
  id: number,
  params: PreviewTemplateParams
) => {
  const res = await authPost(`/email-templates/${id}/preview`, params);
  if (res.error) {
    throw new Error(`Failed to preview email template: ${res.message}`);
  }
  return res.data as PreviewTemplateResponse;
};

// --- Email Settings (category enable/disable) ---

export interface EmailSettingsResponse {
  enabledCategories: string[];
  alwaysEnabledCategories: string[];
  disabledEmailTypes: string[];
}

export interface EmailCategoryMeta {
  key: string;
  label: string;
  description: string;
  emailTypes: { key: string; label: string }[];
  variables: { name: string; variable: string; description: string }[];
  alwaysEnabled: boolean;
}

export const getEmailSettings = async () => {
  const res = await authGet(`/email-templates/settings`);
  if (res.error) {
    return null;
  }
  return res.data as EmailSettingsResponse;
};

export const updateEmailSettings = async (
  enabledCategories: string[],
  disabledEmailTypes?: string[]
) => {
  const res = await authPut(`/email-templates/settings`, {
    enabledCategories,
    disabledEmailTypes: disabledEmailTypes || []
  });
  if (res.error) {
    throw new Error(`Failed to update email settings: ${res.message}`);
  }
  revalidatePath('/dashboard/email-templates');
  return res.data as EmailSettingsResponse;
};

export const getEmailCategories = async () => {
  const res = await authGet(`/email-templates/categories`);
  if (res.error) {
    return null;
  }
  return res.data as { categories: EmailCategoryMeta[] };
};

// --- Default Template Management ---

export interface DefaultTemplatesResponse {
  organizationDefaults: EmailTemplate[];
  globalDefaults: EmailTemplate[];
  byCategory: Record<string, EmailTemplate & { scope: string }>;
}

export const getDefaultTemplates = async () => {
  const res = await authGet(`/email-templates/defaults`);
  if (res.error) {
    return null;
  }
  return res.data as DefaultTemplatesResponse;
};

export const setDefaultTemplate = async (id: number) => {
  const res = await authPost(`/email-templates/${id}/set-default`, {});
  if (res.error) {
    throw new Error(`Failed to set default template: ${res.message}`);
  }
  revalidatePath('/dashboard/email-templates');
  return res.data as { message: string; template: EmailTemplate };
};

export const unsetDefaultTemplate = async (id: number) => {
  const res = await authPost(`/email-templates/${id}/unset-default`, {});
  if (res.error) {
    throw new Error(`Failed to unset default template: ${res.message}`);
  }
  revalidatePath('/dashboard/email-templates');
  return res.data as { message: string; template: EmailTemplate };
};
