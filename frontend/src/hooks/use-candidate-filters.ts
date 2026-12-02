'use client';

import { useCallback, useEffect, useState } from 'react';
import { candidatesFilterCache } from '@/lib/filter-cache';
import { useRouter } from 'next/navigation';

export interface CandidateFilters {
  page?: number;
  perPage?: number;
  search?: string;
  stageStatus?: string;
  riskStatus?: string;
  hiringStage?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  appliedDate?: string;
  appliedDateFrom?: string;
  appliedDateTo?: string;
  progressStatus?: string;
  currentStage?: string;
  includeProgress?: boolean;
  includeProcessedData?: boolean;
  questionnaireFilters?: {
    questionIds?: string;
    minTotalScore?: number;
    minCorrectAnswers?: number;
    requireAllQuestions?: boolean;
    answerFilters?: Array<{
      questionId: number;
      filterType: string;
      value: any;
    }>;
  };
  [key: string]: any;
}

interface UseCandidateFiltersProps {
  jobId: string;
  initialFilters?: CandidateFilters;
}

export function useCandidateFilters({
  jobId,
  initialFilters = {}
}: UseCandidateFiltersProps) {
  const router = useRouter();
  const cacheKey = `job_${jobId}`;

  // Initialize filters from localStorage or use initial values
  const [filters, setFiltersState] = useState<CandidateFilters>(() => {
    const cached = candidatesFilterCache.get<CandidateFilters>(cacheKey);
    return cached || {
      page: 1,
      perPage: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      ...initialFilters
    };
  });

  // Save filters to localStorage and cookies whenever they change
  useEffect(() => {
    candidatesFilterCache.set(cacheKey, filters);
    
    // Also sync to cookies for SSR
    if (typeof document !== 'undefined') {
      document.cookie = `candidates_filters_${jobId}=${encodeURIComponent(JSON.stringify(filters))}; path=/; max-age=86400; SameSite=Lax`;
    }
  }, [filters, cacheKey, jobId]);

  /**
   * Update filters and trigger data refresh
   */
  const setFilters = useCallback(
    (updates: Partial<CandidateFilters>) => {
      setFiltersState((prev) => {
        const newFilters = { ...prev, ...updates };
        
        // Reset to page 1 if filters changed (except page and perPage)
        const { page, ...otherUpdates } = updates;
        if (Object.keys(otherUpdates).length > 0 && !page) {
          newFilters.page = 1;
        }
        
        return newFilters;
      });
      
      // Trigger server component refresh
      router.refresh();
    },
    [router]
  );

  /**
   * Reset filters to initial state
   */
  const resetFilters = useCallback(() => {
    const defaultFilters: CandidateFilters = {
      page: 1,
      perPage: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      ...initialFilters
    };
    setFiltersState(defaultFilters);
    candidatesFilterCache.set(cacheKey, defaultFilters);
    router.refresh();
  }, [cacheKey, initialFilters, router]);

  /**
   * Clear filters from cache
   */
  const clearCache = useCallback(() => {
    candidatesFilterCache.remove(cacheKey);
  }, [cacheKey]);

  return {
    filters,
    setFilters,
    resetFilters,
    clearCache
  };
}
