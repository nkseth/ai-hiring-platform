import { auth } from '@/auth';
import { redirect } from 'next/navigation';

export default async function Dashboard() {
  const user: any = await auth();

  if (!user?.id) {
    return redirect('/auth/sign-in');
  }

  redirect('/dashboard/overview');
}
