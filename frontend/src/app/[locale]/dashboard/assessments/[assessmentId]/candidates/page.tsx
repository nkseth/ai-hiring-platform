import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';

import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { AssessmentCandidateCache } from '@/lib/searchparams';
import { getAssessmentDetails } from '@/lib/actions/assessment';
import { CandidatesPageHeader } from '@/features/(assessments)/candidate/components/candidate-page-header';
import CandidatesListingPage from '@/features/(assessments)/candidate/components/assessment-candidates-listing';

export const metadata = {
  title: 'Assessment Candidates',
  description: 'Manage assessment candidates'
};

type PageProps = {
  params: Promise<{ assessmentId: string }>;
  searchParams: Promise<any>;
};

export default async function CandidatesPage(props: PageProps) {
  const { assessmentId } = await props.params;
  const searchParams = await props.searchParams;

  // Allow nested RSCs to access the search params
  AssessmentCandidateCache.parse(searchParams);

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
              title={`${assessment?.assessment_name || 'Assessment'} - Candidates`}
              description='Manage candidates for this assessment'
            />
          </div>
          <CandidatesPageHeader assessment={assessment} />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={2} />
          }
        >
          <CandidatesListingPage assessmentId={Number.parseInt(assessmentId)} />
        </Suspense>
      </div>
    </PageContainer>
  );
}
