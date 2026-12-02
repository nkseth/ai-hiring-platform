'use server';

import { auth } from '@/auth';
import { authGet, authPost, authPostFormData } from '../api';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

// Error response type
type ErrorResponse = {
  error: true;
  message: string;
};

export async function getRequiredDocs(): Promise<any | ErrorResponse> {
  const res = await authGet('/current-organization/required-documents');
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to fetch required documents'
    };
  }
  return res.data;
}

export async function getVerificationStatus(): Promise<any | ErrorResponse> {
  const res = await authGet('/current-organization/verification-status');
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to fetch verification status'
    };
  }
  return res.data;
}export async function createOrgVerifyRequest(data: any): Promise<any | ErrorResponse> {
  const res = await authPost('/current-organization/verify-request', data);
  if (res.error) {
    return {
      error: true,
      message: res.message || 'Failed to create verification request'
    };
  }
  return res.data;
}

export const uploadVerificationDocs = async (
  file: File,
  documentId: number
) => {
  try {
    // Create FormData to match backend expectations
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', file.name);
    formData.append('size', file.size.toString());

    const res = await authPostFormData(
      `/current-organization/upload-file/${documentId}`,
      formData
    );

    return res;
    
  } catch (error: any) {
    return {
      error: true,
      message: error.message || 'Failed to upload verification documents'
    };
  }
};
