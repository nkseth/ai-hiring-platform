import { redirect } from 'next/navigation';
import { auth } from '@/auth';

export default async function OverviewPage() {
  // Get authentication session
  const session = await auth();
  
  if (!session?.user) {
    redirect('/auth/sign-in');
  }

  // This page will be rendered by the layout with parallel routes
  // The verification check is now handled by middleware with bypass logic
  return null;
}