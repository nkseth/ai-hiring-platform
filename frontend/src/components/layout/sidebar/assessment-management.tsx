'use client';

import { 
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton
} from '@/components/ui/sidebar';
import { Icons } from '@/components/icons';
import { LocaleLink } from '@/components/locale-link';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronRight } from 'lucide-react';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useSidebar } from '@/components/ui/sidebar';
import { useTranslation } from '@/components/providers/i18n-provider';

interface AssessmentManagementProps {
  istenantVerified: boolean;
}

export function AssessmentManagement({
  istenantVerified,
}: AssessmentManagementProps) {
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
      defaultOpen={localeRouter.includes('/dashboard/assessments') || localeRouter.includes('/dashboard/questions')}
      className='group/collapsible'
    >
      <SidebarGroup>
        <CollapsibleTrigger asChild>
          <SidebarGroupLabel
            className={`cursor-pointer hover:text-sidebar-accent-foreground ${!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={!istenantVerified ? (e) => e.preventDefault() : (e) => handleCollapsibleClick('/dashboard/assessments', e)}
          >
            <span>{t('sidebar.assessmentManagement')}</span>
            <ChevronRight className='ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarGroupLabel>
        </CollapsibleTrigger>
        {istenantVerified && (
          <CollapsibleContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip={t('nav.assessments')}
                  isActive={localeRouter.isActive('/dashboard/assessments')}
                >
                  <LocaleLink href='/dashboard/assessments'>
                    <Icons.assessment />
                    <span>{t('nav.assessments')}</span>
                  </LocaleLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip='Questions'
                  isActive={localeRouter.isActive('/dashboard/questions')}
                >
                  <LocaleLink href='/dashboard/questions'>
                
                    <span>Questions</span>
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