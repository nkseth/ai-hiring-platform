import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import SubscriptionHistoryListingPage from '@/features/billing/components/subscription-history-listing';
import { Suspense } from 'react';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: 'Subscription History',
  description: 'View subscription history and details'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
}

export default async function SubscriptionHistoryPage({ params }: PageProps) {
  const resolvedParams = await params;
  const dictionary = await getDictionary(resolvedParams.locale);
  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.billing.subscriptionHistory.title}
            description={dictionary.billing.subscriptionHistory.description}
          />
        </div>
        <Separator />
        <Suspense
          fallback={
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="h-6 bg-muted rounded w-48 animate-pulse" />
                <DataTableSkeleton columnCount={7} rowCount={8} filterCount={2} />
              </div>
            </div>
          }
        >
          <SubscriptionHistoryListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
