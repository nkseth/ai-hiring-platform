'use client';

import { useState } from 'react';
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
import { toast } from 'sonner';
import { Loader2, Search } from 'lucide-react';
import {
  searchCandidates,
  getCandidateDebugState
} from '@/lib/actions/admin/candidate-debug';

export default function CandidateDebugDashboard() {
  const [email, setEmail] = useState('');
  const [searching, setSearching] = useState(false);
  const [loadingDebug, setLoadingDebug] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);

  const handleSearch = async () => {
    const query = email.trim();
    if (!query) {
      toast.error('Enter a candidate email');
      return;
    }

    setSearching(true);
    setSelected(null);
    try {
      const res = await searchCandidates(query);
      if (res.success) {
        const rows = Array.isArray(res.data) ? res.data : [];
        setResults(rows);
        if (rows.length === 0) toast.info('No candidates found');
      } else {
        toast.error(res.error || 'Search failed');
      }
    } catch {
      toast.error('Search failed');
    } finally {
      setSearching(false);
    }
  };

  const viewCandidate = async (jobUserId: number) => {
    setLoadingDebug(true);
    try {
      const data = await getCandidateDebugState(jobUserId);
      if (!data) {
        toast.error('Failed to load candidate debug state');
        return;
      }
      setSelected(data);
    } catch {
      toast.error('Failed to load candidate debug state');
    } finally {
      setLoadingDebug(false);
    }
  };

  const statusVariant = (status?: string) => {
    const value = (status || '').toUpperCase();
    if (
      value === 'COMPLETED' ||
      value === 'SUCCESS' ||
      value === 'PROCESSED' ||
      value === 'APPROVED'
    ) {
      return 'success';
    }
    if (
      value === 'FAILED' ||
      value === 'REJECTED' ||
      value === 'FAILURE' ||
      value === 'ERROR'
    ) {
      return 'destructive';
    }
    if (
      value === 'IN_PROGRESS' ||
      value === 'SCHEDULED' ||
      value === 'PROCESSING' ||
      value === 'WARNING'
    ) {
      return 'warning';
    }
    return 'secondary';
  };

  return (
    <div className='space-y-6'>
      <Card>
        <CardHeader>
          <CardTitle className='text-base'>Search Candidate</CardTitle>
          <CardDescription>
            Find a candidate by email to inspect their pipeline state
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='flex flex-wrap gap-2'>
            <div className='relative max-w-md flex-1'>
              <Search className='text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4' />
              <Input
                placeholder='candidate@example.com'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearch();
                }}
                className='pl-8'
              />
            </div>
            <Button onClick={handleSearch} disabled={searching}>
              {searching ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  Searching...
                </>
              ) : (
                'Search'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {results.length > 0 && !selected && (
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Search Results</CardTitle>
            <CardDescription>
              {results.length} candidate{results.length === 1 ? '' : 's'} found
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className='space-y-4'>
              {results.map((candidate: any) => (
                <div key={`${candidate.email}-${candidate.id}`} className='rounded-lg border p-4'>
                  <div>
                    <div className='font-medium'>
                      {[candidate.firstName, candidate.lastName]
                        .filter(Boolean)
                        .join(' ') || 'Unnamed candidate'}
                    </div>
                    <div className='text-muted-foreground text-sm'>
                      {candidate.email}
                    </div>
                  </div>

                  {(candidate.jobUsers || []).length === 0 ? (
                    <p className='text-muted-foreground mt-3 text-sm'>
                      No job applications linked
                    </p>
                  ) : (
                    <div className='mt-3 space-y-2'>
                      {candidate.jobUsers.map((ju: any) => (
                        <div
                          key={ju.id}
                          className='bg-muted/40 flex flex-wrap items-center justify-between gap-2 rounded-md border p-2'
                        >
                          <div className='text-sm'>
                            <div className='font-medium'>
                              {ju.job?.title || `Job #${ju.jobId}`}
                            </div>
                            <div className='text-muted-foreground text-xs'>
                              Org:{' '}
                              {ju.job?.organization?.name ||
                                (ju.organizationId
                                  ? `#${ju.organizationId}`
                                  : 'N/A')}{' '}
                              · Stage: {ju.currentStage || 'N/A'} · Status:{' '}
                              {ju.stageStatus || 'N/A'}
                            </div>
                          </div>
                          <Button
                            size='sm'
                            variant='outline'
                            disabled={loadingDebug}
                            onClick={() => viewCandidate(ju.id)}
                          >
                            {loadingDebug ? (
                              <Loader2 className='h-4 w-4 animate-spin' />
                            ) : (
                              'Debug'
                            )}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selected && (
        <div className='space-y-4'>
          <Button variant='outline' onClick={() => setSelected(null)}>
            Back to Results
          </Button>

          <Card>
            <CardHeader>
              <CardTitle className='text-base'>
                {[selected.candidate?.firstName, selected.candidate?.lastName]
                  .filter(Boolean)
                  .join(' ') || 'Candidate'}
              </CardTitle>
              <CardDescription>
                {selected.candidate?.email || 'No email'} · Job:{' '}
                {selected.job?.title || 'Unknown'} · Org:{' '}
                {selected.job?.organization?.name || 'Unknown'}
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-6'>
              <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-4'>
                <div>
                  <div className='text-muted-foreground text-xs'>Current Stage</div>
                  <div className='font-medium'>
                    {selected.jobUser?.currentStage || 'N/A'}
                  </div>
                </div>
                <div>
                  <div className='text-muted-foreground text-xs'>Stage Index</div>
                  <div className='font-medium'>
                    {selected.jobUser?.currentLevel ?? 'N/A'}
                  </div>
                </div>
                <div>
                  <div className='text-muted-foreground text-xs'>Stage Status</div>
                  <div className='font-medium'>
                    <Badge variant={statusVariant(selected.jobUser?.overallStatus)}>
                      {selected.jobUser?.overallStatus || 'UNKNOWN'}
                    </Badge>
                  </div>
                </div>
                <div>
                  <div className='text-muted-foreground text-xs'>AI / Fit Score</div>
                  <div className='font-medium'>
                    {selected.jobUser?.aiScore ?? 'N/A'}
                  </div>
                </div>
              </div>

              {selected.progress && (
                <div className='rounded-lg border p-3'>
                  <div className='mb-2 text-sm font-semibold'>Hiring Progress</div>
                  <div className='grid gap-3 md:grid-cols-3'>
                    <div>
                      <div className='text-muted-foreground text-xs'>Status</div>
                      <Badge variant={statusVariant(selected.progress.status)}>
                        {selected.progress.status}
                      </Badge>
                    </div>
                    <div>
                      <div className='text-muted-foreground text-xs'>Flow</div>
                      <div className='text-sm'>
                        {selected.progress.hiringFlow?.name || 'N/A'}
                      </div>
                    </div>
                    <div>
                      <div className='text-muted-foreground text-xs'>
                        Current Flow Stage
                      </div>
                      <div className='text-sm'>
                        {selected.progress.currentStage?.stageName || 'N/A'}
                      </div>
                    </div>
                  </div>
                  {selected.progress.rejectionReason && (
                    <p className='text-destructive mt-2 text-xs'>
                      {selected.progress.rejectionReason}
                    </p>
                  )}
                </div>
              )}

              <div>
                <h4 className='mb-2 text-sm font-semibold'>Stage Progress</h4>
                <div className='space-y-2'>
                  {(selected.stageProgress || []).length === 0 && (
                    <p className='text-muted-foreground text-sm'>
                      No stage progress records
                    </p>
                  )}
                  {(selected.stageProgress || []).map((sp: any) => (
                    <div key={sp.id} className='rounded-lg border p-3'>
                      <div className='flex items-center justify-between gap-2'>
                        <span className='font-medium'>
                          {sp.stage}
                          {sp.level != null ? ` (Order ${sp.level})` : ''}
                        </span>
                        <Badge variant={statusVariant(sp.status)}>{sp.status}</Badge>
                      </div>
                      {(sp.levelAttempts || []).length > 0 && (
                        <div className='mt-2 space-y-1'>
                          {sp.levelAttempts.map((attempt: any) => (
                            <div
                              key={attempt.id}
                              className='text-muted-foreground text-xs'
                            >
                              {attempt.levelName || `Attempt ${attempt.id}`}:{' '}
                              {attempt.status}
                              {attempt.createdAt
                                ? ` · ${new Date(attempt.createdAt).toLocaleString()}`
                                : ''}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {(selected.analysisQueue || []).length > 0 && (
                <div>
                  <h4 className='mb-2 text-sm font-semibold'>Recent Analysis Queue</h4>
                  <div className='max-h-48 space-y-2 overflow-y-auto'>
                    {selected.analysisQueue.map((item: any) => (
                      <div key={item.id} className='rounded-lg border p-2 text-sm'>
                        <div className='flex items-center gap-2'>
                          <Badge variant={statusVariant(item.status)}>
                            {item.status || 'UNKNOWN'}
                          </Badge>
                          <span className='font-medium'>
                            {item.type || item.queueType || `Queue #${item.id}`}
                          </span>
                        </div>
                        <div className='text-muted-foreground text-xs'>
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleString()
                            : '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(selected.recentAuditLogs || []).length > 0 && (
                <div>
                  <h4 className='mb-2 text-sm font-semibold'>Recent Audit Logs</h4>
                  <div className='max-h-60 space-y-2 overflow-y-auto'>
                    {selected.recentAuditLogs.map((log: any) => (
                      <div key={log.id} className='rounded-lg border p-2 text-sm'>
                        <div className='flex items-center gap-2'>
                          <Badge variant={statusVariant(log.status)}>
                            {log.status}
                          </Badge>
                          <span className='font-medium'>{log.action}</span>
                        </div>
                        {log.errorMessage && (
                          <div className='text-destructive text-xs'>
                            {log.errorMessage}
                          </div>
                        )}
                        <div className='text-muted-foreground text-xs'>
                          {log.createdAt
                            ? new Date(log.createdAt).toLocaleString()
                            : '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
