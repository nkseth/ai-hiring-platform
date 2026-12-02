'use client';

import { useEffect, useCallback, useMemo } from 'react';
import { useFilterStore, type FilterOption } from '@/store/filter-store';

interface UseJobFiltersReturn {
  // Filter options
  jobCategories: FilterOption[];
  jobTypes: FilterOption[];
  countries: FilterOption[];
  jobIndustries: FilterOption[];
  jobTitles: FilterOption[];
  maxEducations: FilterOption[];
  organizationIndustries: FilterOption[];
  hiringFlows: FilterOption[];
  assessments: FilterOption[];
  jobs: FilterOption[];
  
  // Loading states
  loading: {
    jobCategories: boolean;
    jobTypes: boolean;
    countries: boolean;
    jobIndustries: boolean;
    jobTitles: boolean;
    maxEducations: boolean;
    organizationIndustries: boolean;
    hiringFlows: boolean;
    assessments: boolean;
    jobs: boolean;
  };
  
  // Error states
  errors: {
    jobCategories: string | null;
    jobTypes: string | null;
    countries: string | null;
    jobIndustries: string | null;
    jobTitles: string | null;
    maxEducations: string | null;
    organizationIndustries: string | null;
    hiringFlows: string | null;
    assessments: string | null;
    jobs: string | null;
  };
  
  // Actions
  refreshFilters: () => Promise<void>;
  refreshFilter: (filterType: string) => Promise<void>;
  retryFailedFilters: () => Promise<void>;
  isLoading: boolean;
  hasErrors: boolean;
  isInitialized: boolean;
  isInitializing: boolean;
  hasHydrated: boolean;
}

interface UseJobFiltersOptions {
  autoInit?: boolean;
  essential?: ('jobTypes' | 'jobCategories' | 'countries')[];
}

export const useJobFilters = (options: UseJobFiltersOptions = {}): UseJobFiltersReturn => {
  const { autoInit = true, essential = ['jobTypes', 'jobCategories', 'countries'] } = options;
  const {
    // Filter data
    jobCategories,
    jobTypes,
    countries,
    jobIndustries,
    jobTitles,
    maxEducations,
    organizationIndustries,
    hiringFlows,
    assessments,
    jobs,
    
    // Hydration state
    hasHydrated,
    
    // Loading states
    loading,
    
    // Error states
    errors,
    
    // Actions
    initializeFilters,
    ensureEssentialFilters,
    fetchJobCategories,
    fetchJobTypes,
    fetchCountries,
    fetchJobIndustries,
    fetchJobTitles,
    fetchMaxEducations,
    fetchOrganizationIndustries,
    fetchHiringFlows,
    fetchAssessments,
    fetchJobs,
  } = useFilterStore();

  // Ensure essential filters are available on mount (with fallback data)
  useEffect(() => {
    if (hasHydrated) {
      ensureEssentialFilters();
    }
  }, [hasHydrated, ensureEssentialFilters]);

  // Check if essential filters are initialized
  const isInitialized = useMemo(() => {
    return hasHydrated && essential.every(key => {
      const data = { jobTypes, jobCategories, countries }[key];
      return data && data.length > 0;
    });
  }, [essential, jobTypes, jobCategories, countries, hasHydrated]);

  // Check if any essential filters are currently loading
  const isInitializing = useMemo(() => {
    return essential.some(key => {
      const isLoading = loading[key];
      return isLoading;
    });
  }, [essential, loading]);

  // Memoize the initialization function to prevent unnecessary re-runs
  const memoizedInitializeFilters = useCallback(async () => {
    // Only initialize if hydrated and (not initialized or not currently loading)
    if (hasHydrated && !isInitialized && !isInitializing) {
      try {
        await initializeFilters();
      } catch (error) {
        // Silently handle initialization errors - filters will use fallback data
      }
    }
  }, [hasHydrated, isInitialized, isInitializing, initializeFilters]);

  // Initialize filters on mount if autoInit is true and filters are not initialized
  useEffect(() => {
    if (autoInit && hasHydrated) {
      memoizedInitializeFilters();
    }
  }, [autoInit, hasHydrated, memoizedInitializeFilters]);

  // Additional effect to handle edge cases where filters are empty after hydration
  useEffect(() => {
    // If we've been hydrated but still don't have essential filters and aren't loading
    const hasEssentialFilters = essential.some(key => {
      const data = { jobTypes, jobCategories, countries }[key];
      return data && data.length > 0;
    });

    if (autoInit && hasHydrated && !hasEssentialFilters && !isInitializing) {
      // Small delay to ensure hydration is complete
      const timeoutId = setTimeout(() => {
        memoizedInitializeFilters();
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [autoInit, hasHydrated, essential, jobTypes, jobCategories, countries, isInitializing, memoizedInitializeFilters]);

  // Retry failed filters
  const retryFailedFilters = async () => {
    const failedFilters = Object.entries(errors).filter(([, error]) => error !== null);
    
    const retryPromises = failedFilters.map(([filterType]) => {
      return refreshFilter(filterType);
    });
    
    await Promise.allSettled(retryPromises);
  };

  // Refresh all filters
  const refreshFilters = async () => {
    await initializeFilters();
  };

  // Refresh specific filter
  const refreshFilter = async (filterType: string) => {
    switch (filterType) {
      case 'categories':
        await fetchJobCategories(true);
        break;
      case 'types':
        await fetchJobTypes(true);
        break;
      case 'locations':
        await fetchCountries(true);
        break;
      case 'industries':
        await fetchJobIndustries(true);
        break;
      case 'titles':
        await fetchJobTitles(true);
        break;
      case 'educations':
        await fetchMaxEducations(true);
        break;
      case 'orgIndustries':
        await fetchOrganizationIndustries(true);
        break;
      case 'hiringFlows':
        await fetchHiringFlows(true);
        break;
      case 'assessments':
        await fetchAssessments(true);
        break;
      case 'jobs':
        await fetchJobs(true);
        break;
      default:
        break;
    }
  };

  // Calculate overall loading state
  const isLoading = Object.values(loading).some(Boolean);
  
  // Calculate overall error state
  const hasErrors = Object.values(errors).some(Boolean);

  return {
    // Filter options
    jobCategories,
    jobTypes,
    countries,
    jobIndustries,
    jobTitles,
    maxEducations,
    organizationIndustries,
    hiringFlows,
    assessments,
    jobs,
    
    // States
    loading,
    errors,
    isLoading,
    hasErrors,
    isInitialized,
    isInitializing,
    hasHydrated,
    
    // Actions
    refreshFilters,
    refreshFilter,
    retryFailedFilters,
  };
};
