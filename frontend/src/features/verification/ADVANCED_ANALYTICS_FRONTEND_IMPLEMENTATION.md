# Advanced Analytics Dashboard - Frontend Implementation Guide

## Overview

This document provides implementation guidance for building the Advanced Analytics Dashboard using **shadcn/ui** components and **Recharts** for data visualization. The dashboard consumes the Advanced Analytics API endpoints.

## Tech Stack

- **React** (with TypeScript)
- **shadcn/ui** - UI component library
- **Recharts** - Charting library
- **TanStack Query** (React Query) - Data fetching & caching
- **date-fns** - Date manipulation
- **Tailwind CSS** - Styling

---

## API Integration

### Base Configuration

```typescript
// lib/api/analytics.ts
import { useQuery } from '@tanstack/react-query';

const API_BASE = '/api/analytics/advanced';

// Types
export type Period = '7d' | '14d' | '30d' | '60d' | '90d' | '6m' | '1y' | 'ytd' | 'all' | 'custom';
export type Interval = 'day' | 'week' | 'month' | 'auto';
export type Trend = 'up' | 'down' | 'neutral';

export interface TimeQueryParams {
  period?: Period;
  from?: string;
  to?: string;
  jobId?: number;
}

export interface MetricWithChange {
  current: number;
  previous: number;
  change: number;
  trend: Trend;
}

// Generic fetch function
async function fetchAnalytics<T>(endpoint: string, params: TimeQueryParams = {}): Promise<T> {
  const searchParams = new URLSearchParams();
  if (params.period) searchParams.set('period', params.period);
  if (params.from) searchParams.set('from', params.from);
  if (params.to) searchParams.set('to', params.to);
  if (params.jobId) searchParams.set('jobId', params.jobId.toString());

  const response = await fetch(`${API_BASE}${endpoint}?${searchParams}`, {
    headers: {
      'Authorization': `Bearer ${getAccessToken()}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch analytics');
  }

  const data = await response.json();
  return data.data;
}

