/**
 * Email Settings Service
 * 
 * Manages per-organization email category enable/disable settings.
 * 
 * Fallback chain:
 *  1. User-selected specific template (templateId) → always used
 *  2. Org emailSettings.enabledCategories → respected if configured
 *  3. emailSettings is null (default) → ALL categories enabled (backward compatible)
 *  4. authentication & billing categories → ALWAYS enabled, cannot be disabled
 */

import prisma from '../../lib/prisma.js';
import {
  EMAIL_TEMPLATE_CATEGORIES,
  ALWAYS_ENABLED_CATEGORIES,
  EMAIL_TEMPLATE_CATEGORY_LABELS,
  EMAIL_CATEGORY_DESCRIPTIONS,
  CATEGORY_VARIABLES,
  EMAIL_CATEGORY_TYPES,
  EMAIL_TYPE_CATEGORY_MAP,
  EMAIL_TYPE_LABELS
} from './emailTemplateCategories.js';
import { getLogger } from '../logging/logger.js';

const logger = getLogger('communication', 'emailSettings');

const ALL_CATEGORIES = Object.values(EMAIL_TEMPLATE_CATEGORIES);

/**
 * Get email settings for an organization.
 * Returns all categories as enabled when emailSettings is null (backward compatible).
 */
export async function getEmailSettings(organizationId) {
  if (!organizationId) {
    return {
      enabledCategories: [...ALWAYS_ENABLED_CATEGORIES],
      alwaysEnabledCategories: ALWAYS_ENABLED_CATEGORIES,
      disabledEmailTypes: []
    };
  }

  const org = await prisma.organizations.findUnique({
    where: { id: organizationId },
    select: { emailSettings: true }
  });

  if (!org) {
    logger.warn(`[EMAIL_SETTINGS] Organization ${organizationId} not found, returning only always-enabled`);
    return {
      enabledCategories: [...ALWAYS_ENABLED_CATEGORIES],
      alwaysEnabledCategories: ALWAYS_ENABLED_CATEGORIES,
      disabledEmailTypes: []
    };
  }

  // null emailSettings = not yet configured → ALL categories enabled by default
  // This is consistent with isCategoryEnabled() which returns true for all
  // categories when emailSettings is null. Once admin configures settings,
  // only the explicitly enabled categories (+ always-enabled) apply.
  if (!org.emailSettings || !org.emailSettings.enabledCategories) {
    return {
      enabledCategories: [...ALL_CATEGORIES],
      alwaysEnabledCategories: ALWAYS_ENABLED_CATEGORIES,
      disabledEmailTypes: org.emailSettings?.disabledEmailTypes || []
    };
  }

  // Merge always-enabled categories into the enabled list
  const enabledSet = new Set([
    ...org.emailSettings.enabledCategories,
    ...ALWAYS_ENABLED_CATEGORIES
  ]);

  return {
    enabledCategories: [...enabledSet].filter(c => ALL_CATEGORIES.includes(c)),
    alwaysEnabledCategories: ALWAYS_ENABLED_CATEGORIES,
    disabledEmailTypes: org.emailSettings.disabledEmailTypes || []
  };
}

/**
 * Update email settings for an organization.
 * Always-enabled categories are automatically merged.
 */
export async function updateEmailSettings(organizationId, settings) {
  if (!organizationId) {
    throw new Error('organizationId is required');
  }

  const { enabledCategories, disabledEmailTypes } = settings;

  if (!Array.isArray(enabledCategories)) {
    throw new Error('enabledCategories must be an array');
  }

  // Validate all provided categories are valid
  const invalidCategories = enabledCategories.filter(c => !ALL_CATEGORIES.includes(c));
  if (invalidCategories.length > 0) {
    throw new Error(`Invalid categories: ${invalidCategories.join(', ')}`);
  }

  // Validate email types if provided
  const validEmailTypes = Object.keys(EMAIL_TYPE_CATEGORY_MAP);
  if (disabledEmailTypes && Array.isArray(disabledEmailTypes)) {
    const invalidTypes = disabledEmailTypes.filter(t => !validEmailTypes.includes(t));
    if (invalidTypes.length > 0) {
      throw new Error(`Invalid email types: ${invalidTypes.join(', ')}`);
    }
  }

  // Always merge in always-enabled categories
  const finalCategories = [...new Set([
    ...enabledCategories,
    ...ALWAYS_ENABLED_CATEGORIES
  ])].filter(c => ALL_CATEGORIES.includes(c));

  const finalDisabledTypes = Array.isArray(disabledEmailTypes) ? disabledEmailTypes : [];

  const updated = await prisma.organizations.update({
    where: { id: organizationId },
    data: {
      emailSettings: {
        enabledCategories: finalCategories,
        disabledEmailTypes: finalDisabledTypes
      }
    },
    select: { emailSettings: true }
  });

  logger.info(`[EMAIL_SETTINGS] Updated email settings for org ${organizationId}: ${finalCategories.length} categories enabled, ${finalDisabledTypes.length} email types disabled`);

  return {
    enabledCategories: finalCategories,
    alwaysEnabledCategories: ALWAYS_ENABLED_CATEGORIES,
    disabledEmailTypes: finalDisabledTypes
  };
}

