'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { IconTrendingUp, IconTrendingDown, IconMinus } from '@tabler/icons-react';

interface CreditAnalyticsData {
  period: {
    type: string;
    startDate: string;
    endDate: string;
    daysInPeriod: number;
  };
  summary: {
    totalConsumption: number;
    totalAdded: number;
    netChange: number;
    transactionCount: number;
    averageDaily: number;
  };
  timeSeriesData: Array<{
    date: string;
    byServiceType: Record<string, { amount: number; count: number }>;
    byTransactionType: Record<string, { amount: number; count: number }>;
    totalAmount: number;
    transactionCount: number;
  }>;
  comparison: any;
  projections: any;
}

interface CreditAnalyticsCardsProps {
  data: CreditAnalyticsData | null;
}

export function CreditAnalyticsCards({ data }: CreditAnalyticsCardsProps) {
  // Handle null/undefined data
  if (!data || !data.summary || !data.period) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Loading...
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">--</div>
              <p className="text-xs text-muted-foreground">
                No data available
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const { summary, period } = data;
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(num);
  };

  const getTrendIcon = (value: number) => {
    if (value > 0) return <IconTrendingUp className="h-4 w-4" />;
    if (value < 0) return <IconTrendingDown className="h-4 w-4" />;
    return <IconMinus className="h-4 w-4" />;
  };

  const getTrendVariant = (value: number): "default" | "secondary" | "destructive" | "outline" => {
    if (value > 0) return "default";
    if (value < 0) return "destructive";
    return "secondary";
  };

  const formatPeriodType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Consumption
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatNumber(summary.totalConsumption)}</div>
          <p className="text-xs text-muted-foreground">
            Credits used in {formatPeriodType(period.type)}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Credits Added
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatNumber(summary.totalAdded)}</div>
          <p className="text-xs text-muted-foreground">
            Total credits added
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Net Change
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold flex items-center gap-2">
            {formatNumber(summary.netChange)}
            <Badge variant={getTrendVariant(summary.netChange)} className="ml-auto">
              {getTrendIcon(summary.netChange)}
              {Math.abs(summary.netChange)}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Overall credit balance change
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Transactions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatNumber(summary.transactionCount)}</div>
          <p className="text-xs text-muted-foreground">
            {formatNumber(summary.averageDaily)} avg daily
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
