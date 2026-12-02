// Analytics Types

export type Period = '7d' | '14d' | '30d' | '60d' | '90d' | '6m' | '1y' | 'ytd' | 'all' | 'custom';
export type Interval = 'day' | 'week' | 'month' | 'auto';
export type Trend = 'up' | 'down' | 'neutral';

export interface TimeQueryParams {
  period?: Period;
  from?: string;
  to?: string;
  jobId?: number;
  interval?: Interval;
}

export interface MetricWithChange {
  current: number;
  previous: number;
  change: number;
  trend: Trend;
}

// Funnel Types
export interface FunnelStage {
  stage: string;
  stageKey: string;
  count: number;
  previousCount: number;
  change: number;
  trend: Trend;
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

// Time to Hire Types
export interface TimeToHireResponse {
  averageTimeToHire: {
    current: number;
    previous: number;
    change: number;
    trend: Trend;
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

// Timeline Types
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

// Interview Types
export interface InterviewResponse {
  totalInterviews: {
    current: number;
    previous: number;
    change: number;
  };
  completionRate: number;
  noShowRate: number;
  rescheduleRate: number;
  avgDuration: number;
  statusBreakdown: {
    COMPLETED: number;
    SCHEDULED: number;
    CANCELLED: number;
    NO_SHOW: number;
    RESCHEDULED: number;
  };
  typeBreakdown: {
    ONLINE: number;
    PHONE: number;
    IN_PERSON: number;
  };
  period: string;
}

// Assessment Types
export interface AssessmentResponse {
  totalAttempts: number;
  completedAttempts: number;
  completionRate: number;
  passRate: number;
  averageScore: number;
  scoreDistribution: Record<string, number>;
  avgTimeMinutes: number;
  byAssessment: Array<{
    id: number;
    name: string;
    attempts: number;
    avgScore: number;
    passRate: number;
  }>;
  period: string;
}

// Candidate Quality Types
export interface CandidateQualityResponse {
  overallQuality: {
    current: number;
    previous: number;
    change: number;
    trend: Trend;
  };
  qualityDistribution: {
    highQuality: number;
    mediumQuality: number;
    lowQuality: number;
  };
  topSources: Array<{
    source: string;
    count: number;
    avgQuality: number;
    conversionRate: number;
  }>;
  qualityByStage: Array<{
    stage: string;
    avgScore: number;
    candidateCount: number;
  }>;
  period: string;
}

// AI Performance Types
export interface AIPerformanceResponse {
  screeningAccuracy: number;
  avgProcessingTime: number;
  recommendationAccuracy: number;
  totalProcessed: number;
  healthStatus: 'healthy' | 'warning' | 'critical';
  metrics: {
    falsePositiveRate: number;
    falseNegativeRate: number;
    avgConfidenceScore: number;
  };
  period: string;
}

// Job Performance Types
export interface TopPerformingJob {
  id: number;
  title: string;
  applications: number;
  openings: number;
  category: string | null;
  status: string;
}

export interface JobCategory {
  category: string;
  jobCount: number;
  applicationCount: number;
  avgApplicationsPerJob: number;
}

export interface JobPerformanceResponse {
  totalJobs: {
    current?: number;
    previous?: number;
    change?: number;
  };
  statusBreakdown: Record<string, number>;
  totalOpenings: number;
  avgApplicationsPerJob: number;
  topPerformingJobs: TopPerformingJob[];
  byCategory: JobCategory[];
  fillRate: number;
  period: string;
}

// Recommendation Types
export interface Recommendation {
  area: string;
  issue: string;
  suggestion: string;
  priority: 'high' | 'medium' | 'low';
}

// Executive Summary Types
export interface ExecutiveSummaryResponse {
  period: string;
  periodDays: number;
  keyMetrics: {
    totalCandidates: {
      value: number;
      change?: number;
      trend?: Trend;
    };
    totalHires: {
      current: number;
      previous: number;
      change: number;
    };
    avgTimeToHire: {
      current: number;
      previous: number;
      change?: number;
      trend?: Trend;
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
