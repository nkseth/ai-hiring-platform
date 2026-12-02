'use server';

import * as Sentry from '@sentry/nextjs';
import { auth } from '@/auth';
import { handleAPIAuthErrors } from '@/lib/token-validation';
import { revalidatePath } from 'next/cache';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const serverFetch = async (url: string, options: RequestInit = {}) => {
  const session = await auth();

  // Check if session is available and has an accessToken
  if (!session?.accessToken) {
    return { error: true, message: 'No authentication token available' };
  }

  // Build URL with organization ID
  let finalUrl = url;
  const currentOrgId = (session.user as any)?.currentOrganizationId;
  
  // Don't add currentOrgId to endpoints that already have organization context
  const skipOrgIdEndpoints = [
    '/users/my-organizations',
    '/auth/',
    '/subscription/current'
  ];
  
  const shouldSkipOrgId = skipOrgIdEndpoints.some(endpoint => url.startsWith(endpoint));
  
  if (currentOrgId && !shouldSkipOrgId) {
    const separator = url.includes('?') ? '&' : '?';
    finalUrl = `${url}${separator}currentOrgId=${currentOrgId}`;
  }

  const headers: any = {
    ...options.headers,
    Authorization: `Bearer ${session.accessToken}`
  };

  // Only add Content-Type for requests with body
  if (options.body && headers['Content-Type'] === undefined && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
 

  try {
    const res = await fetch(`${API_BASE_URL}${finalUrl}`, {
      ...options,
      headers,
      signal: AbortSignal.timeout(30000)
    });

    if (!res.ok) {
      let errorData;
      let errorMessage = `API error: ${res.status} ${res.statusText}`;
      
      try {
        errorData = await res.json();

        errorMessage = typeof errorData.error === 'string' ? errorData.error : errorData.message || errorMessage;
      } catch {
        try {
          const textResponse = await res.text();
          if (textResponse) {
            errorMessage = `${errorMessage} - ${textResponse}`;
          }
        } catch {
          // Use default error message
        }
      }

      // Report server errors and 404s (broken endpoints); 4xx validation/auth noise is skipped
      if (res.status >= 500 || res.status === 404) {
        Sentry.captureMessage(`API ${res.status}: ${url}`, { level: 'error', tags: { area: 'api', status: String(res.status) }, extra: { errorMessage } });
      }

      // Handle authentication errors with enhanced validation
      await handleAPIAuthErrors(res.status, errorMessage, session?.accessToken);
      
      // Return consistent error response format
      return {
        error: true,
        status: res.status,
        message: errorMessage,
        url
      };
    }

    // Handle successful responses
    // Check if response has content (not 204 No Content)
    if (res.status === 204 || res.headers.get('content-length') === '0') {
      return { error: false, data: null };
    }

    // Try to parse JSON response
    try {
      const data = await res.json();
      return { error: false, data };
    } catch {
      // If JSON parsing fails, return text or null
      try {
        const textData = await res.text();
        return { error: false, data: textData || null };
      } catch {
        return { error: false, data: null };
      }
    }

  } catch (err: any) {
    // Network or other unexpected errors
    return { 
      error: true, 
      message: err.message || 'Network error occurred', 
      url 
    };
  }
};

// Server actions with improved error handling
export const authGet = async (url: string, tag?: string) => {
  const response = await serverFetch(url, { method: 'GET', next: tag ? { tags: [tag] } : {} });
  if (response.error) {
    return {
      error: true,
      message: response.message,
      status: response.status
    };
  }
  return { error: false, data: response.data };
};

export const authPost = async (url: string, data: any) => {
  const response = await serverFetch(url, { method: 'POST', body: JSON.stringify(data) });
  if (response.error) {
    return response;
  }
  return { error: false, data: response.data };
};

export const authPostFormData = async (url: string, data: FormData) => {
  const response = await serverFetch(url, { method: 'POST', body: data });
  if (response.error) {
    return response;
  }``
  return { error: false, data: response.data };
};

export const authPut = async (url: string, data: any) => {
  const response = await serverFetch(url, { method: 'PUT', body: JSON.stringify(data) });
  if (response.error) {
    return {
      error: true,
      message: response.message,
      status: response.status
    };
  }
  return { error: false, data: response.data };
};

export const authPatch = async (url: string, data: any) => {
  const response = await serverFetch(url, { method: 'PATCH', body: JSON.stringify(data) });
  if (response.error) {
    return {
      error: true,
      message: response.message,
      status: response.status
    };
  }
  return { error: false, data: response.data };
};

export const authDelete = async (url: string, data?: any) => {
  const body = data ? JSON.stringify(data) : undefined;
  const response = await serverFetch(url, { method: 'DELETE', body });
  if (response.error) {
    return {
      error: true,
      message: response.message,
      status: response.status
    };
  }
  // For DELETE operations, data might be null (204 No Content)
  return { error: false, data: response.data };
};

// Revalidation helper
export const revalidatePathUrl = async (path: string) => {
  revalidatePath(path);
};

export const forgotPassword = async (email: string) => {
  const res = await authPost('/auth/forgot-password', { email });
  return res
};

export const resetPassword = async (token: string, newPassword: string) => {
  const res = await authPost('/auth/reset-password', { token, newPassword });
  return res
};

export const moveCandidateForward = async (candidateId: string) => {
  const res = await authPost(`/candidates/${candidateId}/move-forward`, {});
  return res
};
