'use server';

import { getCurrentUser } from '@/lib/actions/user';

export async function refreshUserSession() {
  try {
    const userData = await getCurrentUser();
    
    if (!userData.error && userData) {
      return {
        success: true,
        user: userData
      };
    }
    
    return {
      success: false,
      error: userData.error || 'Failed to fetch user data'
    };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to refresh session'
    };
  }
}
