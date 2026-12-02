'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut } from '../api';
import { parseTimestampRangeToParams } from '../format';


// Get available interview blocks from Google Calendar
export async function getAvailableInterviewDates() {
  try {
    const response: any = await authGet('/candidates/interview/available-dates');

    if (response && !response.error) {
      if (response.data) {
        const data = response.data;
        if (data.success && data.interviewBlocks) {
          return {
            success: true,
            interviewBlocks: data.interviewBlocks,
            count: data.count || data.interviewBlocks.length
          };
        } else {
          return {
            success: false,
            error: data.error || 'Failed to load interview blocks'
          };
        }
      }

      if (response.success !== undefined) {
        return response;
      }

      if (response.interviewBlocks) {
        return {
          success: true,
          interviewBlocks: response.interviewBlocks,
          count: response.count || response.interviewBlocks.length
        };
      }
    }

    return {
      success: false,
      error: 'Failed to fetch available interview dates'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to fetch available interview dates'
    };
  }
}

export async function getAvailableGoogleInterviewDates() {
  try {
    const response: any = await authGet('/candidates/interview/available-dates/google');

    if (response && !response.error) {
      if (response.data) {
        const data = response.data;
        if (data.success && data.interviewBlocks) {
          return {
            success: true,
            interviewBlocks: data.interviewBlocks,
            count: data.count || data.interviewBlocks.length
          };
        } else {
          return {
            success: false,
            error: data.error || 'Failed to load interview blocks'
          };
        }
      }

      if (response.success !== undefined) {
        return response;
      }

      if (response.interviewBlocks) {
        return {
          success: true,
          interviewBlocks: response.interviewBlocks,
          count: response.count || response.interviewBlocks.length
        };
      }
    }

    return {
      success: false,
      error: 'Failed to fetch available interview dates'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to fetch available interview dates'
    };
  }
}

export async function getAvailableAzureInterviewDates() {
  try {
    const response: any = await authGet('/candidates/interview/available-dates/azure');
    if (response && !response.error) {
      if (response.data) {
        const data = response.data;
        if (data.success && data.interviewBlocks) {
          return {
            success: true,
            interviewBlocks: data.interviewBlocks,
            count: data.count || data.interviewBlocks.length
          };
        } else {
          return {
            success: false,
            error: data.error || 'Failed to load interview blocks'
          };
        }
      }

      if (response.success !== undefined) {
        return response;
      }

      if (response.interviewBlocks) {
        return {
          success: true,
          interviewBlocks: response.interviewBlocks,
          count: response.count || response.interviewBlocks.length
        };
      }
    }

    return {
      success: false,
      error: 'Failed to fetch available interview dates'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to fetch available interview dates'
    };
  }
}

// Create manual interview
export async function createManualInterview(data: any) {
  try {
    const response: any = await authPost('/candidates/interview/create/manual', data);

    if (response && !response.error) {
      if (response.data && response.data.success) {
        return {
          success: true,
          message: response.data.message || 'Manual interview created successfully',
          data: response.data.data
        };
      }
      
      if (response.success) {
        return response;
      }
    }

    return {
      success: false,
      error: response?.data?.error || 'Failed to create manual interview'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to create manual interview'
    };
  }
}

// Create Google Calendar interview
export async function createGoogleInterview(data: any) {
  try {
    const response: any = await authPost('/candidates/interview/create/google', data);

    if (response && !response.error) {
      if (response.data && response.data.success) {
        return {
          success: true,
          message: response.data.message || 'Google interview created successfully',
          data: response.data.data
        };
      }
      
      if (response.success) {
        return response;
      }
    }

    return {
      success: false,
      error: response?.data?.error || 'Failed to create Google interview'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to create Google interview'
    };
  }
}

// Create Microsoft Teams interview
export async function createMicrosoftInterview(data: any) {
  try {
    const response: any = await authPost('/candidates/interview/create/microsoft', data);

    if (response && !response.error) {
      if (response.data && response.data.success) {
        return {
          success: true,
          message: response.data.message || 'Microsoft Teams interview created successfully',
          data: response.data.data
        };
      }
      
      if (response.success) {
        return response;
      }
    }

    return {
      success: false,
      error: response?.data?.error || 'Failed to create Microsoft Teams interview'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to create Microsoft Teams interview'
    };
  }
}

