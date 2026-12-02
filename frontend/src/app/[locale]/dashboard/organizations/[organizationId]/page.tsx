import FormCardSkeleton from '@/components/form-card-skeleton';
import PageContainer from '@/components/layout/page-container';
import { Suspense } from 'react';
import OrganizationViewPage from './view/page';

export const metadata = {
  title: 'Dashboard: Organization Details',
  description: 'View and edit organization details'
};

type PageProps = { params: Promise<{ organizationId: string }> };

export default async function Page({ params }: PageProps) {
  const { organizationId } = await params;
  return (
    <PageContainer scrollable>
      <div className='flex-1 space-y-4'>
        <Suspense fallback={<FormCardSkeleton />}>
          <OrganizationViewPage organizationId={organizationId} />
        </Suspense>
      </div>
    </PageContainer>
  );
}
