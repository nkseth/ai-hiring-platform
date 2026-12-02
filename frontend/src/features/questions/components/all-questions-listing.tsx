import { AllQuestionCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';

import { getAllQuestions } from '@/lib/actions/question';
import { AllQuestionsTable } from './questions-table';

export default async function AllQuestionsListingPage() {
  // Get search params from cache with error handling
  const page = AllQuestionCache.get('page') || 1;
  const search = AllQuestionCache.get('search') || undefined;
  const pageLimit = AllQuestionCache.get('pageSize') || 10;
  const level = AllQuestionCache.get('level') || undefined; // Changed from difficulty
  const question_type = AllQuestionCache.get('question_type') || 2; // Changed from type
  const category = AllQuestionCache.get('category') || undefined;
  const is_public = AllQuestionCache.get('is_public') || undefined; // Changed from visibility
  const use_count = AllQuestionCache.get('use_count') || undefined; // Added use_count
  const assessment_id = AllQuestionCache.get('assessment_id') || undefined; // Added assessment_id
  const sortBy = AllQuestionCache.get('sortBy') || undefined;
  const sortOrder = AllQuestionCache.get('sortOrder') || undefined;

  const filters = {
    page: Math.max(1, page),
    pageSize: Math.min(100, Math.max(1, pageLimit)),
    search: search?.trim(),
    level, // Changed from difficulty
    question_type, // Changed from type
    category,
    is_public, // Changed from visibility
    use_count, // Added use_count
    assessment_id, // Added assessment_id
    sortBy,
    sortOrder
  };

  console.log('All questions filters being sent:', filters);

  const data = await getAllQuestions(filters);
  console.log('All questions filters being sent:', data);

  const totalQuestions = data?.pagination?.total ?? 0;
  const questions = data?.questions ?? [];

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={6} rowCount={10} />}>
      <AllQuestionsTable data={questions} totalItems={totalQuestions} />
    </Suspense>
  );
}
