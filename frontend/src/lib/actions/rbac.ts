'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut, authDelete } from '../api';
import {
  handlePaginatedResponse,
  handleFormResponse,
  handleResponse,
  ApiResponse
} from '../response-handler';

export type PermissionService =
  | 'jobs'
  | 'job-request'
  | 'assessments'
  | 'bulk-actions'
  | 'email-templates'
  | 'organization'
  | 'members'
  | 'roles'
  | 'billing'
  | 'hiring-flows';

export type PermissionAction = 'read' | 'write';

export interface Permission {
  id: number;
  service: PermissionService;
  actions: PermissionAction[];
  scope?: 'all' | 'own';
  createdAt: string;
  updatedAt: string;
}

export interface Role {
  id: number;
  name: string;
  description?: string;
  isGlobal: boolean;
  isActive: boolean;
  permissions: Permission[];
  createdAt: string;
  updatedAt: string;
  _count?: {
    userRoles: number;
  };
}

export interface UserRole {
  id: number;
  userId: number;
  roleId: number;
  role: Role;
  assignedAt: string;
}

export interface CreateRoleData {
  name: string;
  description?: string;
  permissions: Array<{
    service: PermissionService;
    actions: PermissionAction[];
    scope?: 'all' | 'own';
  }>;
}

export interface UpdateRoleData extends Partial<CreateRoleData> {
  id: number;
}

export interface CheckAccessData {
  service: PermissionService;
  action: PermissionAction;
}

export interface CheckAccessResponse {
  hasAccess: boolean;
}

// ─── Org-scoped RBAC ────────────────────────────────────────

export const getRoles = async (filters?: {
  page?: number;
  pageSize?: number;
  search?: string;
}) => {
  const { page = 1, pageSize = 10, search } = filters || {};

  const validPage = Math.max(1, page);
  const validPageSize = Math.min(100, Math.max(1, pageSize));

  const params = new URLSearchParams({
    page: validPage.toString(),
    pageSize: validPageSize.toString()
  });

  if (search?.trim()) {
    params.append('search', search.trim());
  }

  const response = await authGet(`/rbac/roles?${params.toString()}`);

  const res = response.data;
  const result = handlePaginatedResponse(
    {
      success: !res.error,
      data: res.error ? [] : res.data,
      pagination: res.error
        ? { total: 0, page: 1, pageSize: 10, totalPages: 0 }
        : res.data?.pagination,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Roles fetched successfully'
    } as ApiResponse<Role[]>,
    {
      showErrorToast: true,
      errorToastMessage: 'Failed to load roles'
    }
  );

  if (result) {
    return {
      success: true,
      data: result.data,
      pagination: result.pagination
    };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to fetch roles',
      data: [],
      pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 }
    };
  }
};

export const getRoleById = async (roleId: number) => {
  const res = await authGet(`/rbac/roles/${roleId}`);

  const result = handleResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Role fetched successfully'
    } as ApiResponse<Role>,
    {
      showErrorToast: true,
      errorToastMessage: 'Failed to fetch role'
    }
  );

  if (result !== null) {
    return { success: true, data: result };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to fetch role'
    };
  }
};

export const createRole = async (roleData: CreateRoleData) => {
  const res = await authPost('/rbac/roles', roleData);

  const result = handleFormResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Role created successfully'
    } as ApiResponse<Role>,
    {
      showSuccessToast: true,
      successToastMessage: 'Role created successfully!',
      errorToastMessage: 'Failed to create role'
    }
  );

  if (result.success) {
    revalidatePath('/dashboard/organization/roles', 'layout');
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to create role',
      errors: result.errors
    };
  }
};

export const updateRole = async (roleData: UpdateRoleData) => {
  const { id, ...data } = roleData;
  const res = await authPut(`/rbac/roles/${id}`, data);

  const result = handleFormResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Role updated successfully'
    } as ApiResponse<Role>,
    {
      showSuccessToast: true,
      successToastMessage: 'Role updated successfully!',
      errorToastMessage: 'Failed to update role'
    }
  );

  if (result.success) {
    revalidatePath('/dashboard/organization/roles', 'layout');
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to update role',
      errors: result.errors
    };
  }
};

export const deleteRole = async (roleId: number) => {
  const res = await authDelete(`/rbac/roles/${roleId}`);

  const result = handleFormResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Role deleted successfully'
    } as ApiResponse,
    {
      showSuccessToast: true,
      successToastMessage: 'Role deleted successfully!',
      errorToastMessage: 'Failed to delete role'
    }
  );

  if (result.success) {
    revalidatePath('/dashboard/organization/roles', 'layout');
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to delete role'
    };
  }
};

export const getUserRoles = async (userId: number) => {
  const res = await authGet(`/rbac/users/${userId}/roles`);

  const result = handleResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'User roles fetched successfully'
    } as ApiResponse<UserRole[]>,
    {
      showErrorToast: true,
      errorToastMessage: 'Failed to fetch user roles'
    }
  );

  if (result !== null) {
    return { success: true, data: result };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to fetch user roles',
      data: []
    };
  }
};

