import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { SettingsViewPage } from '@/features/admin/settings/admin-settings-view-page';

export const metadata = {
  title: 'Settings: HireFlow',
  description: 'Manage hireflow settings'
};

export default async function AdminSettingsPage() {
  return (
    <PageContainer scrollable={true}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Admin Settings'
            description='Manage HireFlow sttings'
          />
        </div>
        <Separator />
        <SettingsViewPage />
      </div>
    </PageContainer>
  );
}
