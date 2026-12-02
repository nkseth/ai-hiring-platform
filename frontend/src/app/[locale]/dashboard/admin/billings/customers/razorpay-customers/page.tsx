import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import RazorpayCustomersListingPage from '@/features/admin/billings/customers/razorpay-customers/razorpay-customers-listing';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Razorpay Customers',
  description: 'Manage Razorpay customers and their billing details.'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function RazorpayPlansPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  //   AdminUsersCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Razorpay Customers'
            description='Manage Razorpay customer records and billing details.'
          />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={3} />
          }
        >
          <RazorpayCustomersListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