export const assignRoleToUser = async (userId: number, roleId: number) => {
  const res = await authPost(`/rbac/users/${userId}/roles`, { roleId });

  const result = handleFormResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Role assigned successfully'
    } as ApiResponse<UserRole>,
    {
      showSuccessToast: true,
      successToastMessage: 'Role assigned successfully!',
      errorToastMessage: 'Failed to assign role'
    }
  );

  if (result.success) {
    revalidatePath('/dashboard/organization/members', 'layout');
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to assign role'
    };
  }
};

export const removeRoleFromUser = async (userId: number, roleId: number) => {
  const res = await authDelete(`/rbac/users/${userId}/roles/${roleId}`);

  const result = handleFormResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Role removed successfully'
    } as ApiResponse,
    {
      showSuccessToast: true,
      successToastMessage: 'Role removed successfully!',
      errorToastMessage: 'Failed to remove role'
    }
  );

  if (result.success) {
    revalidatePath('/dashboard/organization/members', 'layout');
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to remove role'
    };
  }
};

export const getCurrentUserPermissions = async () => {
  const response = await authGet('/rbac/permissions');

  if (response.error) {
    return {
      success: false,
      error: response.message || 'Failed to fetch permissions',
      data: [] as Permission[]
    };
  }

  // response.data is the backend body: { success, data: [...permissions], message }
  const backendBody = response.data;
  const permissions = backendBody?.data;

  if (Array.isArray(permissions)) {
    return { success: true, data: permissions as Permission[] };
  }

  // Fallback: maybe the data itself is the array (in case response format changes)
  if (Array.isArray(backendBody)) {
    return { success: true, data: backendBody as Permission[] };
  }

  return {
    success: false,
    error: 'Invalid permissions response format',
    data: [] as Permission[]
  };
};

export const checkAccess = async (data: CheckAccessData) => {
  const res = await authPost('/rbac/check-access', data);

  const result = handleResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Access check completed'
    } as ApiResponse<CheckAccessResponse>,
    {
      showErrorToast: true,
      errorToastMessage: 'Failed to check access'
    }
  );

  if (result !== null) {
    return { success: true, data: result };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to check access'
    };
  }
};

// ─── Admin (global) RBAC ────────────────────────────────────

export const getGlobalRoles = async () => {
  const response = await authGet('/admin/rbac/roles');

  const res = response.data;
  const result = handleResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Global roles fetched successfully'
    } as ApiResponse<Role[]>,
    {
      showErrorToast: true,
      errorToastMessage: 'Failed to load global roles'
    }
  );

  if (result !== null) {
    return { success: true, data: result };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to fetch global roles',
      data: []
    };
  }
};

export const createGlobalRole = async (roleData: CreateRoleData) => {
  const res = await authPost('/admin/rbac/roles', roleData);

  const result = handleFormResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Global role created successfully'
    } as ApiResponse<Role>,
    {
      showSuccessToast: true,
      successToastMessage: 'Global role created successfully!',
      errorToastMessage: 'Failed to create global role'
    }
  );

  if (result.success) {
    revalidatePath('/dashboard/admin/roles');
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to create global role',
      errors: result.errors
    };
  }
};

export const updateGlobalRole = async (roleData: UpdateRoleData) => {
  const { id, ...data } = roleData;
  const res = await authPut(`/admin/rbac/roles/${id}`, data);

  const result = handleFormResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Global role updated successfully'
    } as ApiResponse<Role>,
    {
      showSuccessToast: true,
      successToastMessage: 'Global role updated successfully!',
      errorToastMessage: 'Failed to update global role'
    }
  );

  if (result.success) {
    revalidatePath('/dashboard/admin/roles');
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to update global role',
      errors: result.errors
    };
  }
};

export const deleteGlobalRole = async (roleId: number) => {
  const res = await authDelete(`/admin/rbac/roles/${roleId}`);

  const result = handleFormResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Global role deleted successfully'
    } as ApiResponse,
    {
      showSuccessToast: true,
      successToastMessage: 'Global role deleted successfully!',
      errorToastMessage: 'Failed to delete global role'
    }
  );

  if (result.success) {
    revalidatePath('/dashboard/admin/roles');
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to delete global role'
    };
  }
};

export const seedGlobalRoles = async () => {
  const res = await authPost('/admin/rbac/roles/seed', {});

  const result = handleFormResponse(
    {
      success: !res.error,
      data: res.data,
      error: res.error ? res.message : undefined,
      message: res.error ? undefined : 'Default roles seeded successfully'
    } as ApiResponse<Role[]>,
    {
      showSuccessToast: true,
      successToastMessage: 'Default roles seeded successfully!',
      errorToastMessage: 'Failed to seed default roles'
    }
  );

  if (result.success) {
    revalidatePath('/dashboard/admin/roles');
    return { success: true, data: result.data };
  } else {
    return {
      success: false,
      error: res.message || 'Failed to seed default roles'
    };
  }
};
