'use client';

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu
} from '@/components/ui/sidebar';
import { Icons } from '@/components/icons';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useTranslation } from '@/components/providers/i18n-provider';
import { SidebarNavLink } from './sidebar-nav-link';
import { SidebarCollapsibleNav } from './sidebar-collapsible-nav';
import { SidebarSubNavLink } from './sidebar-sub-nav-link';
import { VerificationBadge } from './verification-badge';
import { usePermissions } from '@/hooks/use-permissions';
import type { Organization } from '@/types';

interface OrganizationGroupProps {
  disabled?: boolean;
  activeTenant: Organization | null;
}

export function OrganizationGroup({
  disabled,
  activeTenant
}: OrganizationGroupProps) {
  const localeRouter = useLocaleRouter();
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();

  const canViewOrg = hasPermission('organization', 'read');
  const canWriteOrg = hasPermission('organization', 'write');
  const canViewMembers = hasPermission('members', 'read');
  const canViewRoles = hasPermission('roles', 'read');
  const canViewBilling = hasPermission('billing', 'read');
  const canViewEmailTemplates = hasPermission('email-templates', 'read');

  const organizationLabel = (
    <span className='flex items-center gap-1'>
      {t('sidebar.organization')}
      <VerificationBadge verified={activeTenant?.verified} />
    </span>
  );

  // Show expanded org collapsible if user has access to any sub-section
  const showExpandedOrg = canViewOrg || canViewMembers || canViewRoles || canViewEmailTemplates;

  const hasAnyItem = showExpandedOrg || canViewBilling;
  if (!hasAnyItem) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{t('sidebar.organization')}</SidebarGroupLabel>
      <SidebarMenu>
        {showExpandedOrg ? (
          <SidebarCollapsibleNav
            defaultOpen={localeRouter.includes('/dashboard/organization')}
            tooltip={t('sidebar.organization')}
            isActive={localeRouter.includes('/dashboard/organization')}
            icon={<Icons.organization />}
            label={organizationLabel}
            disabled={disabled}
            firstHref='/dashboard/organization/details'
          >
            {canViewOrg && (
              <SidebarSubNavLink
                href='/dashboard/organization/details'
                label={t('sidebar.details')}
                isActive={localeRouter.isActive('/dashboard/organization/details')}
                disabled={disabled}
                icon={<Icons.file />}
              />
            )}
            {canViewMembers && (
              <SidebarSubNavLink
                href='/dashboard/organization/members'
                label={t('sidebar.members')}
                isActive={localeRouter.isActive('/dashboard/organization/members')}
                disabled={disabled}
                icon={<Icons.users />}
              />
            )}
            {canViewMembers && (
              <SidebarSubNavLink
                href='/dashboard/organization/invites'
                label={t('sidebar.invites')}
                isActive={localeRouter.isActive('/dashboard/organization/invites')}
                disabled={disabled}
                icon={<Icons.mail />}
              />
            )}
            {canViewRoles && (
              <SidebarSubNavLink
                href='/dashboard/organization/roles'
                label={t('sidebar.roles')}
                isActive={localeRouter.isActive('/dashboard/organization/roles')}
                disabled={disabled}
                icon={<Icons.settings />}
              />
            )}
            {canViewEmailTemplates && (
              <SidebarSubNavLink
                href='/dashboard/email-templates'
                label={t('sidebar.emailTemplates') || 'Email Templates'}
                isActive={localeRouter.isActive('/dashboard/email-templates')}
                disabled={disabled}
                icon={<Icons.mail />}
              />
            )}
          </SidebarCollapsibleNav>
        ) : null}

        {/* Billing */}
        {canViewBilling && (
          <SidebarCollapsibleNav
            defaultOpen={localeRouter.includes('/dashboard/billing')}
            tooltip={t('sidebar.billing')}
            isActive={localeRouter.includes('/dashboard/billing')}
            icon={<Icons.billing />}
            label={t('sidebar.billing')}
            disabled={disabled}
            firstHref='/dashboard/billing/details'
          >
            <SidebarSubNavLink
              href='/dashboard/billing/details'
              label={t('sidebar.details')}
              isActive={localeRouter.isActive('/dashboard/billing/details')}
              disabled={disabled}
              icon={<Icons.file />}
            />
            <SidebarSubNavLink
              href='/dashboard/billing/subscriptions'
              label={t('sidebar.subscriptions')}
              isActive={localeRouter.isActive(
                '/dashboard/billing/subscriptions'
              )}
              disabled={disabled}
              icon={<Icons.billing />}
            />
            <SidebarSubNavLink
              href='/dashboard/billing/credit-history'
              label={t('sidebar.transactions')}
              isActive={localeRouter.isActive(
                '/dashboard/billing/credit-history'
              )}
              disabled={disabled}
              icon={<Icons.activity />}
            />
          </SidebarCollapsibleNav>
        )}
      </SidebarMenu>
    </SidebarGroup>
  );
}
