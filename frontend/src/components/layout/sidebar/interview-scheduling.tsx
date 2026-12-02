'use client';

import { 
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton
} from '@/components/ui/sidebar';
import { 
  Calendar, 
  Plug
} from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronRight } from 'lucide-react';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useSidebar } from '@/components/ui/sidebar';
import { useTranslation } from '@/components/providers/i18n-provider';

interface InterviewSchedulingProps {
  istenantVerified: boolean;
}

export function InterviewScheduling({
  istenantVerified,
}: InterviewSchedulingProps) {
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
    <Collapsible
      asChild
      defaultOpen={localeRouter.includes('/dashboard/interview') || localeRouter.includes('/dashboard/integrations')}
      className='group/collapsible'
    >
      <SidebarGroup>
        <CollapsibleTrigger asChild>
          <SidebarGroupLabel
            className={`cursor-pointer hover:text-sidebar-accent-foreground ${!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={!istenantVerified ? (e) => e.preventDefault() : (e) => handleCollapsibleClick('/dashboard/interview', e)}
          >
            <span>{t('sidebar.interviewScheduling')}</span>
            <ChevronRight className='ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarGroupLabel>
        </CollapsibleTrigger>
        {istenantVerified && (
          <CollapsibleContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip='Interview Scheduled'
                  isActive={localeRouter.isActive('/dashboard/interview')}
                >
                  <LocaleLink href='/dashboard/interview'>
                    <Calendar />
                    <span>Interview Scheduled</span>
                  </LocaleLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip='Integrations'
                  isActive={localeRouter.isActive('/dashboard/integrations')}
                >
                  <LocaleLink href='/dashboard/integrations'>
                    <Plug />
                    <span>Integrations</span>
                  </LocaleLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </CollapsibleContent>
        )}
      </SidebarGroup>
    </Collapsible>
  );
}