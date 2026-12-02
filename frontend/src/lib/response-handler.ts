/**
 * Frontend Response Handler Utility for Consistent API Response Processing
 * This module provides unified response handling across all frontend API calls
 */

// Helper function to check if we're on the client side
const isClient = typeof window !== 'undefined';

// Dynamic import of toast to avoid server-side issues
const getToast = async () => {
  if (isClient) {
    const { toast } = await import('sonner');
    return toast;
  }
  return null;
};

/**
 * Standard API response structure
 */
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  code?: string;
  details?: any;
  errors?: Array<{ field: string; message: string }>;
  pagination?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    nextCursor?: string;
    previousCursor?: string;
  };
  meta?: Record<string, any>;
  timestamp?: string;
  status?: number;
}

/**
 * Response handler options
 */
export interface ResponseHandlerOptions {
  showSuccessToast?: boolean;
  showErrorToast?: boolean;
  successToastMessage?: string;
  errorToastMessage?: string;
  redirectOnError?: string;
  redirectOnSuccess?: string;
  silent?: boolean;
}

/**
 * Process successful API response
 * @param response - The API response object
 * @param options - Handler options
 * @returns Processed response data
 */
export const handleSuccessResponse = <T = any>(
  response: ApiResponse<T>,
  options: ResponseHandlerOptions = {}
): T => {
  const {
    showSuccessToast = false,
    successToastMessage,
    redirectOnSuccess,
    silent = false
  } = options;

  // Show success toast if requested (only on client side)
  if (showSuccessToast && !silent && isClient) {
    const message = successToastMessage || response.message || 'Operation completed successfully';
    getToast().then(toast => {
      if (toast) {
        toast.success(message);
      }
    });
  }

  // Handle redirect on success
  if (redirectOnSuccess && typeof window !== 'undefined') {
    window.location.href = redirectOnSuccess;
  }

  return response.data as T;
};

/**
 * Process error API response
 * @param response - The API response object
 * @param options - Handler options
 * @returns null (never throws errors)
 */
export const handleErrorResponse = (
  response: ApiResponse,
  options: ResponseHandlerOptions = {}
): null => {
  const {
    showErrorToast = true,
    errorToastMessage,
    redirectOnError,
    silent = false
  } = options;

  const errorMessage = errorToastMessage || response.error || response.message || 'An error occurred';

  // Show error toast if requested (only on client side)
  if (showErrorToast && !silent && isClient) {
    getToast().then(toast => {
      if (toast) {
        if (response.errors && Array.isArray(response.errors)) {
          // Handle validation errors
          response.errors.forEach(error => {
            toast.error(`${error.field}: ${error.message}`);
          });
        } else {
          toast.error(errorMessage);
        }
      }
    });
  }

  // Handle redirect on error
  if (redirectOnError && typeof window !== 'undefined') {
    window.location.href = redirectOnError;
  }

  return null;
};

/**
 * Main response handler that processes both success and error responses
 * @param response - The API response object
 * @param options - Handler options
 * @returns Processed response data or null on error
 */
export const handleResponse = <T = any>(
  response: ApiResponse<T>,
  options: ResponseHandlerOptions = {}
): T | null => {
  if (response.success || (!response.error && response.data !== undefined)) {
    return handleSuccessResponse(response, options);
  } else {
    return handleErrorResponse(response, options);
  }
};

/**
 * Handle paginated response data
 * @param response - The paginated API response
 * @param options - Handler options
 * @returns Processed paginated data
 */
export const handlePaginatedResponse = <T = any>(
  response: ApiResponse<T[]>,
  options: ResponseHandlerOptions = {}
): { data: T[]; pagination: NonNullable<ApiResponse['pagination']> } | null => {
  if (response.success || (!response.error && response.data !== undefined)) {
    const data = handleSuccessResponse(response, options) || [];
    return {
      data: Array.isArray(data) ? data : [],
      pagination: response.pagination || {
        total: 0,
        page: 1,
        pageSize: 10,
        totalPages: 0
      }
    };
  } else {
    handleErrorResponse(response, options);
    return null;
  }
};

