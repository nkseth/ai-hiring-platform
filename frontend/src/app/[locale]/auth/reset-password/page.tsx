import ResetPasswordView from '@/features/auth/components/reset-password-view';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Reset Password',
  description: 'Create a new password'
};

export default function ResetPasswordPage() {
  return <ResetPasswordView />;
}
