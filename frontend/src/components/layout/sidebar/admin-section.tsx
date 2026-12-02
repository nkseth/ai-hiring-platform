'use client';

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu
} from '@/components/ui/sidebar';
import { Icons } from '@/components/icons';
import { usePathname } from 'next/navigation';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useTranslation } from '@/components/providers/i18n-provider';
import { SidebarNavLink } from './sidebar-nav-link';
import { SidebarSubNavLink } from './sidebar-sub-nav-link';
import { SidebarCollapsibleNav } from './sidebar-collapsible-nav';

interface AdminSectionProps {
  isAdmin: boolean;
}

export function AdminSection({ isAdmin }: AdminSectionProps) {
  const pathname = usePathname();
  const localeRouter = useLocaleRouter();
  const { t } = useTranslation();

  if (!isAdmin) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{t('sidebar.administration')}</SidebarGroupLabel>
      <SidebarMenu>
        {/* Admin Settings */}
        <SidebarCollapsibleNav
          defaultOpen={pathname.includes('/dashboard/admin/admin-settings')}
          tooltip={t('sidebar.adminSettings')}
          isActive={pathname.includes('/dashboard/admin/admin-settings')}
          icon={<Icons.admin />}
          label={t('sidebar.adminSettings')}
          firstHref='/dashboard/admin/admin-settings/currency-rates'
        >
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/currency-rates'
            label={t('sidebar.currencyRates')}
            isActive={
              pathname === '/dashboard/admin/admin-settings/currency-rates'
            }
          />
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/job-categories'
            label={t('sidebar.jobCategories')}
            isActive={
              pathname === '/dashboard/admin/admin-settings/job-categories'
            }
          />
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/job-industries'
            label={t('sidebar.jobIndustries')}
            isActive={
              pathname === '/dashboard/admin/admin-settings/job-industries'
            }
          />
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/job-type'
            label={t('sidebar.jobType')}
            isActive={pathname === '/dashboard/admin/admin-settings/job-type'}
          />
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/job-titles'
            label={t('sidebar.jobTitles')}
            isActive={pathname === '/dashboard/admin/admin-settings/job-titles'}
          />
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/organization-type'
            label={t('sidebar.organizationType')}
            isActive={
              pathname === '/dashboard/admin/admin-settings/organization-type'
            }
          />
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/max-educations'
            label={t('sidebar.maxEducation')}
            isActive={
              pathname === '/dashboard/admin/admin-settings/max-educations'
            }
          />
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/required-documents'
            label={t('sidebar.requiredDocuments')}
            isActive={
              pathname === '/dashboard/admin/admin-settings/required-documents'
            }
          />
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/languages'
            label={t('sidebar.languages')}
            isActive={pathname === '/dashboard/admin/admin-settings/languages'}
          />
          <SidebarSubNavLink
            href='/dashboard/admin/admin-settings/phone-agents'
            label={t('sidebar.agents')}
            isActive={
              pathname === '/dashboard/admin/admin-settings/phone-agents'
            }
          />
        </SidebarCollapsibleNav>

        {/* Admin Organizations */}
        <SidebarNavLink
          href='/dashboard/admin/admin-organizations'
          tooltip={t('sidebar.adminOrganizations')}
          isActive={localeRouter.isActive('/dashboard/admin/admin-organizations')}
        >
          <Icons.building />
          <span>{t('sidebar.adminOrganizations')}</span>
        </SidebarNavLink>

        {/* Operations */}
        <SidebarCollapsibleNav
          defaultOpen={pathname.includes('/dashboard/admin/system-health') || pathname.includes('/dashboard/admin/pipeline-failures') || pathname.includes('/dashboard/admin/audit-logs') || pathname.includes('/dashboard/admin/organization-health') || pathname.includes('/dashboard/admin/bulk-operations')}
          tooltip={t('sidebar.operations')}
          isActive={
            pathname.includes('/dashboard/admin/system-health') ||
            pathname.includes('/dashboard/admin/pipeline-failures') ||
            pathname.includes('/dashboard/admin/audit-logs') ||
            pathname.includes('/dashboard/admin/organization-health') ||
            pathname.includes('/dashboard/admin/bulk-operations')
          }
          icon={<Icons.activity />}
          label={t('sidebar.operations')}
          firstHref='/dashboard/admin/system-health'
        >
          <SidebarSubNavLink
            href='/dashboard/admin/system-health'
            label={t('sidebar.systemHealth')}
            isActive={pathname === '/dashboard/admin/system-health'}
          />
          <SidebarSubNavLink
            href='/dashboard/admin/pipeline-failures'
            label={t('sidebar.pipelineFailures')}
            isActive={pathname === '/dashboard/admin/pipeline-failures'}
          />
          <SidebarSubNavLink
            href='/dashboard/admin/organization-health'
            label={t('sidebar.organizationHealth')}
            isActive={pathname === '/dashboard/admin/organization-health'}
          />
          <SidebarSubNavLink
            href='/dashboard/admin/audit-logs'
            label={t('sidebar.auditLogs')}
            isActive={pathname === '/dashboard/admin/audit-logs'}
          />
          <SidebarSubNavLink
            href='/dashboard/admin/bulk-operations'
            label={t('sidebar.bulkOperations')}
            isActive={pathname === '/dashboard/admin/bulk-operations'}
          />
          <SidebarSubNavLink
            href='/dashboard/admin/candidate-debug'
            label={t('sidebar.candidateDebug')}
            isActive={pathname === '/dashboard/admin/candidate-debug'}
          />
        </SidebarCollapsibleNav>

        {/* Admin Users */}
        <SidebarNavLink
          href='/dashboard/admin/admin-users'
          tooltip={t('sidebar.adminUsers')}
          isActive={localeRouter.isActive('/dashboard/admin/admin-users')}
        >
          <Icons.user />
          <span>{t('sidebar.adminUsers')}</span>
        </SidebarNavLink>

        {/* Global Roles */}
        <SidebarNavLink
          href='/dashboard/admin/roles'
          tooltip={t('sidebar.globalRoles')}
          isActive={localeRouter.isActive('/dashboard/admin/roles')}
        >
          <Icons.roles />
          <span>{t('sidebar.globalRoles')}</span>
        </SidebarNavLink>

        {/* Verification Requests */}
        <SidebarNavLink
          href='/dashboard/admin/verification-requests'
          tooltip={t('sidebar.verificationRequests')}
          isActive={localeRouter.isActive('/dashboard/admin/verification-requests')}
        >
          <Icons.help />
          <span>{t('sidebar.verificationRequests')}</span>
        </SidebarNavLink>
      </SidebarMenu>
    </SidebarGroup>
  );
}
