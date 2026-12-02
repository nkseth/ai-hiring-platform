import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { fetchCountries } from '@/lib/actions/external-api/location';
import { 
  fetchJobCategories, 
  fetchJobTypes, 
  fetchJobIndustries,
  fetchJobTitles,
  fetchMaxEducations,
  fetchOrganizationIndustries,
  fetchHiringFlow,
  fetchAssessments,
  fetchJobs
} from '@/lib/actions/metadata';

export interface FilterOption {
  label: string;
  value: string;
}

interface FilterState {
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
  
  // Hydration state
  hasHydrated: boolean;
  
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
  
  // Cache timestamps
  lastFetched: {
    jobCategories: number | null;
    jobTypes: number | null;
    countries: number | null;
    jobIndustries: number | null;
    jobTitles: number | null;
    maxEducations: number | null;
    organizationIndustries: number | null;
    hiringFlows: number | null;
    assessments: number | null;
    jobs: number | null;
  };
  
  // Actions
  fetchJobCategories: (force?: boolean) => Promise<void>;
  fetchJobTypes: (force?: boolean) => Promise<void>;
  fetchCountries: (force?: boolean) => Promise<void>;
  fetchJobIndustries: (force?: boolean) => Promise<void>;
  fetchJobTitles: (force?: boolean) => Promise<void>;
  fetchMaxEducations: (force?: boolean) => Promise<void>;
  fetchOrganizationIndustries: (force?: boolean) => Promise<void>;
  fetchHiringFlows: (force?: boolean) => Promise<void>;
  fetchAssessments: (force?: boolean) => Promise<void>;
  fetchJobs: (force?: boolean) => Promise<void>;
  initializeFilters: () => Promise<void>;
  ensureEssentialFilters: () => void;
  clearCache: () => void;
}

// Cache duration in milliseconds (10 minutes for more frequent updates)
const CACHE_DURATION = 10 * 60 * 1000;

// Helper function to check if data needs refresh
const needsRefresh = (lastFetched: number | null, force: boolean = false): boolean => {
  if (force) return true;
  if (!lastFetched) return true;
  return Date.now() - lastFetched > CACHE_DURATION;
};

// Fallback data for when APIs fail
const fallbackData = {
  jobTypes: [
    { label: 'Full-time', value: 'full-time' },
    { label: 'Part-time', value: 'part-time' },
    { label: 'Contract', value: 'contract' },
    { label: 'Freelance', value: 'freelance' },
    { label: 'Internship', value: 'internship' },
  ],
  jobCategories: [
    { label: 'Technical', value: '2' },
    { label: 'Non Technical', value: '1' },

  ],
  countries: [
    { label: 'United States', value: 'US' },
    { label: 'United Kingdom', value: 'GB' },
    { label: 'Canada', value: 'CA' },
    { label: 'Australia', value: 'AU' },
    { label: 'Germany', value: 'DE' },
    { label: 'France', value: 'FR' },
    { label: 'Netherlands', value: 'NL' },
    { label: 'Maxico', value: 'MX'},
    { label: 'Remote', value: 'remote' },
  ],
};

// Helper function to transform API response to filter options
const transformToFilterOptions = (
  data: any[],
  labelKey: string,
  valueKey: string
): FilterOption[] => {
  return data.map((item) => ({
    label: item[labelKey] || '',
    value: String(item[valueKey] || item[labelKey] || '')
  }));
};

