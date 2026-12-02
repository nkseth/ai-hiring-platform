'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut, authDelete } from '../api';

// Response type for consistent return values
type ActionResponse<T = any> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
};

// Organizations API
export const getOrganizations = async (params: Record<string, any> = {}): Promise<any> => {
  try {
    const queryParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, String(value));
      }
    });
    const queryString = queryParams.toString()
      ? `?${queryParams.toString()}`
      : '';
    const res = await authGet(`/users/my-organizations-list${queryString}`);
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to fetch organizations'
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const getOrganization = async (id: number): Promise<ActionResponse> => {
  try {
    const res = await authGet(`/organizations/${id}`);
    if (res.error) {
      return {
        success: false,
        error: res.message || `Failed to fetch organization ${id}`
      };
    }
    return {
      success: true,
      data: res.data
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const createOrganization = async (orgData: any): Promise<ActionResponse> => {
  try {
    const res = await authPost('/organizations', orgData);
    if (res.error) {
      return {
        success: false,
        error: res.message || 'Failed to create organization'
      };
    }
    revalidatePath('/dashboard');
    return {
      success: true,
      data: res.data,
      message: 'Organization created successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const updateOrganization = async (id: number, orgData: any): Promise<ActionResponse> => {
  try {
    const res = await authPut(`/organizations/${id}`, orgData);
    if (res.error) {
      return {
        success: false,
        error: res.message || `Failed to update organization ${id}`
      };
    }
    revalidatePath('/dashboard/organizations');
    revalidatePath(`/dashboard/organizations/${id}`);
    revalidatePath(`/dashboard/organizations/${id}/view`);
    return {
      success: true,
      data: res.data,
      message: 'Organization updated successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};

export const deleteOrganization = async (id: number): Promise<ActionResponse> => {
  try {
    const res = await authDelete(`/organizations/${id}`);
    if (res.error) {
      return {
        success: false,
        error: res.message || `Failed to delete organization ${id}`
      };
    }
    revalidatePath('/dashboard/organizations');
    return {
      success: true,
      data: res.data,
      message: 'Organization deleted successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    };
  }
};
