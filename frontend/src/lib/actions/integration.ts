'use server';

import { authGet, authPost, authDelete } from '../api';

export async function initiateGoogleAuth(token: any) {
  try {
    const response = await authPost('/integrations/auth/google/initiate', {
      token: token
    });

    return response;
  } catch (error) {
    console.error('Error initiating Google auth:', error);
    throw new Error('Failed to initiate Google authentication');
  }
}

export async function checkGoogleStatus(token: any) {
  try {
    const response = await authGet('/integrations/auth/google/status');

    return response;
  } catch (error) {
    console.error('Error checking Google status:', error);
    throw new Error('Failed to check Google connection status');
  }
}
export async function checkIntegrationStatus() {
  try {
    const response = await authGet('/integrations/status');
    return response.data;
  } catch (error) {
    console.error('Error checking integration status:', error);
    throw new Error('Failed to check integration status');
  }
}

export async function disconnectIntegration(provider: string) {
  try {
    const response = await authDelete(`/integrations/disconnect/${provider}`);
    return response;
  } catch (error) {
    throw new Error(`Failed to disconnect ${provider} integration`);
  }
}

export async function initiateAzureAuth(token: any) {
  try {
    const response = await authPost('/integrations/auth/azure/initiate', {
      token: token
    });
    return response;
  } catch (error) {
    throw new Error('Failed to initiate Azure authentication');
  }
}
