'use server';

import { authGet, authPut } from '@/lib/api';

export interface BusinessHours {
  startHour: number;
  endHour: number;
  workingDays: number[];
  holidays: string[];
  customSchedule?: Record<string, string>;
}

export interface TimezoneSettings {
  timezone: string;
  businessHours: BusinessHours;
  countryCode?: string; // Made optional since it's read-only
}

export interface Timezone {
  displayName: string;
  name: string;
  id: string;
}

/**
 * Get available timezones
 */
export async function getTimezones() {
  return await authGet('/admin/timezones');
}

/**
 * Update organization timezone settings
 */
export async function updateOrganizationTimezone(
  settings: TimezoneSettings
) {
  return await authPut('/current-organization/timezone', settings);
}

/**
 * Get current organization timezone settings
 */
export async function getOrganizationTimezone() {
  const response = await authGet('/current-organization/');
  
  // Extract timezone data from the full organization object
  if (response.data) {
    return {
      ...response,
      data: {
        timezone: response.data.timezone,
        businessHours: response.data.businessHours,
        countryCode: response.data.countryCode
      }
    };
  }
  
  return response;
}
