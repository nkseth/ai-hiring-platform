'use server';

import { revalidatePath } from 'next/cache';
import { authGet, authPost, authPut, authDelete } from '../api';

// Jobs API
export const getHiringFlow = async (
  page = 1,
  pageSize = 10,
  search?: string,
  sortBy?: string,
  sortOrder?: string
) => {
  const params = new URLSearchParams({
    page: page.toString(),
    pageSize: pageSize.toString(),
    ...(search && { search }),
    ...(sortBy && { sortBy }),
    ...(sortOrder && { sortOrder })
  });
  const res = await authGet(
    `/current-organization/hiring-flow?${params.toString()}`
  );
  if (res.error) {
    return null;
  }
  return res.data;
};

export const createHiringFlow = async (data: any) => {
  const res = await authPost('/current-organization/hiring-flow', data);
  if (res.error) {
    throw new Error(`Failed to create hiring flow: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data;
};

export const updateHiringFlow = async (id: number, data: any) => {
  const res = await authPut(`/current-organization/hiring-flow/${id}`, data);
  if (res.error) {
    throw new Error(`Failed to update hiring flow ${id}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data;
};

export const deleteHiringFlow = async (id: number) => {
  const res = await authDelete(`/current-organization/hiring-flow/${id}`);
  if (res.error) {
    throw new Error(`Failed to delete hiring flow ${id}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data || { success: true };
};

//Hiring Flow Levels
export const getHiringFlowLevels = async (stageId: number) => {
  const res = await authGet(
    `/current-organization/hiring-flow/stage/${stageId}/levels`
  );
  if (res.error) {
    throw new Error(`Failed to fetch hiring flow levels for stage ${stageId}: ${res.message}`);
  }
  return res.data;
};

export const createHiringFlowLevel = async (stageId: number, data: any) => {
  const res = await authPost(
    `/current-organization/hiring-flow/stage/${stageId}/level`,
    data
  );
  if (res.error) {
    throw new Error(`Failed to create hiring flow level for stage ${stageId}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data;
};

export const updateHiringFlowLevel = async (levelId: number, data: any) => {
  const res = await authPut(
    `/current-organization/hiring-flow/level/${levelId}`,
    data
  );
  if (res.error) {
    throw new Error(`Failed to update hiring flow level ${levelId}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data;
};

export const deleteHiringFlowLevel = async (levelId: number) => {
  const res = await authDelete(
    `/current-organization/hiring-flow/level/${levelId}`
  );
  if (res.error) {
    throw new Error(`Failed to delete hiring flow level ${levelId}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data || { success: true };
};

//Hiring Flow Stages
export const getHiringFlowStages = async (flowId: number) => {
  const res = await authGet(`/current-organization/hiring-flow/${flowId}/stages`);
  // if (res.error) {
  //   throw new Error(`Failed to fetch hiring flow stages for flow ${flowId}: ${res.message}`);
  // }
  return res.data;
};

export const createHiringFlowStage = async (flowId: number, data: any) => {
  const res = await authPost(
    `/current-organization/hiring-flow/${flowId}/stage`,
    data
  );
  if (res.error) {
    throw new Error(`Failed to create hiring flow stage for flow ${flowId}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data;
};

export const updateHiringFlowStage = async (stageId: number, data: any) => {
  const res = await authPut(
    `/current-organization/hiring-flow/stage/${stageId}`,
    data
  );
  if (res.error) {
    throw new Error(`Failed to update hiring flow stage ${stageId}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data;
};

export const deleteHiringFlowStage = async (stageId: number) => {
  const res = await authDelete(
    `/current-organization/hiring-flow/stage/${stageId}`
  );
  if (res.error) {
    throw new Error(`Failed to delete hiring flow stage ${stageId}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data || { success: true };
};

export const hiringFlowStagesReorder = async (flowId: number, data: any) => {
  const res = await authPost(
    `/current-organization/hiring-flow/${flowId}/reorder-stages`,
    data
  );
  if (res.error) {
    throw new Error(`Failed to reorder hiring flow stages for flow ${flowId}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data;
};

export const hiringFlowlevelsReorder = async (stageId: number, data: any) => {
  const res = await authPost(
    `/api/current-organization/hiring-flow/stage/${stageId}/reorder-levels`,
    data
  );
  if (res.error) {
    throw new Error(`Failed to reorder hiring flow levels for stage ${stageId}: ${res.message}`);
  }
  revalidatePath('/dashboard/hiring-flow');
  return res.data;
};
