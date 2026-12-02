'use client';

import { 
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton
} from '@/components/ui/sidebar';
import { 
  CreditCard, 
  Receipt,
  Zap,
  Clock
} from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronRight } from 'lucide-react';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useSidebar } from '@/components/ui/sidebar';
import { useTranslation } from '@/components/providers/i18n-provider';

interface BillingAndSubscriptionProps {
  isCreator: boolean;
  istenantVerified: boolean;
}

export function BillingAndSubscription({
  isCreator,
  istenantVerified,
}: BillingAndSubscriptionProps) {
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

  if (!isCreator) return null;

  return (
    <Collapsible
      asChild
      defaultOpen={localeRouter.includes('/dashboard/billing')}
      className='group/collapsible'
    >
      <SidebarGroup>
        <CollapsibleTrigger asChild>
          <SidebarGroupLabel
            className={`cursor-pointer hover:text-sidebar-accent-foreground ${!istenantVerified ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={!istenantVerified ? (e) => e.preventDefault() : (e) => handleCollapsibleClick('/dashboard/billing', e)}
          >
            <span>{t('sidebar.billingAndSubscription')}</span>
            <ChevronRight className='ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarGroupLabel>
        </CollapsibleTrigger>
        {istenantVerified && (
          <CollapsibleContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip='Billing'
                  isActive={localeRouter.isActive('/dashboard/billing')}
                >
                  <LocaleLink href='/dashboard/billing'>
                    <CreditCard />
                    <span>Billing</span>
                  </LocaleLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip='Usage'
                  isActive={localeRouter.isActive('/dashboard/billing/usage')}
                >
                  <LocaleLink href='/dashboard/billing/usage'>
                    <Zap />
                    <span>Usage</span>
                  </LocaleLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip='Usage History'
                  isActive={localeRouter.isActive('/dashboard/billing/usage-history')}
                >
                  <LocaleLink href='/dashboard/billing/usage-history'>
                    <Clock />
                    <span>Usage History</span>
                  </LocaleLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip='Invoices'
                  isActive={localeRouter.isActive('/dashboard/billing/invoices')}
                >
                  <LocaleLink href='/dashboard/billing/invoices'>
                    <Receipt />
                    <span>Invoices</span>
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