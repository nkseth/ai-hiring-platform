export interface Invite {
  id: number;
  email: string;
  status: string;
  orgId: number;
  userId: number | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    avatar: string | null;
  } | null;
  creator: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    avatar: string | null;
  } | null;
}
