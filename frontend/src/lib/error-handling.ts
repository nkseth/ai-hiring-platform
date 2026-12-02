/**
 * Utility functions for handling server action errors and providing better error messages
 */

export interface ServerActionError {
  message: string;
  status?: number;
  details?: any;
  timestamp?: string;
}

/**
 * Extracts meaningful error information from server action errors
 */
export function extractServerActionError(error: unknown): ServerActionError {
  if (error instanceof Error) {
    // Try to parse error message for additional details
    let details = {};
    let status = undefined;
    
    // Look for status code in error message
    const statusMatch = error.message.match(/\[(\d+)\]/);
    if (statusMatch) {
      status = parseInt(statusMatch[1]);
    }
    
    // Try to extract JSON details from error message
    try {
      const jsonMatch = error.message.match(/Details: (\{.*\})/);
      if (jsonMatch) {
        details = JSON.parse(jsonMatch[1]);
      }
    } catch (parseError) {
      // Ignore JSON parsing errors
    }
    
    return {
      message: error.message,
      status,
      details,
      timestamp: new Date().toISOString()
    };
  }
  
  return {
    message: 'An unexpected error occurred',
    timestamp: new Date().toISOString()
  };
}

/**
 * Formats server action error for user display
 */
export function formatServerActionError(error: unknown): string {
  const extractedError = extractServerActionError(error);
  
  // In development, show more details
  if (process.env.NODE_ENV === 'development') {
    return extractedError.message;
  }
  
  // In production, show user-friendly messages based on status
  if (extractedError.status) {
    switch (extractedError.status) {
      case 400:
        return 'Invalid request. Please check your input and try again.';
      case 401:
        return 'You are not authorized to perform this action.';
      case 403:
        return 'Access denied. You don\'t have permission to perform this action.';
      case 404:
        return 'The requested resource was not found.';
      case 409:
        return 'This action conflicts with the current state. Please refresh and try again.';
      case 422:
        return 'The data provided is invalid. Please check your input.';
      case 429:
        return 'Too many requests. Please wait a moment and try again.';
      case 500:
        return 'Internal server error. Please try again later.';
      default:
        return 'An error occurred while processing your request.';
    }
  }
  
  // Fallback to original message if no status code
  return extractedError.message;
}

/**
 * Checks if we should show detailed errors (development mode or specific flag)
 */
export function shouldShowDetailedErrors(): boolean {
  return process.env.NODE_ENV === 'development' || 
         process.env.NEXT_PUBLIC_SHOW_DETAILED_ERRORS === 'true';
}
