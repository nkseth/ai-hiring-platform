import PageContainer from '@/components/layout/page-container';

import { Heading } from '@/components/ui/heading';
import { CreateHiringFlowDialog } from '@/components/ui/hiring-flow/create-hiring-flow-dialog';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import HiringFlowListing from '@/features/hiring-flow/components/hiring-flow-listing';
import { hiringFlowCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: 'Dashboard: Hiring Flow',
  description: 'Manage your hiring flow'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<any>;
};

export default async function Page(props: PageProps) {
  const resolvedParams = await props.params;
  const dictionary = await getDictionary(resolvedParams.locale);
  const searchParams = await props.searchParams;
  hiringFlowCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.hiringFlow.title}
            description={dictionary.hiringFlow.hiringStagesDescription}
          />
          <CreateHiringFlowDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={5} rowCount={8} filterCount={2} />
          }
        >
          <HiringFlowListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
