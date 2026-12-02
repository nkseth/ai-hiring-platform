import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { CreateLanguageDialog } from '@/features/admin/admin-settings/languages/components/create-language-dialog';
import LanguagesListing from '@/features/admin/admin-settings/languages/components/languages-listing';

import { languagesCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Languages',
  description: 'Manage languages'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function LanguagesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  languagesCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading title='Languages' description='Manage system languages' />
          <CreateLanguageDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={8} rowCount={10} filterCount={3} />
          }
        >
          <LanguagesListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}