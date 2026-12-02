import PageContainer from '@/components/layout/page-container';
import { UserProfile } from './user-profile';
import { Heading } from '@/components/ui/heading';
import { ChangePasswordDialog } from './change-password-dialog';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

interface Props {
  params: Promise<{ locale: Locale }>;
}

export default async function ProfileViewPage({ params }: Props) {
  const resolvedParams = await params;
  const dictionary = await getDictionary(resolvedParams.locale);
  
  return (
       <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.profile.title}
            description={dictionary.profile.description}
          />
          <ChangePasswordDialog />
        </div>
        <UserProfile />
      </div>
    </PageContainer>
  );
}

