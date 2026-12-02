'use client';

import {
  SidebarMenuSubItem,
  SidebarMenuSubButton
} from '@/components/ui/sidebar';
import { LocaleLink } from '@/components/locale-link';

interface SidebarSubNavLinkProps {
  href: string;
  label: string;
  isActive: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export function SidebarSubNavLink({
  href,
  label,
  isActive,
  disabled = false,
  icon
}: SidebarSubNavLinkProps) {
  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton
        asChild={!disabled}
        isActive={isActive}
        className={disabled ? 'cursor-not-allowed opacity-50' : ''}
        onClick={disabled ? (e) => e.preventDefault() : undefined}
      >
        {!disabled ? (
          <LocaleLink href={href}>
            {icon && <span className='mr-2 [&_svg]:w-3.5 [&_svg]:h-3.5'>{icon}</span>}
            <span>{label}</span>
          </LocaleLink>
        ) : (
          <span>{label}</span>
        )}
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
}
