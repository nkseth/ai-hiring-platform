'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut, authDelete } from '../api';
import { parseTimestampRangeToParams } from '../format';
import { handlePaginatedResponse, handleFormResponse, handleResponse, ApiResponse } from '../response-handler';

// Members API
export const getMembers = async (filters: {
  page?: number;
  pageSize?: number;
  search?: string;
  permission?: string;
  role?: string;
  sortBy?: string;
  sortOrder?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
  createdAt?: string;
}) => {
  const {
    page = 1,
    pageSize = 10,
    search,
    permission,
    role,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    createdAtFrom,
    createdAtTo,
    createdAt
  } = filters;

  const validPage = Math.max(1, page);
  const validPageSize = Math.min(100, Math.max(1, pageSize));

  const params = new URLSearchParams({
    page: validPage.toString(),
    pageSize: validPageSize.toString(),
    sortBy,
    sortOrder
  });

  if (search?.trim()) {
    params.append('search', search.trim());
  }

  if (permission && ['true', 'false'].includes(permission)) {
    params.append('permission', permission);
  }

  if (role?.trim()) {
    params.append('role', role.trim());
  }

  if (createdAtFrom?.trim()) {
    params.append('createdAtFrom', createdAtFrom.trim());
  }

  if (createdAtTo?.trim()) {
    params.append('createdAtTo', createdAtTo.trim());
  }

  if (!createdAtFrom && !createdAtTo && createdAt?.includes(',')) {
    const rangeParams = parseTimestampRangeToParams(
      createdAt,
      'createdAtFrom',
      'createdAtTo'
    );
    for (const [key, value] of Object.entries(rangeParams)) {
      params.append(key, value);
    }
  }

  const response = await authGet(`/members?${params.toString()}`);
  
    const res  = response.data
  // Transform response to standard format and handle with pagination
  const result = handlePaginatedResponse({
    success: !res.error,
    data: res.error ? [] : res.data,
    pagination: res.error ? { total: 0, page: 1, pageSize: 10, totalPages: 0 } : res.pagination,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Members fetched successfully'
  } as ApiResponse<any[]>, {
    showErrorToast: true,
    errorToastMessage: 'Failed to load members'
  });

  // Return consistent response format for fetch API
  if (result) {
    return {
      success: true,
      data: result.data,
      pagination: result.pagination
    };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to fetch members',
      data: [],
      pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 }
    };
  }
};

export const updateMemberPermission = async (
  userId: number,
  permission: boolean
) => {
  const res = await authPut(`/members/${userId}/permission`, { permission });
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Member permission updated successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Member permission updated successfully!',
    errorToastMessage: 'Failed to update member permission'
  });

  if (result.success) {
    revalidatePath('/dashboard/organization/members', 'layout');
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to update member permission' };
  }
};

export const changeMaintainer = async (userId: number) => {
  const res = await authPut(`/members/change-maintainer/${userId}`, undefined);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Maintainer changed successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Maintainer changed successfully!',
    errorToastMessage: 'Failed to change maintainer'
  });

  if (result.success) {
    revalidatePath('/dashboard/organization/members', 'layout');
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to change maintainer' };
  }
};

export const deleteMember = async (userId: number) => {
  const res = await authDelete(`/members/${userId}`);
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Member deleted successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Member deleted successfully!',
    errorToastMessage: 'Failed to delete member'
  });

  if (result.success) {
    revalidatePath('/dashboard/organization/members', 'layout');
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to delete member' };
  }
};

export const inviteMember = async (email: string, roleId?: number) => {
  const res = await authPost('/current-organization/create-join-invite', {
    email,
    ...(roleId && { roleId }),
  });
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Invitation sent successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Invitation sent successfully!',
    errorToastMessage: 'Failed to send invitation'
  });

  if (result.success) {
    revalidatePath('/dashboard/organization/members', 'layout');
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to invite member' };
  }
};

export const getJoinRequest = async (token: string) => {
  const res = await authGet(`/current-organization/join-invite/${token}`);
  
  const result = handleResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Join request fetched successfully'
  } as ApiResponse, {
    showErrorToast: true,
    errorToastMessage: 'Failed to fetch join request'
  });

  // Return consistent response format for fetch API
  if (result !== null) {
    return { success: true, data: result };
  } else {
    return { success: false, error: res.message || 'Failed to fetch join request' };
  }
};

export const respondToJoinRequest = async (
  token: string,
  answer: 'YES' | 'NO'
) => {
  const res = await authPost('/current-organization/join-invite/accept', {
    token,
    answer
  });
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : `Join request ${answer.toLowerCase() === 'yes' ? 'accepted' : 'rejected'} successfully`
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: `Join request ${answer.toLowerCase() === 'yes' ? 'accepted' : 'rejected'} successfully!`,
    errorToastMessage: 'Failed to respond to join request'
  });

  if (result.success) {
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to respond to join request' };
  }
};

// Invite API
export const getInvites = async (filters: {
  page?: number;
  pageSize?: number;
  status?: string;
  search?: string;
  createdAt?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
}) => {
  const {
    page = 1,
    pageSize = 10,
    status = 'PENDING',
    search,
    createdAt,
    createdAtFrom,
    createdAtTo
  } = filters;

  const validPage = Math.max(1, page);
  const validPageSize = Math.min(100, Math.max(1, pageSize));

  const params = new URLSearchParams({
    page: validPage.toString(),
    pageSize: validPageSize.toString(),
    status
  });

  if (search?.trim()) {
    params.append('search', search.trim());
  }

  if (createdAtFrom?.trim()) {
    params.append('createdAtFrom', createdAtFrom.trim());
  }

  if (createdAtTo?.trim()) {
    params.append('createdAtTo', createdAtTo.trim());
  }

  if (!createdAtFrom && !createdAtTo && createdAt?.includes(',')) {
    const rangeParams = parseTimestampRangeToParams(
      createdAt,
      'createdAtFrom',
      'createdAtTo'
    );
    for (const [key, value] of Object.entries(rangeParams)) {
      params.append(key, value);
    }
  }

  const res = await authGet(
    `/current-organization/join-invites?${params.toString()}`
  );
  
  // Transform response to standard format and handle with pagination
  const result = handlePaginatedResponse({
    success: !res.error,
    data: res.error ? [] : res.data?.data || [],
    pagination: res.error ? { total: 0, page: 1, pageSize: 10, totalPages: 0 } : res.data?.pagination,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Invites fetched successfully'
  } as ApiResponse<any[]>, {
    showErrorToast: true,
    errorToastMessage: 'Failed to fetch invites'
  });

  // Return consistent response format for fetch API
  if (result) {
    return {
      success: true,
      data: result.data,
      pagination: result.pagination
    };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to fetch invites',
      data: [],
      pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 }
    };
  }
};

export const updateInviteStatus = async (userId: number, status: string) => {
  const res = await authPut(
    `/current-organization/join-invite/${userId}/status`,
    { status }
  );
  
  const result = handleFormResponse({
    success: !res.error,
    data: res.data,
    error: res.error ? res.message : undefined,
    message: res.error ? undefined : 'Invite status updated successfully'
  } as ApiResponse, {
    showSuccessToast: true,
    successToastMessage: 'Invite status updated successfully!',
    errorToastMessage: 'Failed to update invite status'
  });

  if (result.success) {
    revalidatePath('/[locale]/dashboard/organization/members', 'page');
    revalidatePath('/[locale]/dashboard/organization/invites', 'page');
    return { success: true, data: result.data };
  } else {
    return { success: false, error: res.message || 'Failed to update invite status' };
  }
};
