import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { CreateJobCategoryDialog } from '@/features/admin/admin-settings/job-categories/components/create-job-category-dialog';
import JobCategoriesListing from '@/features/admin/admin-settings/job-categories/components/job-categories-listing';
import { jobCategoriesCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Job Categories',
  description: 'Manage job categories'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function JobCategoriesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  jobCategoriesCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading title='Job Categories' description='Manage job categories' />
          <CreateJobCategoryDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={5} rowCount={8} filterCount={2} />
          }
        >
          <JobCategoriesListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