/**
 * Check if an email category is enabled for an organization.
 * 
 * - Always-enabled categories (authentication, billing) return true regardless
 * - null emailSettings = all categories enabled (backward compatible)
 * - Otherwise checks the enabledCategories array
 */
export async function isCategoryEnabled(organizationId, category) {
  // Always-enabled categories can never be disabled
  if (ALWAYS_ENABLED_CATEGORIES.includes(category)) {
    return true;
  }

  // No org context = allow (legacy callers)
  if (!organizationId) {
    return true;
  }

  const org = await prisma.organizations.findUnique({
    where: { id: organizationId },
    select: { emailSettings: true }
  });

  // Org not found or no settings configured → ALL categories enabled by default.
  // The opt-in restriction only applies when an admin has explicitly configured
  // their email settings. This prevents silently dropping emails for orgs that
  // haven't visited the email settings page yet.
  if (!org || !org.emailSettings || !org.emailSettings.enabledCategories) {
    return true;
  }

  return org.emailSettings.enabledCategories.includes(category);
}

/**
 * Check if a specific email type is enabled for an organization.
 *
 * - First checks if the parent category is enabled
 * - Then checks if this specific email type is in the disabledEmailTypes list
 * - Always-enabled category types cannot be disabled at the type level
 */
export async function isEmailTypeEnabled(organizationId, emailType) {
  const category = EMAIL_TYPE_CATEGORY_MAP[emailType];

  // Unknown email type — allow (don't block unknown types)
  if (!category) {
    return true;
  }

  // Always-enabled categories: types within them cannot be disabled
  if (ALWAYS_ENABLED_CATEGORIES.includes(category)) {
    return true;
  }

  // Check category-level first
  const categoryEnabled = await isCategoryEnabled(organizationId, category);
  if (!categoryEnabled) {
    return false;
  }

  // No org context = allow
  if (!organizationId) {
    return true;
  }

  const org = await prisma.organizations.findUnique({
    where: { id: organizationId },
    select: { emailSettings: true }
  });

  if (!org || !org.emailSettings || !Array.isArray(org.emailSettings.disabledEmailTypes)) {
    return true;
  }

  return !org.emailSettings.disabledEmailTypes.includes(emailType);
}

/**
 * Get list of enabled categories for an organization.
 */
export async function getEnabledCategories(organizationId) {
  const settings = await getEmailSettings(organizationId);
  return settings.enabledCategories;
}

/**
 * Get full category metadata — labels, descriptions, email types, and variables.
 * Used by frontend to render category selection UI.
 */
export function getCategoryMetadata() {
  return ALL_CATEGORIES.map(category => ({
    key: category,
    label: EMAIL_TEMPLATE_CATEGORY_LABELS[category] || category,
    description: EMAIL_CATEGORY_DESCRIPTIONS[category] || '',
    emailTypes: (EMAIL_CATEGORY_TYPES[category] || []).map(type => ({
      key: type,
      label: EMAIL_TYPE_LABELS[type] || type
    })),
    variables: CATEGORY_VARIABLES[category] || [],
    alwaysEnabled: ALWAYS_ENABLED_CATEGORIES.includes(category)
  }));
}

export default {
  getEmailSettings,
  updateEmailSettings,
  isCategoryEnabled,
  isEmailTypeEnabled,
  getEnabledCategories,
  getCategoryMetadata
};
