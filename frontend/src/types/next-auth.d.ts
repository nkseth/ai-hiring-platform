import 'next-auth';
import { DefaultSession } from 'next-auth';

interface UserData {
  id: string;
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  phone: string;
  title: string;
  claimed: boolean;
  avatar: string | null;
  emailVerified: boolean;
  mobileVerified: boolean;
  currentOrganizationId?: number;
  currentOrgRoles?: any;
  role: string;
  currentOrgVerified: boolean;
  firstDemoDone: boolean;
}

declare module 'next-auth' {
  interface Session extends DefaultSession {
    user: UserData;
    accessToken: string;
    tokenType: string;
  }

  interface User extends UserData {
    accessToken: string;
    tokenType: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    user: UserData;
    accessToken: string;
    tokenType: string;
  }
}