// React Query Hooks
export function useFunnelAnalytics(params: TimeQueryParams = {}) {
  return useQuery({
    queryKey: ['analytics', 'funnel', params],
    queryFn: () => fetchAnalytics<FunnelResponse>('/funnel', params),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useTimeToHireAnalytics(params: TimeQueryParams = {}) {
  return useQuery({
    queryKey: ['analytics', 'time-to-hire', params],
    queryFn: () => fetchAnalytics<TimeToHireResponse>('/time-to-hire', params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useExecutiveSummary(params: TimeQueryParams = {}) {
  return useQuery({
    queryKey: ['analytics', 'executive-summary', params],
    queryFn: () => fetchAnalytics<ExecutiveSummaryResponse>('/executive-summary', params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useTimelineAnalytics(params: TimeQueryParams & { interval?: Interval } = {}) {
  return useQuery({
    queryKey: ['analytics', 'timeline', params],
    queryFn: () => fetchAnalytics<TimelineResponse>('/timeline', params),
    staleTime: 5 * 60 * 1000,
  });
}

// Add similar hooks for other endpoints...
```

---

## Component Structure

```
components/
├── analytics/
│   ├── AnalyticsDashboard.tsx        # Main dashboard layout
│   ├── PeriodSelector.tsx            # Time period dropdown
│   ├── MetricCard.tsx                # KPI card with trend
│   ├── FunnelChart.tsx               # Recruitment funnel
│   ├── TimeToHireChart.tsx           # Time-to-hire visualization
│   ├── TimelineChart.tsx             # Hiring trends over time
│   ├── StageDistributionChart.tsx    # Stage pie/donut chart
│   ├── QualityDistributionChart.tsx  # Score distribution
│   ├── InterviewsChart.tsx           # Interview analytics
│   ├── OffersChart.tsx               # Offer analytics
│   ├── AssessmentsChart.tsx          # Assessment performance
│   ├── AIPerformanceChart.tsx        # AI health metrics
│   ├── JobPerformanceTable.tsx       # Top jobs table
│   ├── RecommendationsCard.tsx       # AI recommendations
│   └── ComparisonView.tsx            # Period comparison
```

---

## Core Components

### 1. Period Selector

```tsx
// components/analytics/PeriodSelector.tsx
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface PeriodSelectorProps {
  value: string;
  onChange: (period: string, from?: string, to?: string) => void;
}

const PERIOD_OPTIONS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '14d', label: 'Last 14 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '60d', label: 'Last 60 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '6m', label: 'Last 6 months' },
  { value: '1y', label: 'Last year' },
  { value: 'ytd', label: 'Year to date' },
  { value: 'custom', label: 'Custom range' },
];

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date }>({});
  const [showCustom, setShowCustom] = useState(value === 'custom');

  const handlePeriodChange = (newValue: string) => {
    if (newValue === 'custom') {
      setShowCustom(true);
    } else {
      setShowCustom(false);
      onChange(newValue);
    }
  };

  const handleCustomApply = () => {
    if (dateRange.from && dateRange.to) {
      onChange(
        'custom',
        format(dateRange.from, 'yyyy-MM-dd'),
        format(dateRange.to, 'yyyy-MM-dd')
      );
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Select value={value} onValueChange={handlePeriodChange}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Select period" />
        </SelectTrigger>
        <SelectContent>
          {PERIOD_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {showCustom && (
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-[240px] justify-start text-left font-normal",
                  !dateRange.from && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange.from ? (
                  dateRange.to ? (
                    <>
                      {format(dateRange.from, "LLL dd, y")} -{" "}
                      {format(dateRange.to, "LLL dd, y")}
                    </>
                  ) : (
                    format(dateRange.from, "LLL dd, y")
                  )
                ) : (
                  <span>Pick a date range</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={dateRange.from}
                selected={{ from: dateRange.from, to: dateRange.to }}
                onSelect={(range) => setDateRange({ from: range?.from, to: range?.to })}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
          <Button onClick={handleCustomApply} disabled={!dateRange.from || !dateRange.to}>
            Apply
          </Button>
        </div>
      )}
    </div>
  );
}
```

---

### 2. Metric Card (KPI Cards)

```tsx
// components/analytics/MetricCard.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpIcon, ArrowDownIcon, MinusIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  trend?: 'up' | 'down' | 'neutral';
  suffix?: string;
  description?: string;
  icon?: React.ReactNode;
  loading?: boolean;
  invertTrend?: boolean; // For metrics where down is good (e.g., time-to-hire)
}

export function MetricCard({
  title,
  value,
  change,
  trend,
  suffix = '',
  description,
  icon,
  loading = false,
  invertTrend = false,
}: MetricCardProps) {
  const getTrendColor = () => {
    if (!trend || trend === 'neutral') return 'text-muted-foreground';
    const isPositive = invertTrend ? trend === 'down' : trend === 'up';
    return isPositive ? 'text-green-600' : 'text-red-600';
  };

  const TrendIcon = trend === 'up' ? ArrowUpIcon : trend === 'down' ? ArrowDownIcon : MinusIcon;

  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          {icon}
        </CardHeader>
        <CardContent>
          <div className="h-8 w-24 bg-muted animate-pulse rounded" />
          <div className="h-4 w-32 bg-muted animate-pulse rounded mt-2" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">
          {value}{suffix}
        </div>
        {(change !== undefined || description) && (
          <div className="flex items-center gap-1 mt-1">
            {change !== undefined && (
              <div className={cn("flex items-center text-xs", getTrendColor())}>
                <TrendIcon className="h-3 w-3 mr-1" />
                {Math.abs(change)}%
              </div>
            )}
            {description && (
              <p className="text-xs text-muted-foreground">{description}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

---

### 3. Recruitment Funnel Chart

```tsx
// components/analytics/FunnelChart.tsx
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  FunnelChart as RechartsFunnel,
  Funnel,
  LabelList
} from 'recharts';
import { useFunnelAnalytics } from "@/lib/api/analytics";

interface FunnelChartProps {
  period: string;
  from?: string;
  to?: string;
  jobId?: number;
}

const STAGE_COLORS = {
  SOURCING: '#3b82f6',    // blue
  SCREENING: '#8b5cf6',   // purple
  ASSESSMENT: '#f59e0b',  // amber
  INTERVIEW: '#10b981',   // emerald
  OFFER: '#06b6d4',       // cyan
  HIRING: '#22c55e',      // green
  REJECTED: '#ef4444',    // red
};

export function FunnelChart({ period, from, to, jobId }: FunnelChartProps) {
  const { data, isLoading, error } = useFunnelAnalytics({ period, from, to, jobId });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recruitment Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recruitment Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] flex items-center justify-center text-muted-foreground">
            Failed to load funnel data
          </div>
        </CardContent>
      </Card>
    );
  }

  // Filter out REJECTED for funnel view
  const funnelData = data.funnel
    .filter(stage => stage.stageKey !== 'REJECTED')
    .map(stage => ({
      name: stage.stage,
      value: stage.count,
      fill: STAGE_COLORS[stage.stageKey as keyof typeof STAGE_COLORS],
      conversionRate: stage.conversionRate,
    }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recruitment Funnel</CardTitle>
        <CardDescription>
          {data.totalCandidates} total candidates • {data.totalChange > 0 ? '+' : ''}{data.totalChange}% vs previous period
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={funnelData} 
              layout="vertical"
              margin={{ top: 20, right: 30, left: 100, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={90} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-background border rounded-lg shadow-lg p-3">
                        <p className="font-medium">{data.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Count: <span className="font-medium text-foreground">{data.value}</span>
                        </p>
                        {data.conversionRate > 0 && (
                          <p className="text-sm text-muted-foreground">
                            Conversion: <span className="font-medium text-foreground">{data.conversionRate}%</span>
                          </p>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {funnelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Drop-off Analysis */}
        {data.dropOffAnalysis.length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="text-sm font-medium mb-2">Drop-off Analysis</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {data.dropOffAnalysis.slice(0, 4).map((dropOff, index) => (
                <div key={index} className="p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground">
                    {dropOff.from} → {dropOff.to}
                  </p>
                  <p className="text-lg font-semibold text-red-600">
                    -{dropOff.dropOffRate}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

---

### 4. Timeline/Trends Chart

```tsx
// components/analytics/TimelineChart.tsx
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Area,
  AreaChart,
} from 'recharts';
import { useState } from "react";
import { useTimelineAnalytics } from "@/lib/api/analytics";

interface TimelineChartProps {
  period: string;
  from?: string;
  to?: string;
}

export function TimelineChart({ period, from, to }: TimelineChartProps) {
  const [interval, setInterval] = useState<'day' | 'week' | 'month' | 'auto'>('auto');
  const { data, isLoading, error } = useTimelineAnalytics({ period, from, to, interval });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Hiring Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[350px] flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Hiring Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[350px] flex items-center justify-center text-muted-foreground">
            Failed to load timeline data
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Hiring Trends</CardTitle>
          <CardDescription>
            {data.summary.totalApplications} applications • {data.summary.totalHires} hires • {data.summary.overallConversionRate}% conversion
          </CardDescription>
        </div>
        <Select value={interval} onValueChange={(v) => setInterval(v as typeof interval)}>
          <SelectTrigger className="w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Auto</SelectItem>
            <SelectItem value="day">Daily</SelectItem>
            <SelectItem value="week">Weekly</SelectItem>
            <SelectItem value="month">Monthly</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <div className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.timeline} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorApplications" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorHires" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis 
                dataKey="date" 
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                }}
              />
              <YAxis />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border rounded-lg shadow-lg p-3">
                        <p className="font-medium mb-2">
                          {new Date(label).toLocaleDateString('en-US', { 
                            month: 'long', 
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </p>
                        {payload.map((entry, index) => (
                          <p key={index} className="text-sm" style={{ color: entry.color }}>
                            {entry.name}: <span className="font-medium">{entry.value}</span>
                          </p>
                        ))}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="applications"
                name="Applications"
                stroke="#3b82f6"
                fillOpacity={1}
                fill="url(#colorApplications)"
              />
              <Area
                type="monotone"
                dataKey="hires"
                name="Hires"
                stroke="#22c55e"
                fillOpacity={1}
                fill="url(#colorHires)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
```

---

### 5. Time-to-Hire Distribution Chart

```tsx
// components/analytics/TimeToHireChart.tsx
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useTimeToHireAnalytics } from "@/lib/api/analytics";

interface TimeToHireChartProps {
  period: string;
  from?: string;
  to?: string;
  jobId?: number;
}

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#f97316', '#ef4444'];

export function TimeToHireChart({ period, from, to, jobId }: TimeToHireChartProps) {
  const { data, isLoading, error } = useTimeToHireAnalytics({ period, from, to, jobId });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Time to Hire</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Time to Hire</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            Failed to load data
          </div>
        </CardContent>
      </Card>
    );
  }

  const distributionData = Object.entries(data.distribution).map(([name, value]) => ({
    name,
    value,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Time to Hire</CardTitle>
        <CardDescription>
          Average: {data.averageTimeToHire.current} days • Median: {data.medianTimeToHire} days
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Distribution Chart */}
          <div>
            <h4 className="text-sm font-medium mb-3">Distribution</h4>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* By Category */}
          <div>
            <h4 className="text-sm font-medium mb-3">By Job Category</h4>
            <div className="space-y-2">
              {data.timeByCategory.slice(0, 5).map((category, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                  <span className="text-sm">{category.category}</span>
                  <div className="text-right">
                    <span className="font-medium">{category.avgDays} days</span>
                    <span className="text-xs text-muted-foreground ml-2">
                      ({category.hireCount} hires)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
```

---

### 6. Interview Analytics Chart

```tsx
// components/analytics/InterviewsChart.tsx
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from 'recharts';
import { useInterviewAnalytics } from "@/lib/api/analytics";

interface InterviewsChartProps {
  period: string;
  from?: string;
  to?: string;
  jobId?: number;
}

const STATUS_COLORS = {
  COMPLETED: '#22c55e',
  SCHEDULED: '#3b82f6',
  CANCELLED: '#6b7280',
  NO_SHOW: '#ef4444',
  RESCHEDULED: '#f59e0b',
};

const TYPE_COLORS = {
  ONLINE: '#3b82f6',
  PHONE: '#8b5cf6',
  IN_PERSON: '#10b981',
};

export function InterviewsChart({ period, from, to, jobId }: InterviewsChartProps) {
  const { data, isLoading, error } = useInterviewAnalytics({ period, from, to, jobId });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Interview Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Interview Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            Failed to load data
          </div>
        </CardContent>
      </Card>
    );
  }

  const statusData = Object.entries(data.statusBreakdown)
    .filter(([_, value]) => value > 0)
    .map(([name, value]) => ({
      name: name.replace('_', ' '),
      value,
      fill: STATUS_COLORS[name as keyof typeof STATUS_COLORS],
    }));

  const typeData = Object.entries(data.typeBreakdown)
    .filter(([_, value]) => value > 0)
    .map(([name, value]) => ({
      name: name.replace('_', ' '),
      value,
      fill: TYPE_COLORS[name as keyof typeof TYPE_COLORS],
    }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Interview Analytics</CardTitle>
        <CardDescription>
          {data.totalInterviews.current} interviews • {data.completionRate}% completion rate
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Key Metrics */}
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Completion Rate</span>
                <span className="font-medium">{data.completionRate}%</span>
              </div>
              <Progress value={data.completionRate} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-red-600">No-Show Rate</span>
                <span className="font-medium text-red-600">{data.noShowRate}%</span>
              </div>
              <Progress value={data.noShowRate} className="h-2 bg-red-100" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-amber-600">Reschedule Rate</span>
                <span className="font-medium text-amber-600">{data.rescheduleRate}%</span>
              </div>
              <Progress value={data.rescheduleRate} className="h-2 bg-amber-100" />
            </div>
            <div className="pt-2">
              <p className="text-sm text-muted-foreground">Average Duration</p>
              <p className="text-2xl font-bold">{data.avgDuration} min</p>
            </div>
          </div>

          {/* Status Pie Chart */}
          <div>
            <h4 className="text-sm font-medium mb-2 text-center">By Status</h4>
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Type Pie Chart */}
          <div>
            <h4 className="text-sm font-medium mb-2 text-center">By Type</h4>
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={typeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {typeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
```

---

### 7. Executive Summary with Recommendations

```tsx
// components/analytics/ExecutiveSummary.tsx
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  Users, 
  Clock, 
  Briefcase, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle2,
  Lightbulb
} from "lucide-react";
import { MetricCard } from "./MetricCard";
import { useExecutiveSummary } from "@/lib/api/analytics";

interface ExecutiveSummaryProps {
  period: string;
  from?: string;
  to?: string;
}

export function ExecutiveSummary({ period, from, to }: ExecutiveSummaryProps) {
  const { data, isLoading, error } = useExecutiveSummary({ period, from, to });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-20 bg-muted animate-pulse rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>Failed to load executive summary</AlertDescription>
      </Alert>
    );
  }

  const { keyMetrics, topIssues, recommendations } = data;

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Candidates"
          value={keyMetrics.totalCandidates.value}
          change={keyMetrics.totalCandidates.change}
          trend={keyMetrics.totalCandidates.trend}
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description="vs previous period"
        />
        <MetricCard
          title="Total Hires"
          value={keyMetrics.totalHires.current}
          change={keyMetrics.totalHires.change}
          trend={keyMetrics.totalHires.change > 0 ? 'up' : keyMetrics.totalHires.change < 0 ? 'down' : 'neutral'}
          icon={<CheckCircle2 className="h-4 w-4 text-muted-foreground" />}
          description="vs previous period"
        />
        <MetricCard
          title="Avg. Time to Hire"
          value={keyMetrics.avgTimeToHire.current}
          suffix=" days"
          change={keyMetrics.avgTimeToHire.change}
          trend={keyMetrics.avgTimeToHire.trend}
          icon={<Clock className="h-4 w-4 text-muted-foreground" />}
          invertTrend={true}
          description="vs previous period"
        />
        <MetricCard
          title="Offer Acceptance"
          value={keyMetrics.offerAcceptanceRate}
          suffix="%"
          icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />}
          description="acceptance rate"
        />
      </div>

      {/* Issues and Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Issues */}
        {topIssues.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Attention Required
              </CardTitle>
              <CardDescription>Key issues identified in this period</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {topIssues.map((issue, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <Badge variant="destructive" className="mt-0.5">!</Badge>
                    <span className="text-sm">{issue}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-amber-500" />
                Recommendations
              </CardTitle>
              <CardDescription>AI-powered suggestions to improve hiring</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recommendations.map((rec, index) => (
                  <div key={index} className="p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline">{rec.area}</Badge>
                    </div>
                    <p className="text-sm font-medium text-red-600 mb-1">{rec.issue}</p>
                    <p className="text-sm text-muted-foreground">{rec.suggestion}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
```

---

### 8. Main Dashboard Layout

```tsx
// components/analytics/AnalyticsDashboard.tsx
"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PeriodSelector } from "./PeriodSelector";
import { ExecutiveSummary } from "./ExecutiveSummary";
import { FunnelChart } from "./FunnelChart";
import { TimelineChart } from "./TimelineChart";
import { TimeToHireChart } from "./TimeToHireChart";
import { InterviewsChart } from "./InterviewsChart";
import { OffersChart } from "./OffersChart";
import { AssessmentsChart } from "./AssessmentsChart";
import { CandidateQualityChart } from "./CandidateQualityChart";
import { AIPerformanceChart } from "./AIPerformanceChart";
import { JobPerformanceTable } from "./JobPerformanceTable";

export function AnalyticsDashboard() {
  const [period, setPeriod] = useState('30d');
  const [dateRange, setDateRange] = useState<{ from?: string; to?: string }>({});

  const handlePeriodChange = (newPeriod: string, from?: string, to?: string) => {
    setPeriod(newPeriod);
    setDateRange({ from, to });
  };

  const queryParams = {
    period,
    from: dateRange.from,
    to: dateRange.to,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Comprehensive hiring metrics and insights
          </p>
        </div>
        <PeriodSelector value={period} onChange={handlePeriodChange} />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5 lg:w-[600px]">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="funnel">Funnel</TabsTrigger>
          <TabsTrigger value="hiring">Hiring</TabsTrigger>
          <TabsTrigger value="quality">Quality</TabsTrigger>
          <TabsTrigger value="operations">Operations</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <ExecutiveSummary {...queryParams} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <FunnelChart {...queryParams} />
            <TimelineChart {...queryParams} />
          </div>
        </TabsContent>

        {/* Funnel Tab */}
        <TabsContent value="funnel" className="space-y-6">
          <FunnelChart {...queryParams} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TimeToHireChart {...queryParams} />
            <StageDistributionChart {...queryParams} />
          </div>
        </TabsContent>

        {/* Hiring Tab */}
        <TabsContent value="hiring" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InterviewsChart {...queryParams} />
            <OffersChart {...queryParams} />
          </div>
          <TimelineChart {...queryParams} />
        </TabsContent>

        {/* Quality Tab */}
        <TabsContent value="quality" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CandidateQualityChart {...queryParams} />
            <AssessmentsChart {...queryParams} />
          </div>
        </TabsContent>

        {/* Operations Tab */}
        <TabsContent value="operations" className="space-y-6">
          <AIPerformanceChart {...queryParams} />
          <JobPerformanceTable {...queryParams} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

---

## Type Definitions

```typescript
// types/analytics.ts

export interface FunnelStage {
  stage: string;
  stageKey: string;
  count: number;
  previousCount: number;
  change: number;
  trend: 'up' | 'down' | 'neutral';
  percentage: number;
  conversionRate: number;
}

export interface DropOffAnalysis {
  from: string;
  to: string;
  dropOffCount: number;
  dropOffRate: number;
}

export interface FunnelResponse {
  funnel: FunnelStage[];
  totalCandidates: number;
  previousTotalCandidates: number;
  totalChange: number;
  dropOffAnalysis: DropOffAnalysis[];
  period: string;
}

export interface TimeToHireResponse {
  averageTimeToHire: {
    current: number;
    previous: number;
    change: number;
    trend: 'up' | 'down' | 'neutral';
    unit: string;
  };
  medianTimeToHire: number;
  totalHires: {
    current: number;
    previous: number;
    change: number;
  };
  timeByCategory: Array<{
    category: string;
    avgDays: number;
    medianDays: number;
    hireCount: number;
  }>;
  distribution: Record<string, number>;
  period: string;
}

export interface TimelineDataPoint {
  date: string;
  applications: number;
  hires: number;
  rejections: number;
  conversionRate: number;
}

export interface TimelineResponse {
  timeline: TimelineDataPoint[];
  interval: string;
  summary: {
    totalApplications: number;
    totalHires: number;
    totalRejections: number;
    overallConversionRate: number;
  };
  period: string;
}

export interface Recommendation {
  area: string;
  issue: string;
  suggestion: string;
}

export interface ExecutiveSummaryResponse {
  period: string;
  periodDays: number;
  keyMetrics: {
    totalCandidates: {
      value: number;
      change: number;
      trend: 'up' | 'down' | 'neutral';
    };
    totalHires: {
      current: number;
      previous: number;
      change: number;
    };
    avgTimeToHire: {
      current: number;
      previous: number;
      change: number;
      trend: 'up' | 'down' | 'neutral';
      unit: string;
    };
    activeJobs: number;
    interviewCompletionRate: number;
    offerAcceptanceRate: number;
  };
  funnelSummary: FunnelStage[];
  topIssues: string[];
  recommendations: Recommendation[];
}

// Add more types as needed...
```

---

## Required shadcn/ui Components

Install these components:

```bash
npx shadcn-ui@latest add card
npx shadcn-ui@latest add select
npx shadcn-ui@latest add button
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add alert
npx shadcn-ui@latest add progress
npx shadcn-ui@latest add calendar
npx shadcn-ui@latest add popover
npx shadcn-ui@latest add table
npx shadcn-ui@latest add skeleton
```

## Required Dependencies

```bash
npm install recharts @tanstack/react-query date-fns lucide-react
```

---

## Usage Example

```tsx
// app/dashboard/analytics/page.tsx
import { AnalyticsDashboard } from "@/components/analytics/AnalyticsDashboard";

export default function AnalyticsPage() {
  return (
    <div className="container mx-auto py-6">
      <AnalyticsDashboard />
    </div>
  );
}
```

---

## Color Scheme Reference

| Purpose | Color | Tailwind Class |
|---------|-------|----------------|
| Primary/Applications | Blue | `#3b82f6` / `blue-500` |
| Success/Hires | Green | `#22c55e` / `green-500` |
| Warning/Pending | Amber | `#f59e0b` / `amber-500` |
| Error/Rejected | Red | `#ef4444` / `red-500` |
| Secondary | Purple | `#8b5cf6` / `violet-500` |
| Neutral | Gray | `#6b7280` / `gray-500` |

---

## Best Practices

1. **Data Fetching**: Use React Query for caching and automatic refetching
2. **Loading States**: Always show skeleton loaders while fetching
3. **Error Handling**: Display user-friendly error messages with retry options
4. **Responsive Design**: Use grid layouts that adapt to screen sizes
5. **Accessibility**: Include proper ARIA labels and keyboard navigation
6. **Performance**: Lazy load chart components to reduce initial bundle size
