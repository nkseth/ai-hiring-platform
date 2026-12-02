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

interface WorkspaceGroupProps {
  disabled?: boolean;
}

export function WorkspaceGroup({ disabled }: WorkspaceGroupProps) {
  const localeRouter = useLocaleRouter();
  const { t } = useTranslation();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Workspace</SidebarGroupLabel>
      <SidebarMenu>
        <SidebarNavLink
          href='/dashboard/overview'
          tooltip={t('sidebar.dashboard')}
          isActive={localeRouter.isActive('/dashboard/overview')}
          disabled={disabled}
        >
          <Icons.dashboard />
          <span>{t('sidebar.dashboard')}</span>
        </SidebarNavLink>
      </SidebarMenu>
    </SidebarGroup>
  );
}