export const useFilterStore = create<FilterState>()(
  persist(
    (set, get) => ({
      // Initial state with fallback data to prevent empty states
      jobCategories: fallbackData.jobCategories,
      jobTypes: fallbackData.jobTypes,
      countries: fallbackData.countries,
      jobIndustries: [],
      jobTitles: [],
      maxEducations: [],
      organizationIndustries: [],
      hiringFlows: [],
      assessments: [],
      jobs: [],
      
      // Hydration state
      hasHydrated: false,
      
      loading: {
        jobCategories: false,
        jobTypes: false,
        countries: false,
        jobIndustries: false,
        jobTitles: false,
        maxEducations: false,
        organizationIndustries: false,
        hiringFlows: false,
        assessments: false,
        jobs: false,
      },
      
      errors: {
        jobCategories: null,
        jobTypes: null,
        countries: null,
        jobIndustries: null,
        jobTitles: null,
        maxEducations: null,
        organizationIndustries: null,
        hiringFlows: null,
        assessments: null,
        jobs: null,
      },
  
  lastFetched: {
    jobCategories: null,
    jobTypes: null,
    countries: null,
    jobIndustries: null,
    jobTitles: null,
    maxEducations: null,
    organizationIndustries: null,
    hiringFlows: null,
    assessments: null,
    jobs: null,
  },
  
  // Fetch job categories
  fetchJobCategories: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.jobCategories, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, jobCategories: true },
      errors: { ...state.errors, jobCategories: null }
    }));
    
    try {
      const response = await fetchJobCategories();
      const options = transformToFilterOptions(response.data || [], 'name', 'id');
      
      set((state) => ({
        jobCategories: options.length > 0 ? options : fallbackData.jobCategories,
        loading: { ...state.loading, jobCategories: false },
        lastFetched: { ...state.lastFetched, jobCategories: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        jobCategories: fallbackData.jobCategories,
        loading: { ...state.loading, jobCategories: false },
        errors: {
          ...state.errors,
          jobCategories: error instanceof Error ? error.message : 'Failed to fetch job categories'
        }
      }));
    }
  },
  
  // Fetch job types
  fetchJobTypes: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.jobTypes, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, jobTypes: true },
      errors: { ...state.errors, jobTypes: null }
    }));
    
    try {
      const response = await fetchJobTypes();
      const options = transformToFilterOptions(response.data || [], 'name', 'id');
      
      set((state) => ({
        jobTypes: options.length > 0 ? options : fallbackData.jobTypes,
        loading: { ...state.loading, jobTypes: false },
        lastFetched: { ...state.lastFetched, jobTypes: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        jobTypes: fallbackData.jobTypes,
        loading: { ...state.loading, jobTypes: false },
        errors: {
          ...state.errors,
          jobTypes: error instanceof Error ? error.message : 'Failed to fetch job types'
        }
      }));
    }
  },
  
  // Fetch countries
  fetchCountries: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.countries, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, countries: true },
      errors: { ...state.errors, countries: null }
    }));
    
    try {
      const countries = await fetchCountries();
      const options = countries.map((country) => ({
        label: country.name,
        value: country.iso2
      }));
      
      set((state) => ({
        countries: options.length > 0 ? options : fallbackData.countries,
        loading: { ...state.loading, countries: false },
        lastFetched: { ...state.lastFetched, countries: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        countries: fallbackData.countries,
        loading: { ...state.loading, countries: false },
        errors: {
          ...state.errors,
          countries: error instanceof Error ? error.message : 'Failed to fetch countries'
        }
      }));
    }
  },
  
  // Fetch job industries
  fetchJobIndustries: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.jobIndustries, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, jobIndustries: true },
      errors: { ...state.errors, jobIndustries: null }
    }));
    
    try {
      const response = await fetchJobIndustries();
      const options = transformToFilterOptions(response.data || [], 'name', 'id');
      
      set((state) => ({
        jobIndustries: options,
        loading: { ...state.loading, jobIndustries: false },
        lastFetched: { ...state.lastFetched, jobIndustries: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, jobIndustries: false },
        errors: {
          ...state.errors,
          jobIndustries: error instanceof Error ? error.message : 'Failed to fetch job industries'
        }
      }));
    }
  },
  
  // Fetch job titles
  fetchJobTitles: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.jobTitles, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, jobTitles: true },
      errors: { ...state.errors, jobTitles: null }
    }));
    
    try {
      const response = await fetchJobTitles();
      const options = transformToFilterOptions(response.data || [], 'title', 'id');
      
      set((state) => ({
        jobTitles: options,
        loading: { ...state.loading, jobTitles: false },
        lastFetched: { ...state.lastFetched, jobTitles: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, jobTitles: false },
        errors: {
          ...state.errors,
          jobTitles: error instanceof Error ? error.message : 'Failed to fetch job titles'
        }
      }));
    }
  },
  
  // Fetch max educations
  fetchMaxEducations: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.maxEducations, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, maxEducations: true },
      errors: { ...state.errors, maxEducations: null }
    }));
    
    try {
      const response = await fetchMaxEducations();
      const options = transformToFilterOptions(response.data || [], 'name', 'id');
      
      set((state) => ({
        maxEducations: options,
        loading: { ...state.loading, maxEducations: false },
        lastFetched: { ...state.lastFetched, maxEducations: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, maxEducations: false },
        errors: {
          ...state.errors,
          maxEducations: error instanceof Error ? error.message : 'Failed to fetch max educations'
        }
      }));
    }
  },
  
  // Fetch organization industries
  fetchOrganizationIndustries: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.organizationIndustries, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, organizationIndustries: true },
      errors: { ...state.errors, organizationIndustries: null }
    }));
    
    try {
      const response = await fetchOrganizationIndustries();
      const options = transformToFilterOptions(response.data || [], 'name', 'id');
      
      set((state) => ({
        organizationIndustries: options,
        loading: { ...state.loading, organizationIndustries: false },
        lastFetched: { ...state.lastFetched, organizationIndustries: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, organizationIndustries: false },
        errors: {
          ...state.errors,
          organizationIndustries: error instanceof Error ? error.message : 'Failed to fetch organization industries'
        }
      }));
    }
  },
  
  // Fetch hiring flows
  fetchHiringFlows: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.hiringFlows, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, hiringFlows: true },
      errors: { ...state.errors, hiringFlows: null }
    }));
    
    try {
      const response = await fetchHiringFlow();
      const options = transformToFilterOptions(response.data || [], 'name', 'id');
      
      set((state) => ({
        hiringFlows: options,
        loading: { ...state.loading, hiringFlows: false },
        lastFetched: { ...state.lastFetched, hiringFlows: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, hiringFlows: false },
        errors: {
          ...state.errors,
          hiringFlows: error instanceof Error ? error.message : 'Failed to fetch hiring flows'
        }
      }));
    }
  },
  
  // Fetch assessments
  fetchAssessments: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.assessments, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, assessments: true },
      errors: { ...state.errors, assessments: null }
    }));
    
    try {
      const response = await fetchAssessments('');
      const options = transformToFilterOptions(response.data || [], 'title', 'id');
      
      set((state) => ({
        assessments: options,
        loading: { ...state.loading, assessments: false },
        lastFetched: { ...state.lastFetched, assessments: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, assessments: false },
        errors: {
          ...state.errors,
          assessments: error instanceof Error ? error.message : 'Failed to fetch assessments'
        }
      }));
    }
  },
  
  // Fetch jobs
  fetchJobs: async (force = false) => {
    const state = get();
    if (!needsRefresh(state.lastFetched.jobs, force)) return;
    
    set((state) => ({
      loading: { ...state.loading, jobs: true },
      errors: { ...state.errors, jobs: null }
    }));
    
    try {
      const response = await fetchJobs();
      const options = transformToFilterOptions(response.data || [], 'title', 'id');
      
      set((state) => ({
        jobs: options,
        loading: { ...state.loading, jobs: false },
        lastFetched: { ...state.lastFetched, jobs: Date.now() }
      }));
    } catch (error) {
      set((state) => ({
        loading: { ...state.loading, jobs: false },
        errors: {
          ...state.errors,
          jobs: error instanceof Error ? error.message : 'Failed to fetch jobs'
        }
      }));
    }
  },
  
  // Initialize all filters
  initializeFilters: async () => {
    const actions = get();
    // Fetch all metadata in parallel
    await Promise.allSettled([
      actions.fetchJobCategories(),
      actions.fetchJobIndustries(),
      actions.fetchJobTypes(),
      actions.fetchJobTitles(),
      actions.fetchMaxEducations(),
      actions.fetchOrganizationIndustries(),
      actions.fetchHiringFlows(),
      actions.fetchAssessments(),
      actions.fetchJobs(),
      actions.fetchCountries(),
    ]);
  },
  
  // Ensure essential filters are available with fallback data
  ensureEssentialFilters: () => {
    const state = get();
    const updates: Partial<FilterState> = {};
    
    // Ensure job categories have fallback data if empty
    if (!state.jobCategories || state.jobCategories.length === 0) {
      updates.jobCategories = fallbackData.jobCategories;
    }
    
    // Ensure job types have fallback data if empty
    if (!state.jobTypes || state.jobTypes.length === 0) {
      updates.jobTypes = fallbackData.jobTypes;
    }
    
    // Ensure countries have fallback data if empty
    if (!state.countries || state.countries.length === 0) {
      updates.countries = fallbackData.countries;
    }
    
    // Apply updates if any
    if (Object.keys(updates).length > 0) {
      set((prevState) => ({ ...prevState, ...updates }));
    }
  },
  
  // Clear all cached data
  clearCache: () => {
    set({
      jobCategories: fallbackData.jobCategories,
      jobTypes: fallbackData.jobTypes,
      countries: fallbackData.countries,
      jobIndustries: [],
      jobTitles: [],
      maxEducations: [],
      organizationIndustries: [],
      hiringFlows: [],
      assessments: [],
      jobs: [],
      lastFetched: {
        jobCategories: null,
        jobTypes: null,
        countries: null,
        jobIndustries: null,
        jobTitles: null,
        maxEducations: null,
        organizationIndustries: null,
        hiringFlows: null,
        assessments: null,
        jobs: null,
      },
      errors: {
        jobCategories: null,
        jobTypes: null,
        countries: null,
        jobIndustries: null,
        jobTitles: null,
        maxEducations: null,
        organizationIndustries: null,
        hiringFlows: null,
        assessments: null,
        jobs: null,
      }
    });
  },
}),
{
  name: 'filter-storage',
  storage: createJSONStorage(() => localStorage),
  onRehydrateStorage: () => (state) => {
    // Mark as hydrated and ensure fallback data is available
    if (state) {
      state.hasHydrated = true;
      // Ensure essential filters have fallback data if empty
      if (!state.jobCategories || state.jobCategories.length === 0) {
        state.jobCategories = fallbackData.jobCategories;
      }
      if (!state.jobTypes || state.jobTypes.length === 0) {
        state.jobTypes = fallbackData.jobTypes;
      }
      if (!state.countries || state.countries.length === 0) {
        state.countries = fallbackData.countries;
      }
    }
  },
  // Only persist filter options and lastFetched timestamps
  partialize: (state: FilterState) => ({
    jobCategories: state.jobCategories,
    jobTypes: state.jobTypes,
    countries: state.countries,
    jobIndustries: state.jobIndustries,
    jobTitles: state.jobTitles,
    maxEducations: state.maxEducations,
    organizationIndustries: state.organizationIndustries,
    hiringFlows: state.hiringFlows,
    assessments: state.assessments,
    jobs: state.jobs,
    lastFetched: state.lastFetched,
  }),
}
)
);
