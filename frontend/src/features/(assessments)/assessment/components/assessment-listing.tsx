import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { AssessmentCache } from '@/lib/searchparams';
import { getAssessments } from '@/lib/actions/assessment';
import { AssessmentsTable } from './assessment-table';

export default async function AssessmentsListingPage() {
  // Get search params from cache with error handling
  const page = AssessmentCache.get('page') || 1;
  const search = AssessmentCache.get('search') || undefined;
  const pageLimit = AssessmentCache.get('pageSize') || 10;
  const assessment_type = AssessmentCache.get('assessment_type') || undefined;
  const assessment_status =
    AssessmentCache.get('assessment_status') || undefined;
  const is_active = AssessmentCache.get('is_active') || undefined;
  const is_proctored = AssessmentCache.get('is_proctored') || undefined;
  const show_result = AssessmentCache.get('show_result') || undefined;
  const assessment_start_time = AssessmentCache.get('assessment_start_time') || undefined;

  const ordering = AssessmentCache.get('ordering') || undefined;

  // Legacy params for backward compatibility
  const status = AssessmentCache.get('status') || undefined;
  const sortBy = AssessmentCache.get('sortBy') || undefined;
  const sortOrder = AssessmentCache.get('sortOrder') || undefined;

  // Pass raw values to API - date conversion will happen there
  const filters = {
    page: Math.max(1, page),
    pageSize: Math.min(100, Math.max(1, pageLimit)),
    search: search?.trim(),
    assessment_type,
    assessment_status,
    is_active,
    is_proctored,
    show_result,
    assessment_start_time,
    ordering,
    status,
    sortBy,
    sortOrder
  };

  const data = await getAssessments(filters);

  const totalAssessments = data?.pagination?.total ?? 0;
  const assessments = data?.assessments ?? [];

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
      <AssessmentsTable data={assessments} totalItems={totalAssessments} />
    </Suspense>
  );
}
