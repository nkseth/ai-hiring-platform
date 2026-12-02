'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut, authDelete } from '../api';
import { parseTimestampRangeToParams } from '../format';

// Types for filter options
interface FilterOption {
  label: string;
  value: string;
}

interface JobFilterMetadata {
  jobCategoryOptions: FilterOption[];
  jobTypeOptions: FilterOption[];
  locationOptions: FilterOption[];
}

// Jobs API
export const getJobs = async (filters: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: string;
  jobType?: string;
  jobCategory?: string;
  location?: string;
  orgHiringFlowId?: string;
  expiryDateFrom?: string;
  expiryDateTo?: string;
  expiryDate?: string;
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
    location,
    orgHiringFlowId,
    expiryDateFrom,
    expiryDateTo,
    expiryDate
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

  if (orgHiringFlowId && orgHiringFlowId.trim()) {
    params.append('orgHiringFlowId', orgHiringFlowId.trim());
  }

  if (expiryDateFrom?.trim())
    params.append('expiryDateFrom', expiryDateFrom.trim());
  if (expiryDateTo?.trim())
    params.append('expiryDateTo', expiryDateTo.trim());

  if (!expiryDateFrom && !expiryDateTo && expiryDate?.includes(',')) {
    const rangeParams = parseTimestampRangeToParams(
      expiryDate,
      'expiryDateFrom',
      'expiryDateTo'
    );
    for (const [key, value] of Object.entries(rangeParams)) {
      params.append(key, value);
    }
  }
  
  const res = await authGet(`/jobs?${params.toString()}`);
  if (res.error) {
   return res
  }
  return res.data;
};``

export const getJob = async (id: number) => {
  const res = await authGet(`/jobs/${id}`);
    return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'job settings updated successfully'
  };
};

export const createJob = async (jobData: any) => {
  const res = await authPost('/jobs', jobData);
  if (res.error) {
 return res
  }
  revalidatePath('/dashboard/jobs');
  return res.data;
};

export const updateJob = async (id: number, jobData: any) => {
  const res = await authPut(`/jobs/${id}`, jobData);
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Job updated successfully'
  };
};

export const generateJobDescription = async (data: {
  jobTitle: string;
  skills: string;
  education: string;
  company_industry: string;
  jobLanguage: string;
}) => {
  const res = await authPost('/ai/generate-job-description', data);
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'Job description generated successfully'
  };
};

export const closeJob = async (jobId: number, closeReason: string) => {
  const res = await authPost(`/jobs/${jobId}/close`, { closeReason });
  if (res.error) {
    return res
  }
  revalidatePath('/dashboard/jobs');
  return res.data;
};

export const deleteJob = async (id: number, organizationId: number) => {
  const res = await authDelete(
    `/jobs/${id}?organizationId=${organizationId}`
  );
  if (res.error) {
   return res
  }
  revalidatePath('/dashboard/jobs');
  return res.data;
};

// Get essential filter metadata for job listings
export const getJobFilterMetadata = async (): Promise<JobFilterMetadata> => {
  try {
    // Import the metadata functions dynamically to avoid circular dependencies
    const { fetchJobCategories, fetchJobTypes } = await import('../actions/metadata');
    const { fetchCountries } = await import('../actions/external-api/location');

    // Fetch essential filter data in parallel
    const [jobCategoriesRes, jobTypesRes, countriesRes] = await Promise.allSettled([
      fetchJobCategories(),
      fetchJobTypes(), 
      fetchCountries()
    ]);

    // Transform to filter options format
    const transformToFilterOptions = (data: any[], labelKey: string, valueKey: string): FilterOption[] => {
      return data.map((item) => ({
        label: item[labelKey] || '',
        value: String(item[valueKey] || item[labelKey] || '')
      }));
    };

    // Process job categories
    let jobCategoryOptions: FilterOption[] = [];
    if (jobCategoriesRes.status === 'fulfilled' && jobCategoriesRes.value?.data) {
      jobCategoryOptions = transformToFilterOptions(jobCategoriesRes.value.data, 'name', 'id');
    }

    // Process job types  
    let jobTypeOptions: FilterOption[] = [];
    if (jobTypesRes.status === 'fulfilled' && jobTypesRes.value?.data) {
      jobTypeOptions = transformToFilterOptions(jobTypesRes.value.data, 'name', 'id');
    }

    // Process countries
    let locationOptions: FilterOption[] = [];
    if (countriesRes.status === 'fulfilled' && countriesRes.value) {
      locationOptions = countriesRes.value.map((country: any) => ({
        label: country.name,
        value: country.iso2
      }));
    }

    return {
      jobCategoryOptions,
      jobTypeOptions,
      locationOptions
    };
  } catch (error) {
    // Return empty arrays on error - client will use fallback data
    return {
      jobCategoryOptions: [],
      jobTypeOptions: [],
      locationOptions: []
    };
  }
};

export const updateJobSettings = async (id: number, settingData: any) => {
  const res = await authPut(`/job/${id}/settings`, settingData);
  
  return {
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? res.message : 'job settings updated successfully'
  };
};

// ==================== Job Creation V2 APIs ====================

/**
 * Create a job draft with minimal required information
 * Returns uniqueId, jobEmail, and initial completion percentage
 */
export const createJobDraft = async (draftData: {
  title: string;
  orgHiringFlowId?: number;
}) => {
  const res = await authPost('/jobs/draft', draftData);
  if (res.error) {
    return res;
  }
  revalidatePath('/dashboard/jobs');
  return res.data
};

/**
 * Update job details for a draft
 * Can be called multiple times to progressively build the job
 */
export const updateJobDetails = async (id: number, jobData: any) => {
  const res = await authPut(`/jobs/${id}/details`, jobData);
    return res.data
};

/**
 * Publish a job draft
 * Validates completion and moves job from DRAFT to PUBLISHED stage
 */
export const publishJob = async (id: number, publishData: any) => {
  const res = await authPost(`/jobs/${id}/publish`, publishData || {});
  if (!res.error) {
    revalidatePath('/dashboard/jobs');
    revalidatePath(`/dashboard/jobs/${id}/draft`);
  }
  return res.data
};

/**
 * Get job completion status
 * Returns completion percentage, missing fields, and whether job can be published
 */
export const getJobCompletionStatus = async (id: number) => {
  const res = await authGet(`/jobs/${id}/completion-status`);
  return res.data
};

