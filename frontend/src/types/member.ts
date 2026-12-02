export interface MemberRole {
  id: number;
  name: string;
  description?: string;
  permissions: Array<{
    id: number;
    service: string;
    actions: string[];
  }>;
  isGlobal: boolean;
}

export interface MemberOrgRole {
  isMember: boolean;
  isMaintainer: boolean;
  isCreator: boolean;
}

export interface Member {
  id: number;
  orgId: number;
  userId: number;
  createdAt: string;
  updatedAt: string;
  role: MemberOrgRole;
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    avatar: string | null;
    rbacRole?: MemberRole;
  };
}

export interface MemberFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: string;
}

export interface MembersResponse {
  members: Member[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
