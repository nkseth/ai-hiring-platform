'use server';

import { authGet, authPost, authPut, authDelete } from '../api';
import { toCamelCase } from '../utils';

// Enhanced Dashboard Statistics Types (matching new API spec)
export interface DashboardStats {
  organizationId: number;
  organizationName: string;
  period?: string;
  from?: string;
  to?: string;
  totalJobsPosted: {
    current: number;
    previousPeriod: number;
    percentageChange: number;
    trend: 'up' | 'down' | 'neutral';
  };
  newCandidates: {
    current: number;
    previousPeriod: number;
    percentageChange: number;
    trend: 'up' | 'down' | 'neutral';
  };
  activeJobs: {
    current: number;
    previousPeriod: number;
    percentageChange: number;
    trend: 'up' | 'down' | 'neutral';
  };
  jobCandidateRatio: {
    current: number;
    previousPeriod: number;
    percentageChange: number;
    trend: 'up' | 'down' | 'neutral';
  };
}

export interface StageAttemptStats {
  completed: number;
  failed: number;
  rescheduled: number;
}

export interface DailyMetrics {
  organizationId: number;
  organizationName: string;
  period: string;
  jobId?: number;
  stageAttempts: {
    sourcingAttempts: StageAttemptStats;
    screeningAttempts: StageAttemptStats;
    assessmentAttempts: StageAttemptStats;
    interviewAttempts: StageAttemptStats;
    offerAttempts: StageAttemptStats;
    hiringAttempts: StageAttemptStats;
  };
}

export interface RecentActivity {
  organizationId: number;
  organizationName: string;
  data: Array<{
    id: string;
    type: 'new_application' | 'interview_scheduled' | 'offer_extended' | 'hire_completed';
    candidateName: string;
    candidateEmail: string;
    candidateAvatar?: string;
    jobTitle: string;
    jobRole: string;
    department?: string;
    action: string;
    timestamp: string;
    timeAgo: string;
    description: string;
  }>;
  hasMore: boolean;
}

export interface TodoItem {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  timezone: string;
}

export interface TodoList {
  organizationId: number;
  organizationName: string;
  data: TodoItem[];
  totalCount: number;
}

// Enhanced Dashboard API Functions with improved error handling
export const getDashboardStats = async (params?: {
  period?: string;
  from?: string;
  to?: string;
}) => {
  try {
    const searchParams = new URLSearchParams();
    if (params?.from && params?.to) {
      searchParams.set('from', params.from);
      searchParams.set('to', params.to);
    } else {
      searchParams.set('period', params?.period || '30d');
    }
    const res = await authGet(`/dashboard/overview/statistics?${searchParams.toString()}`);
    if (res.error) {
      return {
        error: true,
        message: res.message || 'Failed to fetch dashboard statistics'
      };
    }
    return toCamelCase(res.data) as DashboardStats;
  } catch (error) {
    return {
      error: true,
      message: `Failed to fetch dashboard statistics: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

export const getDailyMetrics = async (params?: { 
  days?: number; 
  from?: string; 
  to?: string; 
}) => {
  try {
    let url = '/dashboard/overview/daily-metrics';
    const searchParams = new URLSearchParams();
    
    if (params?.days) {
      searchParams.set('days', params.days.toString());
    } else if (params?.from && params?.to) {
      searchParams.set('from', params.from);
      searchParams.set('to', params.to);
    } else {
      searchParams.set('days', '30'); // default
    }
    
    const fullUrl = `${url}?${searchParams.toString()}`;
    const res = await authGet(fullUrl);
    
    if (res.error) {
      return {
        error: true,
        message: res.message || 'Failed to fetch daily metrics'
      };
    }
    return toCamelCase(res.data) as DailyMetrics;
  } catch (error) {
    return {
      error: true,
      message: `Failed to fetch daily metrics: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

export const getRecentActivity = async (limit: number = 5) => {
  try {
    const res = await authGet(`/dashboard/overview/recent-activity?limit=${limit}`);
    if (res.error) {
      return {
        error: true,
        message: res.message || 'Failed to fetch recent activity'
      };
    }
    return toCamelCase(res.data) as RecentActivity;
  } catch (error) {
    return {
      error: true,
      message: `Failed to fetch recent activity: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

// Todo API Functions
export const getTodos = async () => {
  try {
    const res = await authGet('/dashboard/overview/todo');
    if (res.error) {
      return {
        error: true,
        message: res.message || 'Failed to fetch todos'
      };
    }
    return toCamelCase(res.data) as TodoList;
  } catch (error) {
    return {
      error: true,
      message: `Failed to fetch todos: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

export const createTodo = async (todo: {
  title: string;
  description?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  dueDate?: string;
}) => {
  try {
    const res = await authPost('/dashboard/overview/todo', todo);
    if (res.error) {
      return {
        error: true,
        message: res.message || 'Failed to create todo'
      };
    }
    return toCamelCase(res.data) as TodoItem;
  } catch (error) {
    return {
      error: true,
      message: `Failed to create todo: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

export const updateTodo = async (id: string, updates: Partial<TodoItem>) => {
  try {
    const res = await authPut(`/dashboard/overview/todo/${id}`, updates);
    if (res.error) {
      return {
        error: true,
        message: res.message || 'Failed to update todo'
      };
    }
    return toCamelCase(res.data) as TodoItem;
  } catch (error) {
    return {
      error: true,
      message: `Failed to update todo: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

export const deleteTodo = async (id: string) => {
  try {
    const res = await authDelete(`/dashboard/overview/todo/${id}`);
    if (res.error) {
      return {
        error: true,
        message: res.message || 'Failed to delete todo'
      };
    }
    return { success: true };
  } catch (error) {
    return {
      error: true,
      message: `Failed to delete todo: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};
