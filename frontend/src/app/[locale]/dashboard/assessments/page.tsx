import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import AssessmentsListingPage from '@/features/(assessments)/assessment/components/assessment-listing';
import { CreateAssessmentButton } from '@/features/(assessments)/assessment/components/create-assessment-button';
import { AssessmentCache } from '@/lib/searchparams';
import { PlusIcon } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { Suspense } from 'react';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: 'Dashboard: Assessments',
  description: 'Manage assessments'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<any>;
};

export default async function AssessmentPage(props: PageProps) {
  const { params, searchParams } = props;
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const dictionary = await getDictionary(resolvedParams.locale);
  
  // Allow nested RSCs to access the search params
  AssessmentCache.parse(resolvedSearchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.assessments.title}
            description={dictionary.assessments.description}
          />
          <div className='flex gap-2'>
            <LocaleLink href={'/dashboard/assessments/create-question'}>
              <Button variant={'outline'}>
                <PlusIcon className='h-4 w-4' />
                {dictionary.assessments.createQuestion}
              </Button>
            </LocaleLink>
            <CreateAssessmentButton />
          </div>
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={2} />
          }
        >
          <AssessmentsListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
