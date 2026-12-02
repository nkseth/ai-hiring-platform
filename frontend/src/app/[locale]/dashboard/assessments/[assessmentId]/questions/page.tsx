import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';

import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { getAssessmentDetails } from '@/lib/actions/assessment';
import { AssessmentQuestionCache } from '@/lib/searchparams';
import QuestionsListingPage from '@/features/(assessments)/question/components/assessment-questions-listing';

export const metadata = {
  title: 'Assessment Questions',
  description: 'Manage assessment questions'
};

type PageProps = {
  params: Promise<{ assessmentId: string }>;
  searchParams: Promise<any>;
};

export default async function QuestionsPage(props: PageProps) {
  const { assessmentId } = await props.params;
  const searchParams = await props.searchParams;

  // Allow nested RSCs to access the search params
  AssessmentQuestionCache.parse(searchParams);

  // Get assessment details for the header
  const assessmentData = await getAssessmentDetails(
    Number.parseInt(assessmentId)
  );
  const assessment = assessmentData.assessment;

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <div className='space-y-1'>
            <Heading
              title={`${assessment?.assessment_name || 'Assessment'} - Questions`}
              description='Manage questions for this assessment'
            />
          </div>
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={6} rowCount={8} filterCount={3} />
          }
        >
          <QuestionsListingPage assessmentId={Number.parseInt(assessmentId)} />
        </Suspense>
      </div>
    </PageContainer>
  );
}
