import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { CreateJobTypeDialog } from '@/features/admin/admin-settings/job-types/components/create-job-type-dialog';
import JobTypesListing from '@/features/admin/admin-settings/job-types/components/job-type-listing';
import { CreateDocumentDialog } from '@/features/admin/admin-settings/required-documents/components/create-required-document';
import DocumentListingPage from '@/features/admin/admin-settings/required-documents/components/required-documents-listing';
import { RequiredDocumentsCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Required Documents',
  description: 'Manage Required Documents based on countries'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function RequiredDocsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  RequiredDocumentsCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Required Documents'
            description='Manage Required Documents based on countries'
          />
          <CreateDocumentDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={4} rowCount={8} filterCount={2} />
          }
        >
          <DocumentListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
