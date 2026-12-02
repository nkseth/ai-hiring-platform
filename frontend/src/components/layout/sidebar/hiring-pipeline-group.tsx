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
import { usePermissions } from '@/hooks/use-permissions';

interface HiringPipelineGroupProps {
  disabled?: boolean;
}

export function HiringPipelineGroup({
  disabled
}: HiringPipelineGroupProps) {
  const localeRouter = useLocaleRouter();
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();

  const canViewJobs = hasPermission('jobs', 'read');
  const canViewAssessments = hasPermission('assessments', 'read');
  const canViewHiringFlows = hasPermission('hiring-flows', 'read');
  const canViewJobRequests = hasPermission('job-request', 'read');

  const hasAnyItem = canViewHiringFlows || canViewAssessments || canViewJobs || canViewJobRequests;
  if (!hasAnyItem) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Hiring Pipeline</SidebarGroupLabel>
      <SidebarMenu>
        {/* Hiring Flow */}
        {canViewHiringFlows && (
          <SidebarNavLink
            href='/dashboard/hiring-flow'
            tooltip={t('sidebar.hiringFlow')}
            isActive={localeRouter.isActive('/dashboard/hiring-flow')}
            disabled={disabled}
          >
            <Icons.task />
            <span>{t('sidebar.hiringFlow')}</span>
          </SidebarNavLink>
        )}

        {/* Assessments */}
        {canViewAssessments && (
          <SidebarCollapsibleNav
            defaultOpen={
              localeRouter.includes('/dashboard/assessments') ||
              localeRouter.includes('/dashboard/questions')
            }
            tooltip={t('sidebar.assessmentManagement')}
            isActive={
              localeRouter.includes('/dashboard/assessments') ||
              localeRouter.includes('/dashboard/questions')
            }
            icon={<Icons.assessment />}
            label={t('sidebar.assessment')}
            disabled={disabled}
            firstHref='/dashboard/assessments'
          >
            <SidebarSubNavLink
              href='/dashboard/assessments'
              label={t('sidebar.allAssessment')}
              isActive={localeRouter.isActive('/dashboard/assessments')}
              disabled={disabled}
              icon={<Icons.assessment />}
            />
            <SidebarSubNavLink
              href='/dashboard/questions'
              label={t('sidebar.questionBank')}
              isActive={localeRouter.isActive('/dashboard/questions')}
              disabled={disabled}
              icon={<Icons.questions />}
            />
            {/* <SidebarSubNavLink
              href='/dashboard/questions/question-groups'
              label={t('sidebar.questionGroups') || 'Question Groups'}
              isActive={localeRouter.isActive(
                '/dashboard/questions/question-groups'
              )}
              disabled={disabled}
              icon={<Icons.questionGroups />}
            /> */}
          </SidebarCollapsibleNav>
        )}

        {/* Jobs */}
        {canViewJobs && (
          <SidebarNavLink
            href='/dashboard/jobs'
            tooltip={t('sidebar.jobs')}
            isActive={localeRouter.isActive('/dashboard/jobs')}
            disabled={disabled}
          >
            <Icons.jobs />
            <span>{t('sidebar.jobs')}</span>
          </SidebarNavLink>
        )}

        {/* Job Requests — write access to jobs required */}
        {canViewJobRequests && (
          <SidebarNavLink
            href='/dashboard/job-requests'
            tooltip={t('sidebar.jobRequests')}
            isActive={localeRouter.isActive('/dashboard/job-requests')}
            disabled={disabled}
          >
            <Icons.jobRequests />
            <span>{t('sidebar.jobRequests')}</span>
          </SidebarNavLink>
        )}
      </SidebarMenu>
    </SidebarGroup>
  );
}
