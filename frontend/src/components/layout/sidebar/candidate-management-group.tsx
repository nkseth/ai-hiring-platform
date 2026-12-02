'use client';

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu
} from '@/components/ui/sidebar';
import { Icons } from '@/components/icons';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useTranslation } from '@/components/providers/i18n-provider';
import { usePathname } from 'next/navigation';
import { SidebarNavLink } from './sidebar-nav-link';
import { SidebarCollapsibleNav } from './sidebar-collapsible-nav';
import { SidebarSubNavLink } from './sidebar-sub-nav-link';
import { usePermissions } from '@/hooks/use-permissions';

interface CandidateManagementGroupProps {
  disabled?: boolean;
}

export function CandidateManagementGroup({
  disabled
}: CandidateManagementGroupProps) {
  const localeRouter = useLocaleRouter();
  const pathname = usePathname();
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();

  const canViewJobs = hasPermission('jobs', 'read');
  const canViewBulkActions = hasPermission('bulk-actions', 'read');

  const hasAnyItem = canViewJobs || canViewBulkActions;
  if (!hasAnyItem) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Candidate Management</SidebarGroupLabel>
      <SidebarMenu>
        {/* Screenings (Phone Screens) */}
        {canViewJobs && (
          <SidebarNavLink
            href='/dashboard/screenings'
            tooltip={t('sidebar.screeningManagement')}
            isActive={pathname === '/dashboard/screenings'}
            disabled={disabled}
          >
            <Icons.phone />
            <span>{t('sidebar.screeningManagement')}</span>
          </SidebarNavLink>
        )}

        {/* Interviews */}
        {canViewJobs && (
          <SidebarCollapsibleNav
            defaultOpen={
              localeRouter.includes('/dashboard/interview') ||
              localeRouter.includes('/dashboard/integrations')
            }
            tooltip={t('sidebar.interviewManagement')}
            isActive={
              localeRouter.includes('/dashboard/interview') ||
              localeRouter.includes('/dashboard/integrations')
            }
            icon={<Icons.calendar />}
            label={t('sidebar.interview')}
            disabled={disabled}
            firstHref='/dashboard/interview'
          >
            <SidebarSubNavLink
              href='/dashboard/interview'
              label={t('sidebar.interviewScheduled')}
              isActive={localeRouter.isActive('/dashboard/interview')}
              disabled={disabled}
              icon={<Icons.calendar />}
            />
            <SidebarSubNavLink
              href='/dashboard/integrations'
              label={t('sidebar.calendarServices')}
              isActive={localeRouter.isActive('/dashboard/integrations')}
              disabled={disabled}
              icon={<Icons.settings />}
            />
          </SidebarCollapsibleNav>
        )}

        {/* Questionnaires (Screening Questions) */}
        {canViewJobs && (
          <SidebarNavLink
            href='/dashboard/questionnaires'
            tooltip={t('sidebar.questionnaires')}
            isActive={localeRouter.isActive('/dashboard/questionnaires')}
            disabled={disabled}
          >
            <Icons.questions />
            <span>{t('sidebar.questionnaires')}</span>
          </SidebarNavLink>
        )}

        {/* Bulk Actions — requires bulk-actions service */}
        {canViewBulkActions && (
          <SidebarNavLink
            href='/dashboard/bulk-actions'
            tooltip={t('sidebar.bulkActions') || 'Bulk Actions'}
            isActive={localeRouter.isActive('/dashboard/bulk-actions')}
            disabled={disabled}
          >
            <Icons.bulkActions />
            <span>{t('sidebar.bulkActions') || 'Bulk Actions'}</span>
          </SidebarNavLink>
        )}
      </SidebarMenu>
    </SidebarGroup>
  );
}
