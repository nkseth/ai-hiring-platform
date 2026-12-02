'use client';

import { Sidebar, SidebarContent, SidebarRail } from '@/components/ui/sidebar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTranslation } from '@/components/providers/i18n-provider';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import * as React from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { changeOrganization } from '@/lib/actions/organization';
import { getOrganizations } from '@/lib/actions/all-organization';
import { getCurrentUserPermissions } from '@/lib/actions/rbac';
import { useAuthStore } from '@/store/auth-store';
import { AppSidebarSkeleton } from './app-sidebar-skeleton';

import {
  AppSidebarHeader,
  AppSidebarFooter,
  AdminSection
} from './sidebar';
import type { Organization, User } from '@/types';
import { WorkspaceGroup } from './sidebar/workspace-group';
import { HiringPipelineGroup } from './sidebar/hiring-pipeline-group';
import { CandidateManagementGroup } from './sidebar/candidate-management-group';
import { OrganizationGroup } from './sidebar/organization-group';

interface AppSidebarProps {
  session: any;
}

export default function AppSidebar({ session }: AppSidebarProps) {
  const [tenants, setTenants] = React.useState<Organization[]>([]);
  const [activeTenant, setActiveTenant] = React.useState<Organization | null>(
    null
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSwitchingOrg, setIsSwitchingOrg] = React.useState(false);
  const [switchingStatus, setSwitchingStatus] = React.useState('');
  const initialLoadDone = React.useRef(false);
  const { update, data: clientSession } = useSession();
  // Prefer reactive client session over static server prop
  const user = (clientSession?.user ?? session?.user) as User | undefined;
  const localeRouter = useLocaleRouter();
  const { t } = useTranslation();

  // Legacy role checks — no RBAC dependency
  const isAdmin = user?.role === 'ADMIN';
  const isMaintainer = user?.currentOrgRoles?.isMaintainer || false;
  const isCreator = user?.currentOrgRoles?.isCreator || false;

  const setPermissions = useAuthStore((state) => state.setPermissions);
  const setOrganization = useAuthStore((state) => state.setOrganization);
  const setStoreUser = useAuthStore((state) => state.setUser);

  // Sync session user into auth store so usePermissions can check role/ADMIN status
  React.useEffect(() => {
    if (user) {
      setStoreUser(user as any);
    }
  }, [user, setStoreUser]);

  // Sync activeTenant into auth store so usePermissions can gate sidebar items
  React.useEffect(() => {
    setOrganization(activeTenant as any);
  }, [activeTenant, setOrganization]);

  // Fetch RBAC permissions when org changes
  React.useEffect(() => {
    async function fetchPermissions() {
      if (!user?.currentOrganizationId) {
        setPermissions([]);
        return;
      }
      try {
        const res = await getCurrentUserPermissions();
        if (res.success) {
          const perms = Array.isArray(res.data) ? res.data : (res.data as any)?.data;
          if (Array.isArray(perms)) {
            setPermissions(perms);
          }
        }
      } catch {
        // Permissions fetch failed — leave empty (backend will enforce)
      }
    }
    fetchPermissions();
  }, [user?.currentOrganizationId, setPermissions]);

  const isOrganizationPaid = React.useCallback(() => {
    return activeTenant?.isPaid || false;
  }, [activeTenant]);

  const shouldShowUpgrade = React.useMemo(() => {
    if (isSwitchingOrg || isLoading) return false;
    if (isAdmin) return false;
    if (!isCreator) return false;
    return activeTenant && !isOrganizationPaid();
  }, [isLoading, activeTenant, isSwitchingOrg, isOrganizationPaid, isCreator, isAdmin]);

  const getUserOrganizationsData = React.useCallback(async () => {
    if (!initialLoadDone.current) {
      setIsLoading(true);
    }
    try {
      const orgRes = await getOrganizations({ limit: 100 });

      if (!orgRes.success) {
        setTenants([]);
        if (!isSwitchingOrg) setActiveTenant(null);
        return;
      }

      const organizations = orgRes.data?.data || [];
      const newActiveTenant = organizations.find(
        (tenant: Organization) => tenant.id === user?.currentOrganizationId
      );
      if (!isSwitchingOrg) {
        setActiveTenant(newActiveTenant || null);
      }
      setTenants(organizations);
    } catch (error) {
      setTenants([]);
      if (!isSwitchingOrg) setActiveTenant(null);
    } finally {
      initialLoadDone.current = true;
      setTimeout(() => {
        setIsLoading(false);
      }, 100);
    }
  }, [user, isSwitchingOrg]);

  const handleSwitchTenant = async (tenant: Organization) => {
    if (tenant.id === activeTenant?.id) return;

    const previousTenant = activeTenant;
    setIsSwitchingOrg(true);
    setSwitchingStatus('Switching organization...');
    setActiveTenant(tenant);

    try {
      setSwitchingStatus('Validating your access...');
      const resp = await changeOrganization(tenant.id);

      if (!resp.success) {
        toast.error(resp.error || t('sidebar.failedToChangeOrganization'), {
          description: t('sidebar.pleaseToggleAgain'),
          duration: 4000
        });
        setActiveTenant(previousTenant);
        setSwitchingStatus('');
        return;
      }

      setSwitchingStatus('Updating your session...');
      await update({
        user: resp.data?.user,
        accessToken: (session as any)?.accessToken,
        tokenType: (session as any)?.tokenType
      });

      setSwitchingStatus('Loading organization data...');
      await getUserOrganizationsData();

      setSwitchingStatus('Refreshing workspace...');
      if (!tenant.verified) {
        localeRouter.push('/dashboard/verification-required');
        return;
      }

      toast.success(`You are now working in ${tenant.name}`, {
        description: t('sidebar.organizationSwitchedSuccessfully'),
        duration: 3000
      });

      localeRouter.refresh();
    } catch (error) {
      toast.error(t('sidebar.somethingWentWrong'), {
        description: t('sidebar.organizationSwitchFailed'),
        duration: 3000
      });
      setActiveTenant(previousTenant);
    } finally {
      setTimeout(() => {
        setIsSwitchingOrg(false);
        setSwitchingStatus('');
      }, 500);
    }
  };

  React.useEffect(() => {
    if (user) getUserOrganizationsData();
  }, [getUserOrganizationsData, user]);

  const istenantVerified = activeTenant?.verified;
  const disabled = !istenantVerified;

  if (isLoading) {
    return <AppSidebarSkeleton />;
  }

  return (
    <Sidebar collapsible='icon'>
      <AppSidebarHeader
        tenants={tenants}
        activeTenant={activeTenant}
        onTenantSwitch={handleSwitchTenant}
        isSwitching={isSwitchingOrg}
      />
      <SidebarContent className='overflow-x-hidden overflow-y-hidden'>
        <ScrollArea className='h-full'>
          <WorkspaceGroup disabled={disabled} />
          <HiringPipelineGroup
            disabled={disabled}
          />
          <CandidateManagementGroup disabled={disabled} />
          <OrganizationGroup
            disabled={disabled}
            activeTenant={activeTenant}
          />
          <AdminSection isAdmin={isAdmin} />
        </ScrollArea>
      </SidebarContent>
      <AppSidebarFooter
        user={user}
        isAdmin={isAdmin}
        shouldShowUpgrade={!!shouldShowUpgrade}
      />
      <SidebarRail />
    </Sidebar>
  );
}
