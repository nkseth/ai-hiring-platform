'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Target, Users, Star, TrendingUp } from 'lucide-react';
import { getCandidateQualityAnalytics } from '@/lib/actions/analytics';
import { cn } from '@/lib/utils';
import { AnalyticsErrorState } from './analytics-error-state';

interface CandidateQualityData {
  totalCandidates: number;
  averageJobFitScore: number;
  scoreDistribution: Record<string, number>;
  riskDistribution: Record<string, number>;
  experienceDistribution: Record<string, number>;
  qualityIndicators: Record<string, number>;
  period: string;
}

interface CandidateQualityProps {
  period?: string;
}

export function CandidateQuality({ period = '30d' }: CandidateQualityProps) {
  const [data, setData] = React.useState<CandidateQualityData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    const result = await getCandidateQualityAnalytics({ period: period as any });
    
    if (result?.error) {
      setError(result.message || 'Failed to load data');
      setData(null);
    } else if (result?.data) {
      setData(result.data as unknown as CandidateQualityData);
      setError(null);
    } else {
      setError('No data received');
      setData(null);
    }
    setLoading(false);
  }, [period]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return <QualitySkeleton />;
  }

  if (error) {
    return (
      <AnalyticsErrorState 
        title="Candidate Quality" 
        description={error} 
        onRetry={fetchData}
      />
    );
  }

  if (!data) {
    return null;
  }

  const { totalCandidates, averageJobFitScore } = data;
  const hasData = totalCandidates > 0;

  if (!hasData) {
    return (
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Candidate Quality</CardTitle>
          </div>
          <CardDescription className="text-xs">AI-powered candidate scoring</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">No candidate quality data available</p>
        </CardContent>
      </Card>
    );
  }

  // Determine score quality
  const getScoreColor = (score: number) => {
    if (score >= 80) return { text: 'text-emerald-500', bg: 'bg-emerald-500', bgLight: 'bg-emerald-500/10', label: 'Excellent' };
    if (score >= 60) return { text: 'text-blue-500', bg: 'bg-blue-500', bgLight: 'bg-blue-500/10', label: 'Good' };
    if (score >= 40) return { text: 'text-amber-500', bg: 'bg-amber-500', bgLight: 'bg-amber-500/10', label: 'Average' };
    return { text: 'text-rose-500', bg: 'bg-rose-500', bgLight: 'bg-rose-500/10', label: 'Needs Improvement' };
  };

  const scoreInfo = getScoreColor(averageJobFitScore);

  return (
    <Card className="border-border/50 h-full">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Candidate Quality</CardTitle>
          </div>
          <Badge variant="secondary" className="text-xs font-normal">
            {totalCandidates} evaluated
          </Badge>
        </div>
        <CardDescription className="text-xs">AI-powered candidate scoring</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          {/* Main Score Circle or Box */}
          <div className={cn("flex-1 p-4 rounded-lg border transition-all flex flex-col items-center justify-center gap-1", scoreInfo.bgLight, `border-${scoreInfo.text.split('-')[1]}-500/20`)}>
            <div className="flex items-baseline gap-1">
              <span className={cn("text-3xl font-bold tracking-tight", scoreInfo.text)}>{averageJobFitScore}</span>
              <span className="text-sm text-muted-foreground">/100</span>
            </div>
            <Badge variant="outline" className={cn("text-[10px] px-2 py-0 h-5", scoreInfo.text, `border-current/30`)}>
              {scoreInfo.label}
            </Badge>
          </div>
          
          {/* Stats */}
          <div className="flex-1 space-y-3">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Avg Fit Score</span>
                <span className="font-medium">{averageJobFitScore}%</span>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div 
                  className={cn("h-full rounded-full transition-all duration-1000 ease-out", scoreInfo.bg)} 
                  style={{ width: `${averageJobFitScore}%` }} 
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded-md bg-muted/30 border border-border/50 text-center">
                <p className="text-lg font-bold">{totalCandidates}</p>
                <p className="text-[10px] text-muted-foreground">Candidates</p>
              </div>
              <div className="p-2 rounded-md bg-muted/30 border border-border/50 text-center">
                <p className="text-lg font-bold">{averageJobFitScore}%</p>
                <p className="text-[10px] text-muted-foreground">Avg Score</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function QualitySkeleton() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-3 w-40" />
      </CardHeader>
      <CardContent className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-4 w-full" />
        <div className="grid grid-cols-2 gap-3">
          {[...Array(2)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
