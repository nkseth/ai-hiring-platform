import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import OrganizationHealthListing from '@/features/admin/organization-health/components/organization-health-listing';
import { organizationHealthCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Organization Health',
  description: 'Monitor organization health and credits'
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function OrganizationHealthPage(props: PageProps) {
  const searchParams = await props.searchParams;
  organizationHealthCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Organization Health'
            description='Quickly diagnose issues per organization: credits, failures, and activity'
          />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={1} />
          }
        >
          <OrganizationHealthListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