// Update interview status
export async function updateInterviewStatus(levelAttemptId: number, statusData: any) {
  try {
    const response: any = await authPut(`/candidates/interview/update/${levelAttemptId}/status`, statusData);

    if (response && !response.error) {
      if (response.data && response.data.success) {
        return {
          success: true,
          message: response.data.message || 'Interview status updated successfully',
          data: response.data.data
        };
      }
      
      if (response.success) {
        return response;
      }
    }

    return {
      success: false,
      error: response?.data?.error || 'Failed to update interview status'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to update interview status'
    };
  }
}

// Get candidate interviews
export async function getCandidateInterviews(candidateId: number, jobId?: number) {
  try {
    const queryParams = jobId ? `?jobId=${jobId}` : '';
    const response: any = await authGet(`/candidates/interview/candidate/${candidateId}${queryParams}`);

    if (response && !response.error) {
      if (response.data && response.data.success) {
        return {
          success: true,
          data: response.data.data,
          count: response.data.count
        };
      }
      
      if (response.success) {
        return response;
      }
    }

    return {
      success: false,
      error: 'Failed to get candidate interviews'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to get candidate interviews'
    };
  }
}

// Get interview details
export async function getInterviewDetails(levelAttemptId: number) {
  try {
    const response: any = await authGet(`/candidates/interview/details/${levelAttemptId}`);

    if (response && !response.error) {
      if (response.data && response.data.success) {
        return {
          success: true,
          data: response.data.data
        };
      }
      
      if (response.success) {
        return response;
      }
    }

    return {
      success: false,
      error: 'Failed to get interview details'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to get interview details'
    };
  }
}

export async function getAllInterviewDates(params?: {
  search?: string
  status?: string
  interviewType?: string
  jobId?: number
  page?: number
  pageSize?: number
  sortBy?: string
  sortOrder?: string
  scheduledDateTime?: string
}) {
  try {
    // Build query parameters
    const searchParams = new URLSearchParams()
    
    if (params?.search && params.search.trim()) {
      searchParams.append('search', params.search.trim())
    }
    if (params?.status && params.status !== 'all') {
      searchParams.append('status', params.status)
    }
    if (params?.interviewType && params.interviewType !== 'all') {
      searchParams.append('interviewType', params.interviewType)
    }
    if (params?.jobId) {
      searchParams.append('jobId', params.jobId.toString())
    }
    if (params?.page) {
      searchParams.append('page', params.page.toString())
    }
    if (params?.pageSize) {
      searchParams.append('pageSize', params.pageSize.toString())
    }
    if (params?.sortBy) {
      searchParams.append('sortBy', params.sortBy)
    }
    if (params?.sortOrder) {
      searchParams.append('sortOrder', params.sortOrder)
    }
    if (params?.scheduledDateTime) {
      searchParams.append('expiryDate', params.scheduledDateTime)
    }

    // Add scheduledDateTime range filter logic
    const scheduledDateTime = params?.scheduledDateTime
const [scheduledDateTimeFrom, scheduledDateTimeTo] = scheduledDateTime?.split(',') || []

// Check if values are timestamps (numeric) or ISO strings
const isTimestamp = (str: any) => str && /^\d+$/.test(str.trim())

if (scheduledDateTimeFrom?.trim() && !isTimestamp(scheduledDateTimeFrom)) {
  // It's already an ISO string
  searchParams.append('scheduledDateTimeFrom', scheduledDateTimeFrom.trim());
} else if (scheduledDateTimeTo?.trim() && !isTimestamp(scheduledDateTimeTo)) {
  // It's already an ISO string
  searchParams.append('scheduledDateTimeTo', scheduledDateTimeTo.trim());
} else if (scheduledDateTime?.includes(',')) {
  // Convert timestamps to ISO
  const rangeParams = parseTimestampRangeToParams(
    scheduledDateTime,
    'scheduledDateTimeFrom',
    'scheduledDateTimeTo'
  );
  for (const [key, value] of Object.entries(rangeParams)) {
    searchParams.append(key, value);
  }
}
    console.log("Interview search params:", searchParams.toString())
    const queryString = searchParams.toString()
    const url = `/candidates/interview/interviews${queryString ? `?${queryString}` : ''}`
    
    const response: any = await authGet(url);

    if (response && !response.error) {
      if (response.data && response.data.success) {
        return response.data.data;
      }
      
      if (response.success) {
        return response;
      }
    }

    return {
      success: false,
      error: 'Failed to get interviews'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to get interviews'
    };
  }
}

