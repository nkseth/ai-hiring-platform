import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import CreditTransactionListingPage from '@/features/billing/components/credit-transaction-listing';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';
import { Suspense } from 'react';

export const metadata = {
  title: 'Credit Transactions',
  description: 'View credit transaction history and analytics'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
};

export default async function CreditsPage(props: PageProps) {
  const params = await props.params;
  const dictionary = await getDictionary(params.locale);
  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.billing.creditTransactions}
            description={dictionary.billing.credits.usageAnalytics}
          />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={6} rowCount={8} filterCount={2} />
          }
        >
          <CreditTransactionListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}