/**
 * Handle form submission response
 * @param response - The API response from form submission
 * @param options - Handler options
 * @returns Success status and processed data
 */
export const handleFormResponse = <T = any>(
  response: ApiResponse<T>,
  options: ResponseHandlerOptions = {}
): { success: boolean; data: T | null; errors?: Array<{ field: string; message: string }> } => {
  if (response.success || (!response.error && response.data !== undefined)) {
    const data = handleSuccessResponse(response, {
      ...options,
      showSuccessToast: options.showSuccessToast ?? true
    });
    return { success: true, data };
  } else {
    handleErrorResponse(response, {
      ...options,
      showErrorToast: options.showErrorToast ?? true
    });
    return { 
      success: false, 
      data: null, 
      errors: response.errors 
    };
  }
};

/**
 * Handle API call with loading state
 * @param apiCall - The API call function that returns a promise
 * @param options - Handler options
 * @returns Promise with processed response
 */
export const handleApiCall = async <T = any>(
  apiCall: () => Promise<ApiResponse<T>>,
  options: ResponseHandlerOptions = {}
): Promise<T | null> => {
  try {
    const response = await apiCall();
    return handleResponse(response, options);
  } catch (error: any) {
    const errorMessage = options.errorToastMessage || error.message || 'Network error occurred';
    
    if (options.showErrorToast !== false && !options.silent && isClient) {
      getToast().then(toast => {
        if (toast) {
          toast.error(errorMessage);
        }
      });
    }
    
    return null;
  }
};

/**
 * Create a response handler with default options
 * @param defaultOptions - Default options to apply
 * @returns Response handler function with applied defaults
 */
export const createResponseHandler = (defaultOptions: ResponseHandlerOptions = {}) => {
  return <T = any>(response: ApiResponse<T>, options: ResponseHandlerOptions = {}): T | null => {
    return handleResponse(response, { ...defaultOptions, ...options });
  };
};

/**
 * Utility functions for common response scenarios
 */
export const responseUtils = {
  /**
   * Handle success response with toast
   */
  success: <T = any>(response: ApiResponse<T>, message?: string): T | null => {
    return handleResponse(response, {
      showSuccessToast: true,
      successToastMessage: message
    });
  },

  /**
   * Handle error response silently (no toast)
   */
  silent: <T = any>(response: ApiResponse<T>): T | null => {
    return handleResponse(response, {
      showErrorToast: false,
      showSuccessToast: false,
      silent: true
    });
  },



  /**
   * Handle form validation response
   */
  form: <T = any>(response: ApiResponse<T>) => {
    return handleFormResponse(response);
  },

  /**
   * Handle paginated response
   */
  paginated: <T = any>(response: ApiResponse<T[]>) => {
    return handlePaginatedResponse(response);
  }
};

/**
 * Response status helpers
 */
export const responseStatus = {
  isSuccess: (response: ApiResponse): boolean => {
    return response.success || (!response.error && response.data !== undefined);
  },

  isError: (response: ApiResponse): boolean => {
    return !response.success || !!response.error;
  },

  hasValidationErrors: (response: ApiResponse): boolean => {
    return !!(response.errors && Array.isArray(response.errors) && response.errors.length > 0);
  },

  getErrorMessage: (response: ApiResponse): string => {
    return response.error || response.message || 'An error occurred';
  },

  getValidationErrors: (response: ApiResponse): Array<{ field: string; message: string }> => {
    return response.errors || [];
  }
};

// Export default object for easier importing
const responseHandler = {
  handleResponse,
  handleSuccessResponse,
  handleErrorResponse,
  handlePaginatedResponse,
  handleFormResponse,
  handleApiCall,
  createResponseHandler,
  responseUtils,
  responseStatus
};

export default responseHandler;
