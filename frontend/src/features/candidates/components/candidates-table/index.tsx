'use client';

import { PostDataTable } from '@/components/ui/table/post-data-table';
import { PostTableToolbar } from '@/components/ui/table/post-table-toolbar';
import type { PostDataTableFilters } from '@/hooks/use-post-data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useCallback, useTransition, useEffect, useMemo } from 'react';
import { AddCandidateButton } from '../add-candidate-button';
import { useCandidateEvents } from '@/hooks/use-candidate-event';
import { candidatesFilterCache } from '@/lib/filter-cache';
import { BulkOperationButton } from './bulk-operations';

interface CandidatesTableProps<TData, TValue> {
  data: TData[];
  totalItems: number;
  columns: ColumnDef<TData, TValue>[];
  jobId: string;
  initialFilters?: Partial<PostDataTableFilters>;
}

// Server-side filter format
interface ServerFilters {
  page?: number;
  perPage?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  riskStatus?: string;
  overallScore?: number;
  appliedDateFrom?: string;
  appliedDateTo?: string;
  stageFilters?: Array<{
    hiringStage: string;
    status: string;
    minStageScore?: number;
  }>;
  questionnaireFilters?: Array<{
    questionId: number;
    expectedAnswer: string | string[];
  }>;
}

export function CandidatesTable<TData, TValue>({
  data,
  totalItems,
  columns,
  jobId,
  initialFilters
}: CandidatesTableProps<TData, TValue>) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [shouldRefresh, setShouldRefresh] = useState(false);

  // Initialize SSE connection for this job
  useCandidateEvents(Number(jobId));

  // Effect to handle router refresh after filter changes
  useEffect(() => {
    if (shouldRefresh) {
      startTransition(() => {
        router.refresh();
      });
      setShouldRefresh(false);
    }
  }, [shouldRefresh, router]);

  // Get initial filters from cache or defaults - memoized to prevent re-computation
  const defaultFilters = useMemo((): Partial<PostDataTableFilters> => {
    const cacheKey = `job_${jobId}`;
    const cachedFilters = candidatesFilterCache.get<ServerFilters>(cacheKey);
    
    // Convert cached server format back to PostDataTableFilters format
    if (cachedFilters) {
      return {
        page: cachedFilters.page || 1,
        pageSize: cachedFilters.perPage || 10,
        search: cachedFilters.search,
        sortBy: cachedFilters.sortBy || 'createdAt',
        sortOrder: cachedFilters.sortOrder || 'desc',
        riskStatus: cachedFilters.riskStatus,
        overallScore: cachedFilters.overallScore,
        appliedDateFrom: cachedFilters.appliedDateFrom,
        appliedDateTo: cachedFilters.appliedDateTo,
        stageFilters: cachedFilters.stageFilters || [],
        questionnaireFilters: cachedFilters.questionnaireFilters || [],
        ...initialFilters
      };
    }
    
    return {
      page: 1,
      pageSize: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      stageFilters: [],
      questionnaireFilters: [],
      ...initialFilters
    };
  }, [jobId, initialFilters]);

  // Handle filter changes - save to cache and trigger refresh
  const handleFiltersChange = useCallback(
    (filters: PostDataTableFilters) => {
      // Save filters to localStorage cache
      const cacheKey = `job_${jobId}`;
      
      // Convert PostDataTableFilters to the format expected by the server
      const serverFilters = {
        page: filters.page,
        perPage: filters.pageSize,
        search: filters.search,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        riskStatus: filters.riskStatus,
        overallScore: filters.overallScore,
        appliedDateFrom: filters.appliedDateFrom,
        appliedDateTo: filters.appliedDateTo,
        stageFilters: filters.stageFilters,
        questionnaireFilters: filters.questionnaireFilters
      };
      
      candidatesFilterCache.set(cacheKey, serverFilters);
      
      // Sync to cookie for server-side access
      document.cookie = `candidates_filters_${jobId}=${encodeURIComponent(JSON.stringify(serverFilters))}; path=/; max-age=86400; SameSite=Lax`;
      
      // Defer to avoid setState-during-render warning (PostDataTable calls this during its render cycle)
      setTimeout(() => setShouldRefresh(true), 0);
    },
    [jobId, setShouldRefresh]
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    startTransition(() => {
      router.refresh();
    });
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  return (
    <PostDataTable
      columns={columns}
      data={data}
      totalItems={totalItems}
      defaultFilters={defaultFilters}
      onFiltersChange={handleFiltersChange}
      isLoading={isRefreshing || isPending}
      jobId={jobId}
      toolbar={({
        table,
        filters,
        updateFilters,
        resetFilters,
        searchValue,
        onSearchChange,
        jobId
      }) => (
        <PostTableToolbar
          table={table}
          filters={filters}
          updateFilters={updateFilters}
          resetFilters={resetFilters}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          searchPlaceholder="Search candidates..."
          enableViewOptions={true}
          jobId={jobId}
        >
          <div className="flex items-center gap-2">
            <AddCandidateButton jobId={jobId || ''} />
            <BulkOperationButton jobId={Number(jobId)} />
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className=""
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              Refresh
            </Button>
          </div>
        </PostTableToolbar>
      )}
      emptyState={
        <div className="text-center py-8">
          <p className="text-muted-foreground">No candidates found</p>
          <p className="text-sm text-muted-foreground mt-2">
            Try adjusting your filters or add a new candidate
          </p>
        </div>
      }
    />
  );
}
