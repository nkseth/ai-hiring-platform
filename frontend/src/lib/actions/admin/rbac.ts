'use server';

import { authGet, authPost, authPut, authDelete } from '@/lib/api';
import { revalidatePath } from 'next/cache';
import { handlePaginatedResponse, type ApiResponse } from '@/lib/response-handler';
import type { PermissionService, PermissionAction, Role } from '@/lib/actions/rbac';

export type { PermissionService, PermissionAction, Role };

export const getAdminRoles = async () => {
  const response = await authGet('/admin/rbac/roles');
  const res = response.data;
  const roles: Role[] = res?.success && Array.isArray(res?.data) ? res.data : [];
  return handlePaginatedResponse(
    {
      success: res?.success ?? false,
      data: roles,
      pagination: {
        total: roles.length,
        page: 1,
        pageSize: roles.length,
        totalPages: roles.length > 0 ? 1 : 0,
      },
      error: !res?.success ? (res?.message || 'Failed to load roles') : undefined,
    } as ApiResponse<Role[]>,
    { showErrorToast: true, errorToastMessage: 'Failed to load global roles' }
  );
};

export const createAdminRole = async (data: {
  name: string;
  description?: string;
  permissions: Array<{
    service: PermissionService;
    actions: PermissionAction[];
    scope?: 'all' | 'own';
  }>;
}) => {
  const res = await authPost('/admin/rbac/roles', data);
  if (res.error) throw new Error(res.message || 'Failed to create global role');
  revalidatePath('/dashboard/admin/roles');
  return res.data;
};

export const updateAdminRole = async (data: {
  id: number;
  name?: string;
  description?: string;
  isActive?: boolean;
  permissions?: Array<{
    service: PermissionService;
    actions: PermissionAction[];
    scope?: 'all' | 'own';
  }>;
}) => {
  const { id, ...body } = data;
  const res = await authPut(`/admin/rbac/roles/${id}`, body);
  if (res.error) throw new Error(res.message || 'Failed to update global role');
  revalidatePath('/dashboard/admin/roles');
  return res.data;
};

export const deleteAdminRole = async (id: number) => {
  const res = await authDelete(`/admin/rbac/roles/${id}`);
  if (res.error) throw new Error(res.message || 'Failed to delete global role');
  revalidatePath('/dashboard/admin/roles');
  return { success: true };
};
