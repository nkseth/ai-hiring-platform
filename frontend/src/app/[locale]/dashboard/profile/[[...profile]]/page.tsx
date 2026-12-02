import ProfileViewPage from '@/features/profile/components/profile-view-page';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: 'Dashboard : Profile'
};

interface PageProps {
  params: Promise<{ locale: Locale }>;
}

export default async function Page({ params }: PageProps) {
  return <ProfileViewPage params={params} />;
}
