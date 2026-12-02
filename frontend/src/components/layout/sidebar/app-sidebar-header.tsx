'use client';

import { SidebarHeader } from '@/components/ui/sidebar';
import { OrgSwitcher } from '@/components/org-switcher';
import { Organization } from '@/types';

interface AppSidebarHeaderProps {
  tenants: Organization[];
  activeTenant: Organization | null;
  onTenantSwitch: (tenant: Organization) => void;
  isSwitching: boolean;
}

export function AppSidebarHeader({
  tenants,
  activeTenant,
  onTenantSwitch,
  isSwitching,
}: AppSidebarHeaderProps) {
  return (
    <SidebarHeader>
      <OrgSwitcher
        tenants={tenants}
        defaultTenant={activeTenant}
        onTenantSwitch={onTenantSwitch}
        isSwitching={isSwitching}
      />
    </SidebarHeader>
  );
}