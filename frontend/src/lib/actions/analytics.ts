'use server';

import { authGet } from '../api';
import { toCamelCase } from '@/lib/utils';
import type {
  TimeQueryParams,
  FunnelResponse,
  TimeToHireResponse,
  TimelineResponse,
  InterviewResponse,
  AssessmentResponse,
  CandidateQualityResponse,
  AIPerformanceResponse,
  JobPerformanceResponse,
  ExecutiveSummaryResponse,
} from '@/types/analytics';

const API_BASE = '/analytics/advanced';

// Helper to build query string
function buildQueryString(params: TimeQueryParams = {}): string {
  const searchParams = new URLSearchParams();
  if (params.period) searchParams.set('period', params.period);
  if (params.from) searchParams.set('from', params.from);
  if (params.to) searchParams.set('to', params.to);
  if (params.jobId) searchParams.set('jobId', params.jobId.toString());
  if (params.interval) searchParams.set('interval', params.interval);
  return searchParams.toString();
}

// Generic fetch function with error handling
async function fetchAnalytics<T>(endpoint: string, params: TimeQueryParams = {}): Promise<{ data?: T; error?: boolean; message?: string }> {
  try {
    const queryString = buildQueryString(params);
    const url = `${API_BASE}${endpoint}${queryString ? `?${queryString}` : ''}`;
    
    const res = await authGet(url);
    
    if (res.error) {
      return {
        error: true,
        message: res.message || `Failed to fetch ${endpoint}`
      };
    }
    
    // Backend returns { success: true, data: {...} }, so we need res.data.data
    const responseData = res.data as { success?: boolean; data?: T };
    if (responseData && responseData.data !== undefined) {
      const camelData = toCamelCase(responseData.data);
      return { data: camelData };
    }
    
    // Fallback for direct data response
    const camelData = toCamelCase(res.data);
    return { data: camelData as T };
  } catch (error) {
    return {
      error: true,
      message: `Failed to fetch ${endpoint}: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

// Funnel Analytics
export async function getFunnelAnalytics(params: TimeQueryParams = {}) {
  return fetchAnalytics<FunnelResponse>('/funnel', params);
}

// Time to Hire Analytics
export async function getTimeToHireAnalytics(params: TimeQueryParams = {}) {
  return fetchAnalytics<TimeToHireResponse>('/time-to-hire', params);
}

// Timeline Analytics
export async function getTimelineAnalytics(params: TimeQueryParams = {}) {
  return fetchAnalytics<TimelineResponse>('/timeline', params);
}

// Interview Analytics
export async function getInterviewAnalytics(params: TimeQueryParams = {}) {
  return fetchAnalytics<InterviewResponse>('/interviews', params);
}

// Assessment Analytics
export async function getAssessmentAnalytics(params: TimeQueryParams = {}) {
  return fetchAnalytics<AssessmentResponse>('/assessments', params);
}

// Candidate Quality Analytics
export async function getCandidateQualityAnalytics(params: TimeQueryParams = {}) {
  return fetchAnalytics<CandidateQualityResponse>('/candidate-quality', params);
}

// AI Performance Analytics
export async function getAIPerformanceAnalytics(params: TimeQueryParams = {}) {
  return fetchAnalytics<AIPerformanceResponse>('/ai-performance', params);
}

// Job Performance Analytics
export async function getJobPerformanceAnalytics(params: TimeQueryParams & { limit?: number; sortBy?: string } = {}) {
  const extendedParams = { ...params };
  return fetchAnalytics<JobPerformanceResponse>('/job-performance', extendedParams);
}

// Executive Summary
export async function getExecutiveSummary(params: TimeQueryParams = {}) {
  return fetchAnalytics<ExecutiveSummaryResponse>('/executive-summary', params);
}

