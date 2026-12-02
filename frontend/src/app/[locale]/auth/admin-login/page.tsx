import TempLoginAsUserViewPage from '@/features/auth/components/temp-login-as-user-view';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Authentication | Temp Login',
  description: 'Sign In page for Temp user.'
};

export default async function Page() {
  return <TempLoginAsUserViewPage />;
}
