import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { bulkActionsCache } from '@/lib/searchparams';
import type { SearchParams } from 'nuqs/server';
import { BulkActionsListingAll } from '@/features/bulk-actions/components/bulk-actions-listing-all';
import { getDictionary } from '@/i18n/get-dictionary';
import type { Locale } from '@/i18n/config';

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
};

export default async function BulkActionsPage(props: PageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const dict = await getDictionary(params.locale);

  bulkActionsCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <div className='flex items-center space-x-2'>
            <Heading
              title={dict.bulkActions.title}
              description={dict.bulkActions.description}
            />
          </div>
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={2} />
          }
        >
          <BulkActionsListingAll />
        </Suspense>
      </div>
    </PageContainer>
  );
}
