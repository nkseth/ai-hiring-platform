"use client"

import { useEffect, useState, useTransition, useCallback } from "react"
import { ResponsiveJobListing } from "./job-listing"
import { getPublicJobs } from "@/lib/actions/public/public-job"
import { PublicJobs } from "@/types/public-job"
import { ResponsiveJobsSkeleton } from "./job-listing/skeleton"
import { useDebouncedCallback } from "@/hooks/use-debounced-callback"
import { useJobListingState } from "../hooks/use-job-listing-state"

interface JobData {
  jobs: PublicJobs[]
  total: number
}

// Cache key type for data fetching parameters
type CacheKey = {
  page: number
  pageSize: number
  search?: string
  location?: string
  jobType?: string
  jobCategory?: string
}

export function NewPublicJobsListing() {
  const [data, setData] = useState<JobData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  
  // Use optimized state management
  const { apiParams } = useJobListingState({
    debounceMs: 300,
  })
  
  // Cache for storing fetched data to avoid unnecessary API calls
  const [cache, setCache] = useState<Map<string, { data: JobData; timestamp: number }>>(new Map())
  
  // Cache configuration with optimizations
  const CACHE_DURATION = 3 * 60 * 1000 // 3 minutes in milliseconds (reduced for fresher data)
  const MAX_CACHE_SIZE = 100 // Increased cache size for better performance

  // Generate cache key from params
  const getCacheKey = useCallback((params: CacheKey): string => {
    return JSON.stringify(params)
  }, [])

  // Check if cached data is still valid
  const getCachedData = useCallback((key: string): JobData | null => {
    const cached = cache.get(key)
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data
    }
    return null
  }, [cache, CACHE_DURATION])

  // Store data in cache
  const setCachedData = useCallback((key: string, data: JobData) => {
    setCache(prev => {
      const newCache = new Map(prev)
      newCache.set(key, { data, timestamp: Date.now() })
      
      // Clean up old cache entries to prevent memory leaks
      if (newCache.size > MAX_CACHE_SIZE) {
        const entries = Array.from(newCache.entries())
        entries.sort((a, b) => a[1].timestamp - b[1].timestamp)
        // Remove oldest 20% of entries
        const entriesToRemove = Math.floor(MAX_CACHE_SIZE * 0.2)
        for (let i = 0; i < entriesToRemove; i++) {
          newCache.delete(entries[i][0])
        }
      }
      
      return newCache
    })
  }, [])

  // Optimized fetch function with caching and error handling
  const fetchData = useCallback(async (params: CacheKey, useTransition = false) => {
    const cacheKey = getCacheKey(params)
    
    // Check cache first
    const cachedData = getCachedData(cacheKey)
    if (cachedData) {
      setData(cachedData)
      setError(null)
      return
    }

    const performFetch = async () => {
      try {
        setError(null)
        
        const response = await getPublicJobs({
          page: params.page,
          pageSize: params.pageSize,
          search: params.search || undefined,
          location: params.location || undefined,
          jobType: params.jobType || undefined,
          jobCategory: params.jobCategory || undefined,
        })

        if (!response.success) {
          throw new Error(response.error || "Failed to fetch public jobs")
        }

        const newData = {
          jobs: response.data?.jobs || [],
          total: response.data?.total || 0
        }

        setData(newData)
        setCachedData(cacheKey, newData)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "An error occurred"
        setError(errorMessage)
        // Error logging removed for lint compliance
      } finally {
        setLoading(false)
      }
    }

    if (useTransition) {
      startTransition(() => {
        performFetch()
      })
    } else {
      setLoading(true)
      await performFetch()
    }
  }, [getCacheKey, getCachedData, setCachedData, startTransition])

  // Debounced fetch for search to avoid excessive API calls
  const debouncedFetch = useDebouncedCallback((params: CacheKey) => {
    fetchData(params, true)
  }, 300) // Reduced for better responsiveness

  // Effect to handle parameter changes
  useEffect(() => {
    const { search } = apiParams
    
    if (search) {
      // Use debounced fetch for search
      debouncedFetch(apiParams)
    } else {
      // Use immediate fetch for non-search params
      fetchData(apiParams, true)
    }
  }, [apiParams, fetchData, debouncedFetch])

  // Optimized refresh function that only refreshes current view
  const handleRefresh = useCallback(async () => {
    const cacheKey = getCacheKey(apiParams)
    // Remove from cache to force fresh data
    setCache(prev => {
      const newCache = new Map(prev)
      newCache.delete(cacheKey)
      return newCache
    })
    
    await fetchData(apiParams, true)
  }, [apiParams, getCacheKey, fetchData])

  // Show skeleton on initial load or when loading new data
  // Initial loading is now handled by the parent component with PageSkeleton
  if (loading && !data) {
    return null // Parent will show PageSkeleton
  }

  // Show error state with retry option
  if (error && !data) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">Error loading jobs</div>
        <div className="text-muted-foreground mb-4">{error}</div>
        <button
          onClick={handleRefresh}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
        >
          Try Again
        </button>
      </div>
    )
  }

  // Show previous data while loading new data (optimistic UI)
  if (!data) {
    return <ResponsiveJobsSkeleton viewMode="grid" itemCount={apiParams.pageSize} />
  }

  return (
    <ResponsiveJobListing 
      data={data.jobs} 
      totalItems={data.total} 
      onRefresh={handleRefresh}
      isLoading={isPending}
      isInitialLoading={loading && !data}
      error={error}
    />
  )
}
