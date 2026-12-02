"use client"

import { useCallback, useMemo } from "react"
import { parseAsInteger, parseAsString, useQueryStates, type UseQueryStateOptions } from "nuqs"
import { useDebouncedCallback } from "@/hooks/use-debounced-callback"

interface UseJobListingStateProps {
  debounceMs?: number
  throttleMs?: number
  history?: "push" | "replace"
  shallow?: boolean
  scroll?: boolean
}

export function useJobListingState({
  debounceMs = 300,
  throttleMs = 50,
  history = "replace",
  shallow = true,
  scroll = false,
}: UseJobListingStateProps = {}) {
  
  const queryStateOptions = useMemo<Omit<UseQueryStateOptions<string>, 'parse'>>(() => ({
    history,
    scroll,
    shallow,
    throttleMs,
    debounceMs,
  }), [history, scroll, shallow, throttleMs, debounceMs])

  const [queryStates, setQueryStates] = useQueryStates({
    page: parseAsInteger.withOptions(queryStateOptions).withDefault(1),
    pageSize: parseAsInteger.withOptions(queryStateOptions).withDefault(12),
    search: parseAsString.withOptions(queryStateOptions).withDefault(""),
    location: parseAsString.withOptions(queryStateOptions).withDefault(""),
    jobType: parseAsString.withOptions(queryStateOptions).withDefault(""),
    jobCategory: parseAsString.withOptions(queryStateOptions).withDefault(""),
    expiryDateFrom: parseAsString.withOptions(queryStateOptions).withDefault(""),
    expiryDateTo: parseAsString.withOptions(queryStateOptions).withDefault(""),
  })

  // Debounced search handler with optimizations
  const debouncedSetSearch = useDebouncedCallback((value: string) => {
    setQueryStates({ search: value, page: 1 })
  }, debounceMs)

  // Optimized handlers with memoization
  const handleSearch = useCallback((value: string) => {
    debouncedSetSearch(value)
  }, [debouncedSetSearch])

  const handleFilterChange = useCallback((key: string, value: string) => {
    const normalizedValue = value || ""
    setQueryStates({ [key]: normalizedValue, page: 1 })
  }, [setQueryStates])

  const handlePageChange = useCallback((page: number) => {
    setQueryStates({ page })
    if (scroll) {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }, [setQueryStates, scroll])

  const handlePageSizeChange = useCallback((pageSize: string) => {
    const newSize = parseInt(pageSize)
    setQueryStates({ pageSize: newSize, page: 1 })
  }, [setQueryStates])

  const clearFilters = useCallback(() => {
    setQueryStates({
      search: "",
      location: "",
      jobType: "",
      jobCategory: "",
      expiryDateFrom: "",
      expiryDateTo: "",
      page: 1
    })
  }, [setQueryStates])

  // Computed values with optimized memoization
  const hasActiveFilters = useMemo(() => Boolean(
    queryStates.search || 
    queryStates.location || 
    queryStates.jobType || 
    queryStates.jobCategory ||
    queryStates.expiryDateFrom ||
    queryStates.expiryDateTo
  ), [queryStates])

  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (queryStates.search) count++
    if (queryStates.location) count++
    if (queryStates.jobType) count++
    if (queryStates.jobCategory) count++
    if (queryStates.expiryDateFrom || queryStates.expiryDateTo) count++
    return count
  }, [queryStates])

  // API parameters (without empty strings)
  const apiParams = useMemo(() => ({
    page: queryStates.page,
    pageSize: queryStates.pageSize,
    search: queryStates.search || undefined,
    location: queryStates.location || undefined,
    jobType: queryStates.jobType || undefined,
    jobCategory: queryStates.jobCategory || undefined,
    expiryDateFrom: queryStates.expiryDateFrom || undefined,
    expiryDateTo: queryStates.expiryDateTo || undefined,
  }), [queryStates])

  return {
    // Current state
    queryStates,
    apiParams,
    
    // Computed values
    hasActiveFilters,
    activeFiltersCount,
    
    // Optimized handlers
    handleSearch,
    handleFilterChange,
    handlePageChange,
    handlePageSizeChange,
    clearFilters,
    
    // Direct setter for complex updates
    setQueryStates,
  }
}
