import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import CouponsListing from '@/features/admin/coupons/components/coupons-listing';
import { CreateCouponDialog } from '@/features/admin/coupons/components/create-coupon-dialog';
import { couponsCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Coupons',
  description: 'Manage coupons'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function CouponsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  couponsCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading title='Coupons' description='Manage discount coupons' />
          <CreateCouponDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={2} />
          }
        >
          <CouponsListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
