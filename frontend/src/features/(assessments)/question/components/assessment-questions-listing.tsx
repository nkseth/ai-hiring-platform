import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { AssessmentQuestionCache } from '@/lib/searchparams';
import { getAssessmentQuestions } from '@/lib/actions/assessment';
import { QuestionsTable } from './assessment-question-table';

interface QuestionsListingPageProps {
  assessmentId: number;
}

export default async function QuestionsListingPage({
  assessmentId
}: QuestionsListingPageProps) {
  try {
    // Get search params from cache with error handling
    const page = AssessmentQuestionCache.get('page') || 1;
    const search = AssessmentQuestionCache.get('search') || undefined;
    const pageLimit = AssessmentQuestionCache.get('pageSize') || 10;
    const difficulty = AssessmentQuestionCache.get('difficulty') || undefined;
    const type = AssessmentQuestionCache.get('type') || undefined;
    const category = AssessmentQuestionCache.get('category') || undefined;
    const sortBy = AssessmentQuestionCache.get('sortBy') || undefined;
    const sortOrder = AssessmentQuestionCache.get('sortOrder') || undefined;

    const filters = {
      page: Math.max(1, page),
      pageSize: Math.min(100, Math.max(1, pageLimit))
      // search: search?.trim(),
      // difficulty,
      // type,
      // category,
      // sortBy,
      // sortOrder
    };

    console.log('Question filters being sent:', filters);

    const data = await getAssessmentQuestions(assessmentId, filters);

    const totalQuestions = data.pagination.total || 0;
    const questions = data.questions || [];

    return (
      <Suspense fallback={<DataTableSkeleton columnCount={5} rowCount={10} />}>
        <QuestionsTable data={questions} totalItems={totalQuestions} />
      </Suspense>
    );
  } catch (error) {
    console.error('Error in QuestionsListingPage:', error);
    return (
      <Alert variant='destructive'>
        <AlertTriangle className='h-4 w-4' />
        <AlertDescription>
          Failed to load questions. Please try refreshing the page.
        </AlertDescription>
      </Alert>
    );
  }
}
