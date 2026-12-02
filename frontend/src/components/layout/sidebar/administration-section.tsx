'use client';

import { 
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem
} from '@/components/ui/sidebar';
import { 
  ShieldCheck, 
  Users, 
  Globe,
  DollarSign,
  BarChart3,
  Package
} from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronRight } from 'lucide-react';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useSidebar } from '@/components/ui/sidebar';
import { useTranslation } from '@/components/providers/i18n-provider';

interface AdministrationSectionProps {
  isAdmin: boolean;
  istenantVerified: boolean;
}

export function AdministrationSection({
  isAdmin,
  istenantVerified,
}: AdministrationSectionProps) {
  const localeRouter = useLocaleRouter();
  const { state } = useSidebar();
  const { t } = useTranslation();

  // Helper function to handle collapsible clicks
  const handleCollapsibleClick = (firstMenuItemPath: string, event: React.MouseEvent) => {
    // If sidebar is collapsed and tenant is verified, navigate to first menu item
    if (state === 'collapsed' && istenantVerified) {
      event.preventDefault();
      localeRouter.push(firstMenuItemPath);
    }
  };

  if (!isAdmin) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{t('sidebar.administration')}</SidebarGroupLabel>
      <SidebarMenu>
        {/* Global Management */}
        <Collapsible
          asChild
          defaultOpen={localeRouter.includes('/dashboard/admin/global')}
          className='group/collapsible'
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton
                tooltip='Global Management'
                isActive={localeRouter.includes('/dashboard/admin/global')}
                className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
                onClick={!istenantVerified ? (e) => e.preventDefault() : (e) => handleCollapsibleClick('/dashboard/admin/global', e)}
              >
                <Globe />
                <span>Global Management</span>
                <ChevronRight className='ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            {istenantVerified && (
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton
                      asChild
                      isActive={localeRouter.isActive('/dashboard/admin/global')}
                    >
                      <LocaleLink href='/dashboard/admin/global'>
                        <Globe />
                        <span>All Organizations</span>
                      </LocaleLink>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton
                      asChild
                      isActive={localeRouter.isActive('/dashboard/admin/global/users')}
                    >
                      <LocaleLink href='/dashboard/admin/global/users'>
                        <Users />
                        <span>All Users</span>
                      </LocaleLink>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton
                      asChild
                      isActive={localeRouter.isActive('/dashboard/admin/global/subscriptions')}
                    >
                      <LocaleLink href='/dashboard/admin/global/subscriptions'>
                        <Package />
                        <span>All Subscriptions</span>
                      </LocaleLink>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            )}
          </SidebarMenuItem>
        </Collapsible>

        {/* Analytics */}
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild={istenantVerified}
            tooltip={t('nav.analytics')}
            isActive={localeRouter.isActive('/dashboard/admin/analytics')}
            className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
            onClick={!istenantVerified ? (e) => e.preventDefault() : undefined}
          >
            {istenantVerified ? (
              <LocaleLink href='/dashboard/admin/analytics'>
                <BarChart3 />
                <span>{t('nav.analytics')}</span>
              </LocaleLink>
            ) : (
              <>
                <BarChart3 />
                <span>{t('nav.analytics')}</span>
              </>
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>

        {/* Currency Rates */}
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild={istenantVerified}
            tooltip='Currency Rates'
            isActive={localeRouter.isActive('/dashboard/admin/currency-rates')}
            className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
            onClick={!istenantVerified ? (e) => e.preventDefault() : undefined}
          >
            {istenantVerified ? (
              <LocaleLink href='/dashboard/admin/currency-rates'>
                <DollarSign />
                <span>Currency Rates</span>
              </LocaleLink>
            ) : (
              <>
                <DollarSign />
                <span>Currency Rates</span>
              </>
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>

        {/* System Admin */}
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild={istenantVerified}
            tooltip='System Admin'
            isActive={localeRouter.isActive('/dashboard/admin/system')}
            className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
            onClick={!istenantVerified ? (e) => e.preventDefault() : undefined}
          >
            {istenantVerified ? (
              <LocaleLink href='/dashboard/admin/system'>
                <ShieldCheck />
                <span>System Admin</span>
              </LocaleLink>
            ) : (
              <>
                <ShieldCheck />
                <span>System Admin</span>
              </>
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
}