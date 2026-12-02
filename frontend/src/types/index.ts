import { Icons } from '@/components/icons';

export interface NavItem {
  title: string;
  url: string;
  disabled?: boolean;
  external?: boolean;
  shortcut?: [string, string];
  icon?: keyof typeof Icons;
  label?: string;
  description?: string;
  isActive?: boolean;
  items?: NavItem[];
}

export interface NavItemWithChildren extends NavItem {
  items: NavItemWithChildren[];
}

export interface NavItemWithOptionalChildren extends NavItem {
  items?: NavItemWithChildren[];
}

export interface FooterItem {
  title: string;
  items: {
    title: string;
    href: string;
    external?: boolean;
  }[];
}

export type MainNavItem = NavItemWithOptionalChildren;

export type SidebarNavItem = NavItemWithChildren;

/**
 * Organization type definition
 */
export interface Organization {
  id: number;
  name: string;
  avatar?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  verified?: boolean;
  isActive?: boolean;
  isPaid?: boolean;
  orgId: string;
  email: string;
  domain: string;
  category: string;
  industry: string;
  createdBy: number;
}

/**
 * User type definition
 */
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  image?: string;
  currentOrganizationId?: number;
  role?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  avatar: string | null;
  currentOrgRoles: {
    isMember: boolean;
    isMaintainer: boolean;
    isCreator: boolean;
  };
}

export interface Pagination {
  totoal: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
