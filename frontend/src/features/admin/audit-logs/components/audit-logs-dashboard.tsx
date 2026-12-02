'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  X
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
  getAuditLogs,
  getAuditLogFilters,
  getAuditLogStats
} from '@/lib/actions/admin/audit-logs';

const DEFAULT_FILTERS = {
  organizationId: '',
  userId: '',
  action: '',
  entityType: '',
  status: '',
  search: '',
  dateFrom: '',
  dateTo: ''
};

const PAGE_SIZE_OPTIONS = [10, 20, 50];

function statusVariant(status?: string) {
  if (status === 'SUCCESS') return 'success';
  if (status === 'FAILURE') return 'destructive';
  return 'warning';
}

function formatAction(action?: string) {
  if (!action) return '—';
  return action.replace(/_/g, ' ');
}

function userLabel(user?: {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
} | null) {
  if (!user) return 'System';
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return name || user.email || 'Unknown user';
}

export default function AuditLogsDashboard() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    pageSize: 20,
    totalPages: 0
  });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);
  const [filterOptions, setFilterOptions] = useState<{
    actions: string[];
    entityTypes: string[];
    statuses: string[];
  }>({
    actions: [],
    entityTypes: [],
    statuses: []
  });
  const [stats, setStats] = useState<any>(null);
  const [pageSize, setPageSize] = useState(20);

  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([, value]) => Boolean(value)).length;
  }, [filters]);

  const fetchLogs = useCallback(
    async (
      page = 1,
      nextFilters = filters,
      nextPageSize = pageSize,
      opts?: { silent?: boolean }
    ) => {
      if (opts?.silent) setRefreshing(true);
      else setLoading(true);

      try {
        const params: Record<string, any> = {
          page,
          pageSize: nextPageSize
        };

        Object.entries(nextFilters).forEach(([key, value]) => {
          if (value) params[key] = value;
        });

        const result = await getAuditLogs(params);
        setLogs(result.data || []);
        setPagination(
          result.pagination || {
            total: 0,
            page,
            pageSize: nextPageSize,
            totalPages: 0
          }
        );
      } catch {
        toast.error('Failed to load audit logs');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters, pageSize]
  );

  const fetchFilters = useCallback(async () => {
    try {
      const res = await getAuditLogFilters();
      if (res.success && res.data) {
        setFilterOptions({
          actions: res.data.actions || [],
          entityTypes: res.data.entityTypes || [],
          statuses: res.data.statuses || []
        });
      }
    } catch {
      // keep empty options
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await getAuditLogStats(24);
      if (res.success) setStats(res.data);
    } catch {
      // keep empty stats
    }
  }, []);

  useEffect(() => {
    fetchFilters();
    fetchStats();
    fetchLogs(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDraft = (key: keyof typeof DEFAULT_FILTERS, value: string) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    setFilters(draftFilters);
    fetchLogs(1, draftFilters, pageSize);
  };

  const clearFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
    fetchLogs(1, DEFAULT_FILTERS, pageSize);
  };

  const handleRefresh = async () => {
    await Promise.all([
      fetchFilters(),
      fetchStats(),
      fetchLogs(pagination.page, filters, pageSize, { silent: true })
    ]);
  };

  const handlePageSizeChange = (value: string) => {
    const next = Number(value);
    setPageSize(next);
    fetchLogs(1, filters, next);
  };

  const goToPage = (page: number) => {
    if (page < 1 || page > Math.max(pagination.totalPages, 1)) return;
    fetchLogs(page, filters, pageSize);
  };

  return (
    <TooltipProvider>
      <div className='space-y-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <p className='text-muted-foreground text-sm'>
            {pagination.total.toLocaleString()} matching events
            {activeFilterCount > 0 ? ` · ${activeFilterCount} filter(s) active` : ''}
          </p>
          <Button
            variant='outline'
            size='sm'
            onClick={handleRefresh}
            disabled={loading || refreshing}
          >
            {refreshing ? (
              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
            ) : (
              <RefreshCw className='mr-2 h-4 w-4' />
            )}
            Refresh
          </Button>
        </div>

        {stats ? (
          <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
            <Card>
              <CardHeader className='pb-2'>
                <CardDescription>24h Events</CardDescription>
                <CardTitle className='text-2xl'>
                  {Number(stats.total || 0).toLocaleString()}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className='pb-2'>
                <CardDescription>24h Failures</CardDescription>
                <CardTitle className='text-destructive text-2xl'>
                  {Number(stats.failures || 0).toLocaleString()}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className='pb-2'>
                <CardDescription>Failure Rate</CardDescription>
                <CardTitle className='text-2xl'>{stats.failureRate ?? 0}%</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className='pb-2'>
                <CardDescription>Top Action</CardDescription>
                <CardTitle className='truncate text-lg'>
                  {formatAction(stats.byAction?.[0]?.action) || 'N/A'}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>
        ) : loading ? (
          <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className='h-24 w-full' />
            ))}
          </div>
        ) : null}

        <Card>
          <CardHeader className='pb-3'>
            <CardTitle className='text-base'>Filters</CardTitle>
            <CardDescription>
              Filter by action, entity, status, org/user IDs, date range, or free text
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs'>Search</Label>
                <div className='relative'>
                  <Search className='text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4' />
                  <Input
                    className='pl-8'
                    placeholder='User, org, action, error…'
                    value={draftFilters.search}
                    onChange={(e) => updateDraft('search', e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') applyFilters();
                    }}
                  />
                </div>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>Action</Label>
                <Select
                  value={draftFilters.action || 'ALL'}
                  onValueChange={(value) =>
                    updateDraft('action', value === 'ALL' ? '' : value)
                  }
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='All actions' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='ALL'>All actions</SelectItem>
                    {filterOptions.actions.map((action) => (
                      <SelectItem key={action} value={action}>
                        {formatAction(action)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>Entity Type</Label>
                <Select
                  value={draftFilters.entityType || 'ALL'}
                  onValueChange={(value) =>
                    updateDraft('entityType', value === 'ALL' ? '' : value)
                  }
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='All entities' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='ALL'>All entities</SelectItem>
                    {filterOptions.entityTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {formatAction(type)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>Status</Label>
                <Select
                  value={draftFilters.status || 'ALL'}
                  onValueChange={(value) =>
                    updateDraft('status', value === 'ALL' ? '' : value)
                  }
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='All statuses' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='ALL'>All statuses</SelectItem>
                    {filterOptions.statuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>Organization ID</Label>
                <Input
                  inputMode='numeric'
                  placeholder='e.g. 17'
                  value={draftFilters.organizationId}
                  onChange={(e) =>
                    updateDraft(
                      'organizationId',
                      e.target.value.replace(/[^\d]/g, '')
                    )
                  }
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>User ID</Label>
                <Input
                  inputMode='numeric'
                  placeholder='e.g. 6'
                  value={draftFilters.userId}
                  onChange={(e) =>
                    updateDraft('userId', e.target.value.replace(/[^\d]/g, ''))
                  }
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>From date</Label>
                <Input
                  type='date'
                  value={draftFilters.dateFrom}
                  onChange={(e) => updateDraft('dateFrom', e.target.value)}
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs'>To date</Label>
                <Input
                  type='date'
                  value={draftFilters.dateTo}
                  onChange={(e) => updateDraft('dateTo', e.target.value)}
                />
              </div>
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              <Button onClick={applyFilters} disabled={loading}>
                Apply filters
              </Button>
              <Button
                variant='outline'
                onClick={clearFilters}
                disabled={loading || activeFilterCount === 0}
              >
                <X className='mr-2 h-4 w-4' />
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='pb-3'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div>
                <CardTitle className='text-base'>Audit Logs</CardTitle>
                <CardDescription>
                  Newest events first · page {pagination.page} of{' '}
                  {Math.max(pagination.totalPages, 1)}
                </CardDescription>
              </div>
              <div className='flex items-center gap-2'>
                <Label className='text-muted-foreground text-xs'>Rows</Label>
                <Select
                  value={String(pageSize)}
                  onValueChange={handlePageSizeChange}
                >
                  <SelectTrigger className='h-8 w-[90px]'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className='space-y-2'>
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className='h-10 w-full' />
                ))}
              </div>
            ) : logs.length === 0 ? (
              <div className='text-muted-foreground flex flex-col items-center justify-center gap-2 py-16 text-sm'>
                <AlertTriangle className='h-8 w-8 opacity-40' />
                <p>No audit logs match the current filters</p>
                {activeFilterCount > 0 && (
                  <Button variant='outline' size='sm' onClick={clearFilters}>
                    Clear filters
                  </Button>
                )}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Organization</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => {
                      const createdAt = log.createdAt
                        ? new Date(log.createdAt)
                        : null;
                      const errorText = log.errorMessage || null;

                      return (
                        <TableRow key={log.id}>
                          <TableCell>
                            {createdAt ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className='cursor-default'>
                                    {formatDistanceToNow(createdAt, {
                                      addSuffix: true
                                    })}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {createdAt.toLocaleString()}
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                          <TableCell className='font-medium'>
                            {formatAction(log.action)}
                          </TableCell>
                          <TableCell>
                            <div className='flex flex-col'>
                              <span>{formatAction(log.entityType)}</span>
                              {log.entityId && (
                                <span className='text-muted-foreground text-xs'>
                                  #{log.entityId}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusVariant(log.status)}>
                              {log.status || 'UNKNOWN'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className='flex flex-col'>
                              <span>{log.organization?.name || 'System'}</span>
                              {log.organizationId != null && (
                                <span className='text-muted-foreground text-xs'>
                                  ID {log.organizationId}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className='flex flex-col'>
                              <span>{userLabel(log.user)}</span>
                              {log.user?.email && (
                                <span className='text-muted-foreground max-w-[180px] truncate text-xs'>
                                  {log.user.email}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className='max-w-[220px]'>
                            {errorText ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className='text-destructive block truncate'>
                                    {errorText}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent className='max-w-sm'>
                                  {errorText}
                                </TooltipContent>
                              </Tooltip>
                            ) : log.ipAddress ? (
                              <span className='text-muted-foreground text-xs'>
                                {log.ipAddress}
                              </span>
                            ) : (
                              <span className='text-muted-foreground'>—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>

                <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
                  <p className='text-muted-foreground text-sm'>
                    Showing{' '}
                    {logs.length === 0
                      ? 0
                      : (pagination.page - 1) * pagination.pageSize + 1}
                    –
                    {Math.min(
                      pagination.page * pagination.pageSize,
                      pagination.total
                    )}{' '}
                    of {pagination.total.toLocaleString()}
                  </p>
                  <div className='flex items-center gap-2'>
                    <Button
                      variant='outline'
                      size='sm'
                      disabled={pagination.page <= 1 || loading}
                      onClick={() => goToPage(pagination.page - 1)}
                    >
                      <ChevronLeft className='mr-1 h-4 w-4' />
                      Previous
                    </Button>
                    <Button
                      variant='outline'
                      size='sm'
                      disabled={
                        pagination.page >= pagination.totalPages ||
                        pagination.totalPages === 0 ||
                        loading
                      }
                      onClick={() => goToPage(pagination.page + 1)}
                    >
                      Next
                      <ChevronRight className='ml-1 h-4 w-4' />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
