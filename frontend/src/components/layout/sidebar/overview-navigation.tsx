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
import { Icons } from '@/components/icons';
import { CheckCircle2, XCircle, ChevronRight } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useSidebar } from '@/components/ui/sidebar';
import { useTranslation } from '@/components/providers/i18n-provider';

interface OverviewNavigationProps {
  istenantVerified: boolean;
  isCreator: boolean;
  isMaintaner: boolean;
}

export function OverviewNavigation({
  istenantVerified,
  isCreator,
  isMaintaner,
}: OverviewNavigationProps) {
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

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{t('sidebar.overview')}</SidebarGroupLabel>
      <SidebarMenu>
        {/* Dashboard */}
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild={istenantVerified}
            tooltip={t('nav.dashboard')}
            isActive={localeRouter.isActive('/dashboard/overview')}
            className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
            onClick={!istenantVerified ? (e) => e.preventDefault() : undefined}
          >
            {istenantVerified ? (
              <LocaleLink href='/dashboard/overview'>
                <Icons.dashboard />
                <span>{t('nav.dashboard')}</span>
              </LocaleLink>
            ) : (
              <>
                <Icons.dashboard />
                <span>{t('nav.dashboard')}</span>
              </>
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>

        {/* Organization */}
        {(isCreator || isMaintaner) ? (
          <Collapsible
            asChild
            defaultOpen={localeRouter.includes('/dashboard/organization')}
            className='group/collapsible'
          >
            <SidebarMenuItem>
              <CollapsibleTrigger asChild>
                <SidebarMenuButton
                  tooltip='Organization'
                  isActive={localeRouter.includes('/dashboard/organization')}
                  className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
                  onClick={!istenantVerified ? (e) => e.preventDefault() : (e) => handleCollapsibleClick('/dashboard/organization/details', e)}
                >
                  <Icons.organization />
                  <div className="flex items-center gap-2 flex-1">
                    <span>Organization</span>
                    {/* Add verification status indicator later */}
                  </div>
                  <ChevronRight className='ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
                </SidebarMenuButton>
              </CollapsibleTrigger>
              {istenantVerified && (
                <CollapsibleContent>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        asChild
                        isActive={localeRouter.isActive('/dashboard/organization/details')}
                      >
                        <LocaleLink href='/dashboard/organization/details'>
                          <Icons.settings />
                          <span>Details</span>
                        </LocaleLink>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        asChild
                        isActive={localeRouter.isActive('/dashboard/organization/members')}
                      >
                        <LocaleLink href='/dashboard/organization/members'>
                          <Icons.users />
                          <span>Members</span>
                        </LocaleLink>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        asChild
                        isActive={localeRouter.isActive('/dashboard/organization/invites')}
                      >
                        <LocaleLink href='/dashboard/organization/invites'>
                          <Icons.userPlus />
                          <span>Invites</span>
                        </LocaleLink>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </CollapsibleContent>
              )}
            </SidebarMenuItem>
          </Collapsible> 
        ) : null}

        {/* Organization for users without maintainer or creator role */}
        {!(isCreator || isMaintaner) && ( 
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild={istenantVerified}
              tooltip={t('sidebar.organizationManagement')}
              isActive={localeRouter.isActive('/dashboard/organization')}
              className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
              onClick={!istenantVerified ? (e) => e.preventDefault() : undefined}
            >
              {istenantVerified ? (
                <LocaleLink href='/dashboard/organization/details'>
                  <Icons.organization />
                  <span>Organization</span>
                </LocaleLink>
              ) : (
                <>
                  <Icons.organization />
                  <span>Organization</span>
                </>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        )}

        {/* Hiring Flow */}
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild={istenantVerified}
            tooltip={t('nav.hiring-flow')}
            isActive={localeRouter.isActive('/dashboard/hiring-flow')}
            className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
            onClick={!istenantVerified ? (e) => e.preventDefault() : undefined}
          >
            {istenantVerified ? (
              <LocaleLink href='/dashboard/hiring-flow'>
                <Icons.task />
                <span>{t('nav.hiring-flow')}</span>
              </LocaleLink>
            ) : (
              <>
                <Icons.task />
                <span>{t('nav.hiring-flow')}</span>
              </>
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>

        {/* Jobs */}
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild={istenantVerified}
            tooltip={t('nav.jobs')}
            isActive={localeRouter.isActive('/dashboard/jobs')}
            className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
            onClick={!istenantVerified ? (e) => e.preventDefault() : undefined}
          >
            {istenantVerified ? (
              <LocaleLink href='/dashboard/jobs'>
                <Icons.jobs />
                <span>{t('nav.jobs')}</span>
              </LocaleLink>
            ) : (
              <>
                <Icons.jobs />
                <span>{t('nav.jobs')}</span>
              </>
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>

        {/* Templates - commented out in original */}
        {false && (
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild={istenantVerified}
              tooltip='Templates'
              isActive={localeRouter.isActive('/dashboard/templates')}
              className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
              onClick={!istenantVerified ? (e) => e.preventDefault() : undefined}
            >
              {istenantVerified ? (
                <LocaleLink href='/dashboard/templates'>
                  <Icons.layers />
                  <span>Templates</span>
                </LocaleLink>
              ) : (
                <>
                  <Icons.layers />
                  <span>Templates</span>
                </>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        )}

        {/* Screening Management */}
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild={istenantVerified}
            tooltip='Screening Management'
            isActive={localeRouter.isActive('/dashboard/screening')}
            className={!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}
            onClick={!istenantVerified ? (e) => e.preventDefault() : undefined}
          >
            {istenantVerified ? (
              <LocaleLink href='/dashboard/screening'>
                <Icons.user />
                <span>Screening Management</span>
              </LocaleLink>
            ) : (
              <>
                <Icons.user />
                <span>Screening Management</span>
              </>
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
}