'use client';

import { SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';
import { LocaleLink } from '@/components/locale-link';

interface SidebarNavLinkProps {
  href: string;
  tooltip: string;
  isActive: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}

export function SidebarNavLink({
  href,
  tooltip,
  isActive,
  disabled = false,
  children
}: SidebarNavLinkProps) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild={!disabled}
        tooltip={tooltip}
        isActive={isActive}
        className={disabled ? 'cursor-not-allowed opacity-50' : ''}
        onClick={disabled ? (e) => e.preventDefault() : undefined}
      >
        {!disabled ? (
          <LocaleLink href={href}>{children}</LocaleLink>
        ) : (
          <>{children}</>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
