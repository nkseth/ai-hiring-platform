'use client';

import { useEffect } from 'react';
import { candidatesFilterCache } from '@/lib/filter-cache';

interface CandidateFilterSyncProps {
  jobId: string;
}

/**
 * Client component that syncs localStorage filters to cookies
 * This allows the server component to access the filter state
 */
export function CandidateFilterSync({ jobId }: CandidateFilterSyncProps) {
  useEffect(() => {
    const syncFilters = () => {
      const cacheKey = `job_${jobId}`;
      let filters = candidatesFilterCache.get(cacheKey);
      
      // If no filters exist, set defaults
      if (!filters) {
        filters = {
          page: 1,
          perPage: 10,
          sortBy: 'createdAt',
          sortOrder: 'desc'
        };
        candidatesFilterCache.set(cacheKey, filters);
      }
      
      // Set cookie with filters for server-side access
      document.cookie = `candidates_filters_${jobId}=${encodeURIComponent(JSON.stringify(filters))}; path=/; max-age=86400; SameSite=Lax`;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Synced filters to cookie:', filters);
      }
    };

    // Sync immediately on mount
    syncFilters();

    // Sync on storage changes (from other tabs)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key?.includes(`candidates_filters:job_${jobId}`)) {
        syncFilters();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [jobId]);

  return null;
}
