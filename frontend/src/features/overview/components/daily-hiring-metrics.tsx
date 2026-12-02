'use client';

import * as React from 'react';
import { Loader2, Activity } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslation } from '@/components/providers/i18n-provider';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { ChartConfig } from '@/components/ui/chart';
import { useDashboardDate } from '../context/dashboard-date-context';
import { getDailyMetrics, type DailyMetrics, type StageAttemptStats } from '@/lib/actions/dashboard';

type StageKey = 'sourcing' | 'screening' | 'assessment' | 'interview' | 'offers' | 'hiring';

const STAGE_TO_RESPONSE_KEY: Record<StageKey, keyof DailyMetrics['stageAttempts']> = {
  sourcing: 'sourcingAttempts',
  screening: 'screeningAttempts',
  assessment: 'assessmentAttempts',
  interview: 'interviewAttempts',
  offers: 'offerAttempts',
  hiring: 'hiringAttempts'
};

// --chart-N/--primary are already full oklch() color values in this theme,
// not bare HSL channels — wrapping them in hsl(...) is an invalid color.
const getChartConfig = (t: any) => ({
  views: {
    label: t('dailyMetrics.title')
  },
  sourcing: {
    label: t('dailyMetrics.sourcing'),
    color: 'var(--chart-1)'
  },
  screening: {
    label: t('dailyMetrics.screening'),
    color: 'var(--chart-2)'
  },
  assessment: {
    label: t('dailyMetrics.assessment'),
    color: 'var(--chart-3)'
  },
  interview: {
    label: t('dailyMetrics.interview'),
    color: 'var(--chart-4)'
  },
  offers: {
    label: t('dailyMetrics.offers'),
    color: 'var(--chart-5)'
  },
  hiring: {
    label: t('dailyMetrics.hiring'),
    color: 'var(--primary)'
  }
} satisfies ChartConfig);

