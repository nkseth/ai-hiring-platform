'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { getBulkOperations, getBulkOperationFilters } from '@/lib/actions/admin/bulk-operations';

export default function BulkOperationsDashboard() {
  const [loading, setLoading] = useState(true);
  const [operations, setOperations] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pageSize: 20, totalPages: 0 });
  const [filters, setFilters] = useState({ organizationId: '', status: '', actionType: '' });
  const [filterOptions, setFilterOptions] = useState({ statuses: [], actionTypes: [] });

  const fetchOperations = async (page = 1) => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, pageSize: 20 };
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params[key] = value;
      });
      const result = await getBulkOperations(params);
      setOperations(result.data || []);
      setPagination(result.pagination || pagination);
    } catch (err) {
      toast.error('Failed to load bulk operations');
    } finally {
      setLoading(false);
    }
  };

  const fetchFilters = async () => {
    try {
      const res = await getBulkOperationFilters();
      if (res.success) setFilterOptions(res.data);
    } catch (err) {
      // silently fail
    }
  };

  useEffect(() => {
    fetchFilters();
    fetchOperations(1);
  }, []);

  const statusVariant = (status: string) => {
    if (status === 'COMPLETED') return 'success';
    if (status === 'FAILED' || status === 'CANCELLED') return 'destructive';
    if (status === 'IN_PROGRESS' || status === 'QUEUED') return 'warning';
    return 'secondary';
  };

  const progress = (op: any) => {
    if (!op.totalCount) return 0;
    return Math.round((op.processedCount / op.totalCount) * 100);
  };

  return (
    <div className='space-y-6'>
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='grid gap-4 md:grid-cols-4'>
            <div>
              <Label className='text-xs'>Org ID</Label>
              <Input
                placeholder='Organization ID'
                value={filters.organizationId}
                onChange={e => setFilters(prev => ({ ...prev, organizationId: e.target.value }))}
              />
            </div>
            <div>
              <Label className='text-xs'>Status</Label>
              <select
                className='border-input bg-background h-9 w-full rounded-md border px-3 text-sm'
                value={filters.status}
                onChange={e => setFilters(prev => ({ ...prev, status: e.target.value }))}
              >
                <option value=''>All</option>
                {filterOptions.statuses.map((s: string) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <Label className='text-xs'>Action Type</Label>
              <select
                className='border-input bg-background h-9 w-full rounded-md border px-3 text-sm'
                value={filters.actionType}
                onChange={e => setFilters(prev => ({ ...prev, actionType: e.target.value }))}
              >
                <option value=''>All</option>
                {filterOptions.actionTypes.map((t: string) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className='flex items-end'>
              <Button onClick={() => fetchOperations(1)}>Filter</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bulk Operations</CardTitle>
          <CardDescription>
            {pagination.total} total operations
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className='space-y-2'>
              <Skeleton className='h-8 w-full' />
              <Skeleton className='h-8 w-full' />
              <Skeleton className='h-8 w-full' />
            </div>
          ) : (
            <>
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead>
                    <tr className='border-b text-left'>
                      <th className='py-2 font-medium'>Name</th>
                      <th className='py-2 font-medium'>Type</th>
                      <th className='py-2 font-medium'>Status</th>
                      <th className='py-2 font-medium'>Organization</th>
                      <th className='py-2 font-medium'>Progress</th>
                      <th className='py-2 font-medium'>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {operations.length === 0 && (
                      <tr>
                        <td colSpan={6} className='text-muted-foreground py-8 text-center'>
                          No bulk operations found
                        </td>
                      </tr>
                    )}
                    {operations.map((op: any) => (
                      <tr key={op.id} className='border-b'>
                        <td className='py-2'>
                          <div className='font-medium'>{op.name}</div>
                          <div className='text-muted-foreground text-xs'>
                            Job: {op.job?.title || `#${op.jobId}`}
                          </div>
                        </td>
                        <td className='py-2'>{op.actionType}</td>
                        <td className='py-2'>
                          <Badge variant={statusVariant(op.status)}>{op.status}</Badge>
                        </td>
                        <td className='py-2'>{op.organization?.name || `Org #${op.organizationId}`}</td>
                        <td className='py-2'>
                          <div className='w-32'>
                            <div className='flex justify-between text-xs'>
                              <span>{progress(op)}%</span>
                              <span className='text-muted-foreground'>
                                {op.processedCount}/{op.totalCount}
                              </span>
                            </div>
                            <div className='mt-1 h-2 w-full rounded-full bg-secondary'>
                              <div
                                className='h-2 rounded-full bg-primary'
                                style={{ width: `${progress(op)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className='py-2 whitespace-nowrap'>
                          {new Date(op.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className='mt-4 flex items-center justify-between'>
                <Button
                  variant='outline'
                  disabled={pagination.page <= 1}
                  onClick={() => fetchOperations(pagination.page - 1)}
                >
                  Previous
                </Button>
                <span className='text-sm text-muted-foreground'>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant='outline'
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchOperations(pagination.page + 1)}
                >
                  Next
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
