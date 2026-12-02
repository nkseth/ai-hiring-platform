'use server';

import { auth } from '@/auth';
import { authGet, authPost, authPostFormData, authPut } from '../api';
import { revalidatePath } from 'next/cache';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export async function getUserOrganizations() {
  const res = await authGet('/users/my-organizations');
  if (res.error) {
    return {
      error: true,
      message: `Failed to fetch user organizations: ${res.message}`
    };
  }
  return res.data;
}

export async function getCurrentOrganization() {
  const res = await authGet('/current-organization');
  if (res.error) {
    return {
      error: true,
      message: `Failed to fetch current organization: ${res.message}`
    };
  }
  return res.data;
}

export async function createUserOrganization(data: any) {
  const res = await authPost('/users/create-organization', data);
  if (res.error) {
    return {
      error: true,
      message: `Failed to create user organization: ${res.message}`
    };
  }
  return res.data;
}

export async function updateCurrentOrganization(data: any) {
  const res = await authPut('/current-organization', data);
  if (res.error) {
    return {
      error: true,
      message: `Failed to update current organization: ${res.message}`
    };
  }
  return res.data;
}

export async function verifyOrganization(data: any) {
  const res = await authPost(
    '/users/current-organization/verify-request',
    data
  );
  if (res.error) {
    return {
      error: true,
      message: `Failed to verify organization: ${res.message}`
    };
  }
  return res.data;
}

export async function changeOrganization(organizationId: number) {
  const res = await authPost('/users/change-organization', {
    organizationId
  });
  if (res.error) {
    return {
      success: false,
      error: res.message || 'Failed to change organization'
    };
  }
  revalidatePath('/dashboard/verification-required');
  return {
    success: true,
    data: res.data
  };
}

export const uploadVerificationDocs = async (formData: FormData) => {
  try {
    const session = await auth();
    const res = await fetch(
      `${API_BASE_URL}/current-organization/upload-file/attachment`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session?.accessToken}`
        },
        body: formData
      }
    );
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      return {
        error: true,
        message: errorData.message || `API error: ${res.status}`
      };
    }
    return res.json();
  } catch (error: any) {
    return {
      error: true,
      message: error.message || 'Failed to upload verification documents'
    };
  }
};

//update organization logo

export const updateOrganizationLogo = async (
  organizationId: string,
  formData: FormData
): Promise<any> => {
  try {
    const res = await authPostFormData(
      `/organizations/${organizationId}/logo`,
      formData
    );
    
    if (res.error) {
      return {
        error: true,
        message: res.message || 'Failed to upload organization logo'
      };
    }
    
    return {
      error: false,
      data: res.data
    };
  } catch (error) {
    return {
      error: true,
      message: error instanceof Error ? error.message : 'Logo upload failed'
    };
  }
};

// Get file access for organization logo
export const getFileAccess = async (filename: string) => {
  const res = await authGet(
    `/common/file-access?file-name=${encodeURIComponent(filename)}`
  );
  if (res.error) {
    return {
      error: true,
      message: `Failed to fetch file access: ${res.message}`
    };
  }
  return {
    error: false,
    data: res.data
  };
};