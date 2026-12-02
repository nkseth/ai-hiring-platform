'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { getExecutiveSummary } from '@/lib/actions/analytics';
import type { ExecutiveSummaryResponse } from '@/types/analytics';
import { CandidateQuality } from './candidate-quality';
import { AnalyticsErrorState } from './analytics-error-state';
import { useDashboardDate } from '@/features/overview/context/dashboard-date-context';
import { format } from 'date-fns';

interface ExecutiveSummaryProps {
  period?: string;
}

export function ExecutiveSummary({ period = '30d' }: ExecutiveSummaryProps) {
  const { dateRange } = useDashboardDate();
  const [data, setData] = React.useState<ExecutiveSummaryResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    const from = format(dateRange.from, 'yyyy-MM-dd');
    const to = format(dateRange.to, 'yyyy-MM-dd');
    const execResult = await getExecutiveSummary({ from, to });

    if (execResult?.error) {
      setError(execResult.message || 'Failed to load data');
      setData(null);
    } else if (execResult?.data) {
      setData(execResult.data);
      setError(null);
    } else {
      setError('No data received');
      setData(null);
    }

    setLoading(false);
  }, [dateRange]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return <ExecutiveSummarySkeleton />;
  }

  if (error) {
    return (
      <AnalyticsErrorState 
        title="Executive Summary" 
        description={error} 
        onRetry={fetchData}
      />
    );
  }

  if (!data) {
    return null;
  }

  const { topIssues } = data;

  return (
    <div className="space-y-4">
      {/* Issues & Quality — stacked (this now lives in a narrow sidebar column) */}
      <div className="grid grid-cols-1 gap-4">
        {/* Top Issues */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                  Top Issues
                </CardTitle>
                <CardDescription className="text-xs">Areas requiring attention</CardDescription>
              </div>
              {topIssues && topIssues.length > 0 && (
                <Badge variant="outline" className="text-xs text-amber-500 border-amber-500/30 bg-amber-500/10">
                  {topIssues.length} {topIssues.length === 1 ? 'issue' : 'issues'}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topIssues && topIssues.length > 0 ? (
                topIssues.map((issue, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-amber-500/5 border border-amber-500/10">
                    <div className="mt-1 h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                    <p className="text-sm">{issue}</p>
                  </div>
                ))
              ) : (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  <p className="text-sm">No critical issues detected</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        {/* Candidate Quality in place of recommendations */}
        <CandidateQuality period={period} />
      </div>
    </div>
  );
}

function ExecutiveSummarySkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4">
        {[...Array(2)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[...Array(3)].map((_, j) => (
                  <Skeleton key={j} className="h-12 w-full" />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
