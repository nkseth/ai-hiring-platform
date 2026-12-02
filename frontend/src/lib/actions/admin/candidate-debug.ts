'use server';

import { authGet, authPost } from '@/lib/api';
import { handleResponse, type ApiResponse } from '@/lib/response-handler';

export const searchCandidates = async (email: string) => {
  const res = await authPost('/admin/candidates/search', { email });
  return {
    success: !res.error,
    data: res.data?.data ?? res.data ?? [],
    error: res.error ? res.message : undefined
  };
};

export const getCandidateDebugState = async (id: number) => {
  const res = await authGet(`/admin/candidates/${id}/debug`);
  return handleResponse(
    {
      success: !res.error,
      data: res.data?.data ?? res.data,
      error: res.error ? res.message : undefined
    } as ApiResponse,
    {
      showErrorToast: false,
      errorToastMessage: `Failed to fetch candidate debug state ${id}`
    }
  );
};