// Reschedule manual interview
export async function rescheduleManualInterview(interviewId: number, data: any) {
  try {
    const response = await authPut(`/candidates/interview/manual-interviews/${interviewId}/reschedule`, data);
    revalidatePath('/dashboard/interview');
    // Check if response indicates success
    if (response?.data || response?.data?.success) {
      return {
        success: true,
        message: response?.message || response?.data?.message || 'Interview rescheduled successfully',
        data: response?.data || response
      };
    }
    
    // If we reach here, it's an error
    return {
      success: false,
      message: response?.message || response?.error || response?.data?.error || 'Failed to reschedule interview'
    };
    
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Failed to reschedule interview'
    };
  }
}

// Reschedule Google interview
export async function rescheduleGoogleInterview(interviewId: number, data: any) {
  try {
    const response: any = await authPut(`/candidates/interview/google-interviews/${interviewId}/reschedule`, data);
    revalidatePath('/dashboard/interview');
   return {
      success: true,
      message: response?.message || response?.data?.message || 'Interview rescheduled successfully',
      data: response?.data || response
    };
    
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Failed to reschedule interview'
    };
  }
}

// Cancel manual interview
export async function cancelManualInterview(interviewId: number, reason: string) {
  try {
    const response: any = await authPut(`/candidates/interview/manual-interviews/${interviewId}/cancel`, { reason });
    revalidatePath('/dashboard/interview');
    return {
      success: true,
      message: response?.message || response?.data?.message || 'Manual interview cancelled successfully',
      data: response?.data || response
    };
   
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Failed to cancel manual interview'
    };
  }
}

// Cancel Google interview
export async function cancelGoogleInterview(interviewId: number, reason: string) {
  try {
    const response: any = await authPut(`/candidates/interview/google-interviews/${interviewId}/cancel`, { reason });
    revalidatePath('/dashboard/interview');
    return {
      success: true,
      message: response?.message || response?.data?.message || 'Google interview cancelled successfully',
      data: response?.data || response
    };
    
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Failed to cancel Google interview'
    };
  }
}

export async function cancelMicrosoftInterview(interviewId: number, reason: string) {
  try {
    const response: any = await authPut(`/candidates/interview/microsoft-interviews/${interviewId}/cancel`, { reason });
    revalidatePath('/dashboard/interview');
    return {
      success: true,
      message: response?.message || response?.data?.message || 'Microsoft interview cancelled successfully',
      data: response?.data || response
    };
    
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Failed to cancel Microsoft interview'
    };
  }
}

// Reschedule Microsoft interview
export async function rescheduleMicrosoftInterview(interviewId: number, data: any) {
  try {
    const response: any = await authPut(`/candidates/interview/microsoft-interviews/${interviewId}/reschedule`, data);
    revalidatePath('/dashboard/interview');
   return {
      success: true,
      message: response?.message || response?.data?.message || 'Interview rescheduled successfully',
      data: response?.data || response
    };
    
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Failed to reschedule interview'
    };
  }
}

// Get interview by ID
export async function getInterviewById(interviewId: number) {
  try {
    const response: any = await authGet(`/candidates/interview/${interviewId}`);

    if (response && !response.error) {
      if (response.data && response.data.success) {
        return {
          success: true,
          data: response.data.data
        };
      }
      
      if (response.success) {
        return response;
      }
    }

    return {
      success: false,
      error: 'Failed to get interview details'
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Failed to get interview details'
    };
  }
}

export async function cancelInterviewAttempt(attemptId: number, reason: string) {
  try {
    console.log("Cancelling interview attempt:", attemptId, reason);
    const response: any = await authPut(`/candidates/interview/attempt/${attemptId}/cancel`, { reason });
    return {
      success: true,
      message: response?.message || response?.data?.message || 'Interview attempt cancelled successfully',
      data: response?.data || response
    };
    
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Failed to cancel interview attempt'
    };
  }
}

// Reschedule interview attempt
export async function rescheduleInterviewAttempt(attemptId: number, data: any) {
  try {
    console.log("Rescheduling attempt:", attemptId, data);
    const response: any = await authPut(`/candidates/interview/attempt/${attemptId}/reschedule`, data);
   return {
      success: true,
      message: response?.message || response?.data?.message || 'Interview rescheduled successfully',
      data: response?.data || response
    };
    
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Failed to reschedule interview attempt'
    };
  }
}