export function DailyHiringMetrics() {
  const { t } = useTranslation();
  const { dateRange } = useDashboardDate();
  const { data: session } = useSession();
  const [stageAttempts, setStageAttempts] = React.useState<DailyMetrics['stageAttempts'] | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [activeChart, setActiveChart] = React.useState<StageKey>('sourcing');

  const chartConfig = React.useMemo(() => getChartConfig(t), [t]);

  // Get current organization ID from session to track organization changes
  const currentOrganizationId = (session?.user as any)?.currentOrganizationId;
  const isSessionReady = session !== undefined;
  const sessionStatus = session ? 'authenticated' : 'unauthenticated';

  React.useEffect(() => {
    // Early return if session is not ready or no organization
    if (!isSessionReady || !currentOrganizationId) {
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const fromDate = format(dateRange.from, 'yyyy-MM-dd');
        const toDate = format(dateRange.to, 'yyyy-MM-dd');

        const result = await getDailyMetrics({
          from: fromDate,
          to: toDate
        });

        if ('error' in result && result.error) {
          setError(`API Error: ${result.message || 'Failed to fetch data'}`);
          setStageAttempts(null);
        } else if ((result as DailyMetrics).stageAttempts) {
          setStageAttempts((result as DailyMetrics).stageAttempts);
          setError(null);
        } else {
          setError(`No data available for the selected date range (${fromDate} to ${toDate}).`);
          setStageAttempts(null);
        }
      } catch (err) {
        setError(`Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
        setStageAttempts(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [dateRange, currentOrganizationId, sessionStatus, isSessionReady]);

  const getStageTotal = (stats?: StageAttemptStats) =>
    (stats?.completed || 0) + (stats?.failed || 0) + (stats?.rescheduled || 0);

  // Totals shown on the stage-selector tabs
  const totals = React.useMemo(() => {
    const zero = { sourcing: 0, screening: 0, assessment: 0, interview: 0, offers: 0, hiring: 0 };
    if (!stageAttempts) return zero;
    return (Object.keys(STAGE_TO_RESPONSE_KEY) as StageKey[]).reduce((acc, key) => {
      acc[key] = getStageTotal(stageAttempts[STAGE_TO_RESPONSE_KEY[key]]);
      return acc;
    }, { ...zero });
  }, [stageAttempts]);

  // Completed/Failed/Rescheduled breakdown for the active stage
  const chartData = React.useMemo(() => {
    if (!stageAttempts) return [];
    const attempts = stageAttempts[STAGE_TO_RESPONSE_KEY[activeChart]] || { completed: 0, failed: 0, rescheduled: 0 };

    return [
      { name: 'Completed', value: attempts.completed || 0, fill: 'hsl(142, 76%, 36%)' }, // Green
      { name: 'Failed', value: attempts.failed || 0, fill: 'hsl(0, 84%, 60%)' },       // Red
      { name: 'Rescheduled', value: attempts.rescheduled || 0, fill: 'hsl(32, 95%, 44%)' } // Orange
    ];
  }, [stageAttempts, activeChart]);

  const hasChartData = React.useMemo(
    () => chartData.some((item) => item.value > 0),
    [chartData]
  );

  const maxChartValue = React.useMemo(
    () => Math.max(...chartData.map((item) => item.value), 0),
    [chartData]
  );

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold">
              {t('dailyMetrics.title')}
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              {t('dailyMetrics.description')
                .replace('{fromDate}', format(dateRange.from, 'MMM dd'))
                .replace('{toDate}', format(dateRange.to, 'MMM dd, yyyy'))}
            </CardDescription>
          </div>
        </div>

        {/* Stage Selector Tabs - Compact */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-4">
          {(Object.keys(STAGE_TO_RESPONSE_KEY) as StageKey[]).map((key) => {
            const chart = key;
            const value = totals[key] || 0;
            const hasData = value > 0;
            const isActive = activeChart === chart;

            return (
              <button
                key={chart}
                type="button"
                aria-pressed={isActive}
                data-active={isActive}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 p-3 text-center transition-all rounded-lg border",
                  isActive
                    ? "bg-primary/10 border-primary/30 shadow-sm"
                    : "bg-muted/30 border-transparent hover:bg-muted/50",
                  (!hasData && !isLoading) && "opacity-60"
                )}
                onClick={() => setActiveChart(chart)}
                disabled={isLoading}
              >
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                  {chartConfig[chart].label}
                </span>
                <span className={cn(
                  "text-xl font-bold leading-none",
                  isActive ? "text-primary" : hasData ? "text-foreground" : "text-muted-foreground"
                )}>
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    value.toLocaleString()
                  )}
                </span>
                {!hasData && !isLoading && (
                  <span className="text-[9px] text-muted-foreground/60">
                    {t('dailyMetrics.noActivity')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </CardHeader>
      <CardContent className="px-2 sm:px-6 pt-0 pb-4 flex-1 min-h-[240px]">
        {!isSessionReady ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-xs text-muted-foreground">{t('dailyMetrics.initializing')}</span>
            </div>
          </div>
        ) : !currentOrganizationId ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-sm text-muted-foreground font-medium mb-1">{t('dailyMetrics.noOrganizationSelected')}</div>
              <div className="text-xs text-muted-foreground">{t('dailyMetrics.selectOrganization')}</div>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-xs text-muted-foreground">{t('dailyMetrics.loadingData')}</span>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-sm text-destructive font-medium mb-1">{t('dailyMetrics.failedToLoadData')}</div>
              <div className="text-xs text-muted-foreground max-w-xs">{error}</div>
            </div>
          </div>
        ) : !hasChartData ? (
          <div className="flex items-center justify-center h-full border rounded-md border-dashed border-muted/50 bg-muted/5">
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <div className="p-3 rounded-full bg-muted/20">
                  <Activity className="h-6 w-6 text-muted-foreground/50" />
                </div>
              </div>
              <div className="text-sm text-muted-foreground font-medium mb-1">{t('dailyMetrics.noDataAvailable')}</div>
              <div className="text-xs text-muted-foreground/60">{t('dailyMetrics.noDataFound')}</div>
            </div>
          </div>
        ) : (
          // Plain CSS bars instead of a recharts BarChart: three values is not
          // worth a charting library, and it sidesteps ResponsiveContainer's
          // sizing quirks inside this card's flex/grid layout.
          <div className="flex h-full flex-col justify-center gap-4 py-4">
            {chartData.map((item) => (
              <div key={item.name} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-foreground">{item.name}</span>
                  <span className="tabular-nums text-muted-foreground">{item.value.toLocaleString()}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${maxChartValue > 0 ? (item.value / maxChartValue) * 100 : 0}%`,
                      backgroundColor: item.fill
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
