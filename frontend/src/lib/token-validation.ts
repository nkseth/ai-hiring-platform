import { jwtDecode } from 'jwt-decode';
import { signOut } from '@/auth';
import { redirect } from 'next/navigation';

interface DecodedToken {
  id: number;
  email: string;
  iat: number;
  exp: number;
  [key: string]: any;
}

export interface TokenValidationResult {
  isValid: boolean;
  isExpired: boolean;
  reason?: 'expired' | 'malformed' | 'missing' | 'user_locked';
  decodedToken?: DecodedToken;
}

/**
 * Validates a JWT token and returns detailed validation results
 */
export function validateToken(token: string | null | undefined): TokenValidationResult {
  if (!token) {
    return {
      isValid: false,
      isExpired: false,
      reason: 'missing'
    };
  }

  try {
    const decodedToken = jwtDecode<DecodedToken>(token);
    const currentTime = Math.floor(Date.now() / 1000); // Convert to seconds
    
    if (decodedToken.exp && currentTime > decodedToken.exp) {
      return {
        isValid: false,
        isExpired: true,
        reason: 'expired',
        decodedToken
      };
    }

    return {
      isValid: true,
      isExpired: false,
      decodedToken
    };
  } catch (error) {
    return {
      isValid: false,
      isExpired: false,
      reason: 'malformed'
    };
  }
}

/**
 * Checks if a token will expire within the next few minutes
 */
export function isTokenNearExpiry(token: string, minutesThreshold: number = 5): boolean {
  try {
    const decodedToken = jwtDecode<DecodedToken>(token);
    const currentTime = Math.floor(Date.now() / 1000);
    const thresholdTime = currentTime + (minutesThreshold * 60);
    
    return decodedToken.exp ? thresholdTime > decodedToken.exp : false;
  } catch {
    return true; // If we can't decode, assume it's near expiry
  }
}

/**
 * Enhanced logout function with different reasons
 */
export async function handleLogoutWithReason(reason: 'expired' | 'unauthorized' | 'locked' | 'invalid') {
  try {
    // Sign out without redirect (server action compatible)
    await signOut({ redirect: false });
    
    // Redirect with appropriate reason
    const redirectUrl = `/auth/sign-in?reason=${reason}`;
    redirect(redirectUrl);
  } catch (error) {
    // Fallback redirect if signOut fails
    redirect('/auth/sign-in?reason=error');
  }
}

/**
 * Enhanced unauthorized handler with token validation
 */
export async function handleUnauthorizedWithValidation(token?: string) {
  if (token) {
    const validation = validateToken(token);
    
    if (validation.isExpired) {
      await handleLogoutWithReason('expired');
      return;
    }
    
    if (!validation.isValid) {
      await handleLogoutWithReason('invalid');
      return;
    }
  }
  
  // Default unauthorized handling
  await handleLogoutWithReason('unauthorized');
}

/**
 * Check and handle API response for authentication errors
 */
export async function handleAPIAuthErrors(
  status: number, 
  errorMessage: string, 
  token?: string
): Promise<boolean> {
  // Handle different types of authentication errors
  if (status === 401) {
    // Check if it's a token expiration or general unauthorized
    if (errorMessage.toLowerCase().includes('expired') || 
        errorMessage.toLowerCase().includes('token expired')) {
      await handleLogoutWithReason('expired');
      return true;
    }
    
    if (token) {
      const validation = validateToken(token);
      if (validation.isExpired) {
        await handleLogoutWithReason('expired');
        return true;
      }
    }
    
    await handleLogoutWithReason('unauthorized');
    return true;
  }
  
  if (status === 403) {
    // Check if user is locked/suspended/disabled — log out in those cases
    if (errorMessage.toLowerCase().includes('locked') || 
        errorMessage.toLowerCase().includes('suspended') ||
        errorMessage.toLowerCase().includes('disabled')) {
      await handleLogoutWithReason('locked');
      return true;
    }
    
    // Permission-denied 403 (e.g. "Access denied. Required permission: roles:write")
    // should NOT log the user out — just return false so the caller shows a normal error.
    return false;
  }
  
  return false; // No auth error handled
}
