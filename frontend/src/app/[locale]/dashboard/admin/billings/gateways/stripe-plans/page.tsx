import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import StripePlansListingPage from '@/features/admin/billings/gateways/stripe-plans/stripe-plans-listing';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Stripe Plans',
  description: 'Manage Stripe subscription plans and pricing options.'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function StripePlansPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  //   AdminUsersCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Stripe Plans'
            description='Manage Stripe subscription plans and their configurations.'
          />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={3} />
          }
        >
          <StripePlansListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
