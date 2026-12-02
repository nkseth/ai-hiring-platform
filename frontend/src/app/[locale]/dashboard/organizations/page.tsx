import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import type { SearchParams } from 'nuqs/server';
import { Suspense } from 'react';
import OrganizationListingPage from '@/features/organizations/components/organization-listing';
import { organizationsCache } from '@/lib/searchparams';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: 'Dashboard: Organizations',
  description: 'Manage your organizations'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: PageProps) {
  const [searchParams, params] = await Promise.all([props.searchParams, props.params]);
  const dictionary = await getDictionary(params.locale);
  // Allow nested RSCs to access the search params (in a type-safe way)
  organizationsCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.organizations.title}
            description={dictionary.organizations.description}
          />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={5} rowCount={8} filterCount={2} />
          }
        >
          <OrganizationListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
