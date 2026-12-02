import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { ErrorBoundary } from '@/components/error-boundary';
import { AssessmentCreationContent } from './components/assessment-creation-content';
import { AssessmentCreationSkeleton } from './components/assessment-creation-skeleton';
import { getAssessmentDetails } from '@/lib/actions/assessment';
import { AllQuestionCache } from '@/lib/searchparams';

export const metadata = {
  title: 'Create Assessment',
  description: 'Create a new assessment'
};

type PageProps = {
  params: Promise<{ assessmentId: string }>;
  searchParams: Promise<any>;
};

// Async content component for better error handling
async function AssessmentCreationWrapper({ assessmentId, searchParams }: { 
  assessmentId: string; 
  searchParams: any; 
}) {
  try {
    // Validate assessment ID
    const id = Number(assessmentId);
    if (isNaN(id) || id <= 0) {
      notFound();
    }

    // Parse search params for question cache
    AllQuestionCache.parse(searchParams);

    // Fetch assessment data with proper error handling
    const assessment = await getAssessmentDetails(id);
    
    // More detailed validation of assessment data
    if (!assessment || !assessment.assessment) {
      notFound();
    }

    return (
      <AssessmentCreationContent
        assessmentId={id}
        initialData={assessment}
      />
    );
  } catch (error) {
    // Re-throw the error to let ErrorBoundary handle it
    throw error;
  }
}

export default async function CreateAssessmentPage(props: PageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;

  return (
    <PageContainer scrollable={false}>
      <ErrorBoundary>
        <Suspense fallback={<AssessmentCreationSkeleton />}>
          <AssessmentCreationWrapper
            assessmentId={params.assessmentId}
            searchParams={searchParams}
          />
        </Suspense>
      </ErrorBoundary>
    </PageContainer>
  );
}
