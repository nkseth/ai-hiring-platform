'use server';

import { authPut } from '@/lib/api';
import { revalidatePath } from 'next/cache';

export interface Settings {
  id: number;
  quote: string;
  quotedBy: string;
  terms: string;
  termsUpdatedAt: Date;
  privacy: string;
  privacyUpdatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateSettingsData {
  quote?: string;
  quotedBy?: string;
  terms?: string;
  privacy?: string;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

// Get Settings
export const getSettings = async (): Promise<{
  data?: Settings;
  error?: string;
}> => {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/settings`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      // Public settings should not block the page if the backend is slow.
      signal: AbortSignal.timeout(5000)
    });

    if (!res.ok) return { error: `HTTP error ${res.status}` };

    return { data: await res.json() };
  } catch (err) {
    return {
      error: `Failed to fetch settings: ${err instanceof Error ? err.message : 'Unknown error'}`
    };
  }
};

// Update Settings (Full or Partial)
export const updateSettings = async (data: UpdateSettingsData) => {
  try {
    const res = await authPut('/admin/settings', data);
    if (res.error) {
      return { error: `Failed to update settings: ${res.message}` };
    }
    revalidatePath('/admin/settings');
    return { data: res.data };
  } catch (err) {
    return {
      error: `Failed to update settings: ${err instanceof Error ? err.message : 'Unknown error'}`
    };
  }
};
