'use server';

import { authGet, authPatch, authPost } from '@/lib/api';
import { revalidatePath } from 'next/cache';
import { handleResponse, type ApiResponse } from '@/lib/response-handler';

export const getElevenLabsAgent = async (agentId: string, mappingId?: number) => {
  const query = mappingId ? `?mappingId=${mappingId}` : '';
  const response = await authGet(`/admin/elevenlabs-agents/${encodeURIComponent(agentId)}${query}`);
  return handleResponse({
    success: !response.error,
    data: response.data?.data || response.data,
    error: response.error ? response.message : undefined,
    message: response.error ? undefined : 'Agent loaded'
  } as ApiResponse<any>, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load agent'
  });
};

export const getElevenLabsAgentOptions = async () => {
  const response = await authGet('/admin/elevenlabs-agents/options');
  return handleResponse({
    success: !response.error,
    data: response.data?.data || response.data,
    error: response.error ? response.message : undefined
  } as ApiResponse<any>, {
    showErrorToast: false
  });
};

export const getElevenLabsAgents = async () => {
  const response = await authGet('/admin/elevenlabs-agents');
  return handleResponse({
    success: !response.error,
    data: response.data?.data || response.data || [],
    error: response.error ? response.message : undefined,
    message: response.error ? undefined : 'Agents loaded'
  } as ApiResponse<any[]>, {
    showErrorToast: false,
    errorToastMessage: 'Failed to load agents'
  }) || [];
};

export const createElevenLabsAgent = async (
  form: Record<string, unknown>,
  mappingId?: number
) => {
  const response = await authPost('/admin/elevenlabs-agents', { form, mappingId });
  const result = handleResponse({
    success: !response.error,
    data: response.data?.data || response.data,
    error: response.error ? response.message : undefined,
    message: response.error ? undefined : 'Agent created'
  } as ApiResponse<any>, {
    showSuccessToast: true,
    successToastMessage: 'Agent created',
    showErrorToast: true,
    errorToastMessage: 'Failed to create agent'
  });

  if (result) {
    revalidatePath('/dashboard/admin/admin-settings/phone-agents');
  }
  return result;
};

export const getElevenLabsVoices = async () => {
  const response = await authGet('/admin/elevenlabs-agents/voices');
  return handleResponse({
    success: !response.error,
    data: response.data?.data || response.data || [],
    error: response.error ? response.message : undefined
  } as ApiResponse<any[]>, {
    showErrorToast: false
  }) || [];
};

export const saveElevenLabsAgent = async (
  agentId: string,
  form: Record<string, unknown>,
  mappingId?: number
) => {
  const response = await authPatch(`/admin/elevenlabs-agents/${encodeURIComponent(agentId)}`, {
    form,
    mappingId
  });
  const result = handleResponse({
    success: !response.error,
    data: response.data?.data || response.data,
    error: response.error ? response.message : undefined,
    message: response.error ? undefined : 'Agent saved'
  } as ApiResponse<any>, {
    showSuccessToast: true,
    successToastMessage: 'Agent saved',
    showErrorToast: true,
    errorToastMessage: 'Failed to save agent'
  });

  if (result) {
    revalidatePath('/dashboard/admin/admin-settings/phone-agents');
  }
  return result;
};
