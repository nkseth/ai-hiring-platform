'use client';

import React, { useEffect, useState } from 'react';
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription
} from '@/components/ui/card';
import { getDashboardStats, type DashboardStats } from '@/lib/actions/dashboard';
import { useDashboardDate } from '@/features/overview/context/dashboard-date-context';
import { TodoComponent } from '@/features/overview/components/todo-list';
import { EmptyDashboardAnimation } from '@/components/empty-dashboard-animation';
import { ExecutiveSummary } from '@/features/analytics/components/executive-summary';
import { ApplicationTimeline } from '@/features/analytics/components/application-timeline';
import {
    IconTrendingUp,
    IconTrendingDown,
    IconMinus
} from '@tabler/icons-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { differenceInDays, format } from 'date-fns';

interface DashboardStatsContentProps {
    initialStats: DashboardStats | null;
    dictionary: any;
    bar_stats: React.ReactNode;
    sales: React.ReactNode;
}

// Convert the selected date range into the period string the analytics endpoints accept
function getPeriodFromDateRange(from: Date, to: Date) {
    const days = differenceInDays(to, from) + 1;
    if (days <= 7) return '7d';
    if (days <= 14) return '14d';
    if (days <= 30) return '30d';
    if (days <= 60) return '60d';
    return '90d';
}

// Ties each section to its heading via aria-labelledby so screen-reader users
// can jump between sections (e.g. VoiceOver/NVDA "navigate by landmark").
function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    return (
        <section aria-labelledby={id} className='space-y-3'>
            <h3 id={id} className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>{title}</h3>
            {children}
        </section>
    );
}

interface StatTileProps {
    label: string;
    value: number;
    trend?: 'up' | 'down' | 'neutral';
    percentageChange?: number;
    loading: boolean;
    emphasize?: boolean;
}

// Compact KPI tile shared by the top stats strip — denser than a full Card
// (smaller padding/heading) so more numbers fit above the fold.
function StatTile({ label, value, trend, percentageChange, loading, emphasize }: StatTileProps) {
    const getTrendIcon = (t: 'up' | 'down' | 'neutral') => {
        switch (t) {
            case 'up':
                return <IconTrendingUp className='h-3.5 w-3.5' />;
            case 'down':
                return <IconTrendingDown className='h-3.5 w-3.5' />;
            default:
                return <IconMinus className='h-3.5 w-3.5' />;
        }
    };

    const getTrendColor = (t: 'up' | 'down' | 'neutral') => {
        switch (t) {
            case 'up':
                return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
            case 'down':
                return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
            default:
                return 'text-muted-foreground bg-muted border-muted-foreground/20';
        }
    };

    return (
        <Card className={cn('relative overflow-hidden transition-all hover:shadow-md py-3', loading && 'opacity-50')}>
            <CardHeader className='px-4 gap-1'>
                <CardDescription className='text-xs'>{label}</CardDescription>
                <div className='flex items-baseline justify-between gap-2'>
                    <CardTitle className={cn('font-bold tabular-nums', emphasize ? 'text-3xl' : 'text-2xl')}>
                        {value.toLocaleString()}
                    </CardTitle>
                    {trend && (
                        <Badge variant='outline' className={cn('gap-1 text-xs shrink-0', getTrendColor(trend))}>
                            {getTrendIcon(trend)}
                            {Math.abs(percentageChange ?? 0)}%
                        </Badge>
                    )}
                </div>
            </CardHeader>
        </Card>
    );
}

export function DashboardStatsContent({
    initialStats,
    dictionary,
    bar_stats,
    sales
}: DashboardStatsContentProps) {
    const { dateRange } = useDashboardDate();
    const [stats, setStats] = useState<DashboardStats | null>(initialStats);
    const [loading, setLoading] = useState(false);

    const period = getPeriodFromDateRange(dateRange.from, dateRange.to);

    const fetchStats = async () => {
        setLoading(true);
        try {
            const result = await getDashboardStats({
                from: format(dateRange.from, 'yyyy-MM-dd'),
                to: format(dateRange.to, 'yyyy-MM-dd')
            });

            if (!result || 'error' in result) {
                // silently ignore
            } else {
                setStats(result as DashboardStats);
            }
        } catch {
            // silently ignore
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dateRange]);

    const isAllDataZero =
        stats &&
        stats.totalJobsPosted.current === 0 &&
        stats.newCandidates.current === 0 &&
        stats.activeJobs.current === 0 &&
        stats.jobCandidateRatio.current === 0;

    return (
        <div className='space-y-6'>
            {/* KPI Strip: the numbers a recruiter checks first, at a glance */}
            <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
                <StatTile
                    label={dictionary.dashboard.activeJobs}
                    value={stats?.activeJobs.current ?? 0}
                    trend={stats?.activeJobs.trend}
                    percentageChange={stats?.activeJobs.percentageChange}
                    loading={loading}
                    emphasize
                />
                <StatTile
                    label={dictionary.dashboard.newCandidates}
                    value={stats?.newCandidates.current ?? 0}
                    trend={stats?.newCandidates.trend}
                    percentageChange={stats?.newCandidates.percentageChange}
                    loading={loading}
                    emphasize
                />
                <StatTile
                    label={dictionary.dashboard.totalJobsPosted}
                    value={stats?.totalJobsPosted.current ?? 0}
                    trend={stats?.totalJobsPosted.trend}
                    percentageChange={stats?.totalJobsPosted.percentageChange}
                    loading={loading}
                />
                <StatTile
                    label={dictionary.dashboard.jobCandidateRatio}
                    value={stats?.jobCandidateRatio.current ?? 0}
                    trend={stats?.jobCandidateRatio.trend}
                    percentageChange={stats?.jobCandidateRatio.percentageChange}
                    loading={loading}
                />
            </div>

            {/* Main analysis (left, wide) + supporting panels (right, dense sidebar) */}
            <div className='grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start'>
                <div className='space-y-6 xl:col-span-8'>
                    <Section id='pipeline-activity-heading' title='Stage Activity'>
                        {isAllDataZero ? <EmptyDashboardAnimation /> : bar_stats}
                    </Section>

                    <Section id='hiring-trend-heading' title='Hiring Trend'>
                        <ApplicationTimeline period={period} />
                    </Section>
                </div>

                <div className='space-y-6 xl:col-span-4 xl:sticky xl:top-6'>
                    <Section id='executive-summary-heading' title='Executive Summary'>
                        <ExecutiveSummary period={period} />
                    </Section>

                    <Section id='recent-activity-heading' title='Recent Activity'>
                        {sales}
                    </Section>

                    <Section id='todo-heading' title='My Tasks'>
                        <TodoComponent className='max-h-[420px]' />
                    </Section>
                </div>
            </div>
        </div>
    );
}
