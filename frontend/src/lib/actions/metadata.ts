'use server';

import { authGet } from '../api';
import {
  getCurrencyRates,
  getJobCategories,
  getJobIndustries,
  getJobTypes,
  getMaxEducations
} from './admin/admin';
import { getJobTitles } from './admin/job-title';
import { getHiringFlow } from './hiring-flow';
import { getLanguages } from './admin/languages';

export const fetchJobCategories = async (search?: string) => {
  return await getJobCategories(1, 100, search, undefined, true);
};

export const fetchJobIndustries = async (search?: string) => {
  return await getJobIndustries(1, 100, search, undefined, true);
};

export const fetchJobTypes = async (search?: string) => {
  return await getJobTypes(search, undefined, true);
};

export const fetchJobTitles = async (search?: string) => {
  return await getJobTitles(search, undefined, true);
};

export const fetchMaxEducations = async (search?: string) => {
  return await getMaxEducations(search, undefined, true);
};

export const fetchOrganizationIndustries = async (search?: string) => {
  return await getJobIndustries(1, 100, search, undefined, true);
};

export const fetchCurrencyRates = async (search?: string) => {
  const response = await getCurrencyRates(search, undefined, true);
  
  // Transform the response to match MetadataCombobox expected format
  if (!response || !response.data) {
    return { data: [] };
  }

  const transformedData = response.data.map((currency: any, index: number) => ({
    id: index + 1, // Use index as id since currency doesn't have id field
    name: currency.currency,
    isActive: currency.isActive
  }));

  return { data: transformedData };
};


export const fetchHiringFlow = async (search?: string) => {
  return await getHiringFlow(1, 100, search);
};

export const fetchJobLanguages = async (search?: string) => {
  const response = await getLanguages({
    page: 1,
    pageSize: 100,
    search: search,
    isActive: true,
    sortBy: 'languageName',
    sortOrder: 'asc'
  });

  // Transform the response to match MetadataCombobox expected format
  if (!response || !response.data) {
    return { data: [] };
  }

  const transformedData = response.data.map((language: any) => ({
    id: language.id,
    name: language.languageName,
    isActive: language.isActive
  }));

  return { data: transformedData };
};

export const fetchAdminUsers = async (search?: string) => {
  const page = 1;
  const pageSize = 10;

  // Build URL parameters
  const params = new URLSearchParams({
    page: page.toString(),
    pageSize: pageSize.toString(),
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });

  // Add search filter
  if (search && search.trim()) {
    params.append('search', search.trim());
  }

  const res = await authGet(`/admin/users?${params.toString()}`);
  
  if (res.error) {
    return [];
  }

  return res.data || [];
};

export const fetchAssessments = async (search: string) => {
  const page = 1;
  const pageSize = 10;

  // Validate pagination parameters
  const validPage = Math.max(1, page);
  const validPageSize = Math.min(100, Math.max(1, pageSize));

  // Build URL parameters with correct parameter names matching backend
  const params = new URLSearchParams({
    page: validPage.toString(), // Changed from page_no to match your backend
    pageSize: validPageSize.toString() // Changed from page_size to match your backend
  });

  // Add search filter
  if (search && search.trim()) {
    params.append('search', search.trim());
  }
  // &assessment_status=2&assessment_status=3 add this later so only allow active assessments
  const res = await authGet(
    `/candidates/assessments/active?${params.toString()}`
  );

  return res.data;
};

export const fetchJobs = async (search?: string) => {
  const page = 1;
  const pageSize = 10;

  // Validate pagination parameters
  const validPage = Math.max(1, page);
  const validPageSize = Math.min(100, Math.max(1, pageSize));

  // Build URL parameters with correct parameter names matching backend
  const params = new URLSearchParams({
    page: validPage.toString(), // Changed from page_no to match your backend
    pageSize: validPageSize.toString() // Changed from page_size to match your backend
  });

  // Add search filter
  if (search && search.trim()) {
    params.append('search', search.trim());
  }
  
  const res = await authGet(`/jobs-list?${params.toString()}`);
  return res.data;
};

export const fetchQuestionnaires = async (search?: string) => {
  const page = 1;
  const pageSize = 100;

  // Build URL parameters
  const params = new URLSearchParams({
    page: page.toString(),
    pageSize: pageSize.toString(),
    isActive: 'true'
  });

  // Add search filter
  if (search && search.trim()) {
    params.append('search', search.trim());
  }

  const res = await authGet(`/questionnaires?${params.toString()}`);
  
  if (res.error) {
    return { data: [] };
  }

  // Transform the response to match MetadataCombobox expected format
  const questionnaires = res.data?.data || res.data || [];
  const transformedData = questionnaires.map((q: any) => ({
    id: q.id,
    name: q.question,
    isActive: q.isActive
  }));

  return { data: transformedData };
};


export const fetchQuestionnairesByjobId = async (jobId: string) => {   
  const page = 1;
  const pageSize = 100;     
  // Build URL parameters
  const params = new URLSearchParams({
    page: page.toString(),
    pageSize: pageSize.toString(),

  });
  
  params.append('jobId', jobId);
  const res = await authGet(`/jobs/${jobId}/questionnaires?${params.toString()}`);
  
  if (res.error) {
    return { data: [] };
  }
  
  // Transform the response to include full questionnaire details
  const questionnaires = res.data?.data || res.data || [];
  const transformedData = questionnaires.map((q: any) => ({
    id: q.id,
    name: q.question,
    question: q.question,
    questionType: q.questionType,
    options: q.options || []
  }));
  
  return { data: transformedData };
}