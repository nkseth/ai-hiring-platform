import VerifyUserView from '@/features/onboarding/verify-user-view';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Verify Your Account',
  description: 'Verify your email or phone number'
};

export default function VerifyUserPage() {
  return <VerifyUserView />;
}
