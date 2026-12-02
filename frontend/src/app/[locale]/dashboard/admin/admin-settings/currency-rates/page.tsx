import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { CreateCurrencyRateDialog } from '@/features/admin/admin-settings/currency-rates/components/create-currency-rate-dialog';
import CurrencyRatesListing from '@/features/admin/admin-settings/currency-rates/components/currency-rate-listing';
import { currencyRatesCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Currency Rates',
  description: 'Manage currency rates'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function CurrencyRatesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  currencyRatesCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading title='Currency Rates' description='Manage currency rates' />
          <CreateCurrencyRateDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={5} rowCount={8} filterCount={2} />
          }
        >
          <CurrencyRatesListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
