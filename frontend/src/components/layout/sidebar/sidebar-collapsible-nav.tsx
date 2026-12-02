'use client';

import {
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  useSidebar
} from '@/components/ui/sidebar';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import { ChevronRight } from 'lucide-react';
import { useLocaleRouter } from '@/hooks/use-locale-router';

interface SidebarCollapsibleNavProps {
  defaultOpen: boolean;
  tooltip: string;
  isActive: boolean;
  icon: React.ReactNode;
  label: React.ReactNode;
  disabled?: boolean;
  firstHref?: string;
  children: React.ReactNode;
}

export function SidebarCollapsibleNav({
  defaultOpen,
  tooltip,
  isActive,
  icon,
  label,
  disabled = false,
  firstHref,
  children
}: SidebarCollapsibleNavProps) {
  const { state } = useSidebar();
  const localeRouter = useLocaleRouter();

  const handleClick = (event: React.MouseEvent) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (state === 'collapsed' && firstHref) {
      event.preventDefault();
      localeRouter.push(firstHref);
    }
  };

  return (
    <Collapsible
      asChild
      defaultOpen={defaultOpen}
      className='group/collapsible'
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            tooltip={tooltip}
            isActive={isActive}
            className={disabled ? 'cursor-not-allowed opacity-50' : ''}
            onClick={handleClick}
          >
            {icon}
            {typeof label === 'string' ? <span>{label}</span> : label}
            <ChevronRight className='ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>{children}</SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}
