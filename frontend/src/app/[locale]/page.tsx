import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { type Locale } from '@/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const resolvedParams = await params;
  const { locale } = resolvedParams;
  const user: any = await auth();

  if (!user?.id) {
    return redirect(`/${locale}/auth/sign-in`);
  } else {
    redirect(`/${locale}/dashboard/overview`);
  }
}