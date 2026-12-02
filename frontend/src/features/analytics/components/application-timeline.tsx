'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp, Calendar } from 'lucide-react';
import { getTimelineAnalytics } from '@/lib/actions/analytics';
import type { TimelineResponse } from '@/types/analytics';
import { XAxis, YAxis, CartesianGrid, Area, AreaChart } from 'recharts';
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { AnalyticsErrorState } from './analytics-error-state';
import { useDashboardDate } from '@/features/overview/context/dashboard-date-context';
import { format } from 'date-fns';

interface ApplicationTimelineProps {
  period?: string;
}

const chartConfig = {
  applications: {
    label: 'Applications',
    // --primary is already a full oklch()/color value in this codebase's theme
    // tokens, not bare HSL channels — wrapping it in hsl(...) produces an
    // invalid color that silently falls back to black, which is why this
    // chart was unreadable in dark mode.
    color: 'var(--primary)'
  }
} satisfies ChartConfig;

export function ApplicationTimeline({ period = '30d' }: ApplicationTimelineProps) {
  const { dateRange } = useDashboardDate();
  const [data, setData] = React.useState<TimelineResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    const from = format(dateRange.from, 'yyyy-MM-dd');
    const to = format(dateRange.to, 'yyyy-MM-dd');
    const result = await getTimelineAnalytics({ from, to, interval: 'day' });
    
    if (result?.error) {
      setError(result.message || 'Failed to load data');
      setData(null);
    } else if (result?.data) {
      setData(result.data);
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
    return <TimelineSkeleton />;
  }

  if (error) {
    return (
      <AnalyticsErrorState 
        title="Application Trend" 
        description={error} 
        onRetry={fetchData}
      />
    );
  }

  if (!data) {
    return null;
  }

  const { timeline } = data;
  const hasData = timeline && timeline.length > 0;

  if (!hasData) {
    return (
      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Application Trend</CardTitle>
          </div>
          <CardDescription className="text-xs">Daily applications over time</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="h-12 w-12 rounded-full bg-muted/30 flex items-center justify-center mb-4">
            <TrendingUp className="h-6 w-6 text-muted-foreground/50" />
          </div>
          <h3 className="text-sm font-medium text-foreground">No activity yet</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
            Application data will appear here once candidates start applying.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Format dates for chart
  const chartData = timeline.map(item => ({
    ...item,
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }));

  // Calculate totals
  const totalApplications = timeline.reduce((sum, item) => sum + item.applications, 0);
  const totalHires = timeline.reduce((sum, item) => sum + item.hires, 0);

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Application Trend</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {totalApplications} applications
            </Badge>
            {totalHires > 0 && (
              <Badge variant="outline" className="text-xs text-emerald-500 border-emerald-500/30">
                {totalHires} hires
              </Badge>
            )}
          </div>
        </div>
        <CardDescription className="text-xs">Daily applications over the selected period</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-auto h-[200px] w-full">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="colorApplications" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-applications)" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="var(--color-applications)" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10 }}
              allowDecimals={false}
            />
            <ChartTooltip
              cursor={{ stroke: 'var(--color-applications)', strokeWidth: 1, strokeDasharray: '4 4' }}
              content={<ChartTooltipContent className="w-40" nameKey="applications" />}
            />
            <Area
              type="monotone"
              dataKey="applications"
              stroke="var(--color-applications)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorApplications)"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function TimelineSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-3 w-40" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-[200px] w-full" />
      </CardContent>
    </Card>
  );
}
