"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { 
  Grid3X3, 
  List, 
  Search, 
  RefreshCw,
  Table,
} from "lucide-react"

import { PublicJobs } from "@/types/public-job"
import { cn } from "@/lib/utils"
import { InlineFilters } from "./inline-filters"
import { JobCard } from "./job-card"
import { JobListItem } from "./job-list-item"
import { JobTable } from "./job-table"
import { ResponsiveJobsSkeleton } from "./skeleton"
import { PageSkeleton } from "./page-skeleton"
import { Pagination } from "./pagination"
import { useJobListingState } from "../../hooks/use-job-listing-state"
import { useDebounce } from "@/hooks/use-debounce"
import { useIsMobile } from "@/hooks/use-mobile"

type ViewMode = "grid" | "list" | "table"

interface ResponsiveJobListingProps {
  data: PublicJobs[]
  totalItems: number
  onRefresh?: () => Promise<void> | void
  isLoading?: boolean
  isInitialLoading?: boolean
  error?: string | null
}

const ITEMS_PER_PAGE_OPTIONS = [6, 12, 24, 48]

export function ResponsiveJobListing({
  data,
  totalItems,
  onRefresh,
  isLoading = false,
  isInitialLoading = false,
  error = null,
}: ResponsiveJobListingProps) {
  const router = useRouter()
  const [viewMode, setViewMode] = useState<ViewMode>("grid")
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [searchInput, setSearchInput] = useState("")
  
  // Check if we're on mobile to hide table view
  const isMobile = useIsMobile()

  // Use optimized state management hook
  const {
    queryStates,
    hasActiveFilters,
    activeFiltersCount,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    handlePageSizeChange,
    clearFilters,
  } = useJobListingState({
    scroll: true,
    debounceMs: 400,
    throttleMs: 100,
  })

  // Switch away from table view on mobile
  useEffect(() => {
    if (isMobile && viewMode === "table") {
      setViewMode("grid")
    }
  }, [isMobile, viewMode])

  // Debounce search input to reduce API calls
  const debouncedSearchValue = useDebounce(searchInput, 300)

  // Update search in URL when debounced value changes
  useEffect(() => {
    if (debouncedSearchValue !== queryStates.search) {
      handleSearch(debouncedSearchValue)
    }
  }, [debouncedSearchValue, queryStates.search, handleSearch])

  // Update local search input when URL changes (e.g., back button)
  useEffect(() => {
    if (queryStates.search !== searchInput) {
      setSearchInput(queryStates.search)
    }
  }, [queryStates.search, searchInput])

  const pageCount = Math.ceil(totalItems / queryStates.pageSize)
  const startItem = (queryStates.page - 1) * queryStates.pageSize + 1
  const endItem = Math.min(queryStates.page * queryStates.pageSize, totalItems)

  // Show page skeleton for initial loading
  if (isInitialLoading) {
    return <PageSkeleton />
  }

  const handleRefresh = async () => {
    if (onRefresh) {
      setIsRefreshing(true)
      try {
        await onRefresh()
      } catch (error) {
        // Handle refresh error silently
      } finally {
        setIsRefreshing(false)
      }
    } else {
      setIsRefreshing(true)
      router.refresh()
      setTimeout(() => setIsRefreshing(false), 1000)
    }
  }

  const handleSearchInputChange = (value: string) => {
    setSearchInput(value)
  }

  return (
    <div className="w-full max-w-full space-y-6 overflow-x-hidden">
      {/* Header with Search and Controls */}
      <div className="flex flex-col gap-4 w-full">
        {/* Search and View Toggle Row */}
        <div className="flex flex-col lg:flex-row gap-4 w-full items-start lg:items-center">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0 order-2 lg:order-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search jobs, companies, locations..."
              value={searchInput}
              onChange={(e) => handleSearchInputChange(e.target.value)}
              className="pl-10 w-full"
            />
          </div>
          
          {/* Controls Row */}
          <div className="flex items-center justify-between lg:justify-end gap-4 w-full lg:w-auto order-1 lg:order-2">
            {/* Refresh Button */}
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={isRefreshing || isLoading}
              size="sm"
            >
              <RefreshCw className={cn("h-4 w-4 mr-2", (isRefreshing || isLoading) && "animate-spin")} />
              Refresh
            </Button>
            
            {/* View Mode Toggle */}
            <div className="flex rounded-md border bg-background">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="rounded-r-none border-r-0"
              >
                <Grid3X3 className="h-4 w-4" />
                <span className="hidden sm:ml-2 sm:inline">Grid</span>
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="sm:rounded-l-none md:rounded-none"
              >
                <List className="h-4 w-4" />
                <span className="hidden sm:ml-2 sm:inline">List</span>
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="rounded-l-none hidden md:flex"
              >
                <Table className="h-4 w-4" />
                <span className="hidden sm:ml-2 sm:inline">Table</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <InlineFilters
          filters={queryStates}
          onFilterChange={handleFilterChange}
          onClearAll={clearFilters}
          activeFiltersCount={activeFiltersCount}
        />
      </div>

      {/* Error Banner */}
      {error && data.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="text-red-600 text-sm font-medium">
                Warning: Some data may be outdated
              </div>
              <div className="text-red-600 text-sm">
                {error}
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing || isLoading}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              Retry
            </Button>
          </div>
        </div>
      )}

      {/* Results Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
        <div className="text-sm text-muted-foreground">
          Showing {startItem}-{endItem} of {totalItems} jobs
        </div>
        <div className="flex items-center gap-2 justify-center sm:justify-end">
          <span className="text-sm text-muted-foreground">Jobs per page:</span>
          <Select
            value={queryStates.pageSize.toString()}
            onValueChange={handlePageSizeChange}
          >
            <SelectTrigger className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ITEMS_PER_PAGE_OPTIONS.map((size) => (
                <SelectItem key={size} value={size.toString()}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Job Listings */}
      {data.length === 0 ? (
        <Card className="w-full">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">No jobs found</h3>
              <p className="text-muted-foreground mb-4">
                Try adjusting your search criteria or filters
              </p>
              {hasActiveFilters && (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="relative w-full">
          {/* Loading overlay with skeleton for filters/pagination */}
          {isLoading && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10 rounded-lg">
              <ResponsiveJobsSkeleton viewMode={viewMode} itemCount={queryStates.pageSize} />
            </div>
          )}
          
          {viewMode === "table" && !isMobile ? (
            <div className={cn("transition-opacity duration-200", isLoading && "opacity-30")}>
              <JobTable jobs={data} />
            </div>
          ) : (
            <div className={cn(
              "w-full transition-opacity duration-200",
              isLoading && "opacity-30",
              viewMode === "grid" || (viewMode === "table" && isMobile)
                ? "grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-fr"
                : "space-y-4"
            )}>
              {data.map((job) => (
                (viewMode === "grid" || (viewMode === "table" && isMobile)) ? (
                  <JobCard key={job.id} job={job} />
                ) : (
                  <JobListItem key={job.id} job={job} />
                )
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      <Pagination
        currentPage={queryStates.page}
        totalPages={pageCount}
        onPageChange={handlePageChange}
      />
    </div>
  )
}
