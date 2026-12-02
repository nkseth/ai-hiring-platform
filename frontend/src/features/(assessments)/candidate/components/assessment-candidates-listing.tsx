import { AssessmentCandidateCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { CandidatesTable } from './assessment-candidate-table';
import { getAssessmentCandidates } from '@/lib/actions/assessment';

interface CandidatesListingPageProps {
  assessmentId: number;
}

export default async function CandidatesListingPage({
  assessmentId
}: CandidatesListingPageProps) {
  try {
    // Get search params from cache with error handling
    const page = AssessmentCandidateCache.get('page') || 1;
    const search = AssessmentCandidateCache.get('search') || undefined;
    const pageLimit = AssessmentCandidateCache.get('pageSize') || 10;
    const status = AssessmentCandidateCache.get('status') || undefined;
    const sortBy = AssessmentCandidateCache.get('sortBy') || undefined;
    const sortOrder = AssessmentCandidateCache.get('sortOrder') || undefined;

    const filters = {
      page: Math.max(1, page),
      pageSize: Math.min(100, Math.max(1, pageLimit)),
      search: search?.trim(),
      status,
      sortBy,
      sortOrder
    };

    const data = await getAssessmentCandidates(filters, assessmentId);

    const totalCandidates = data.pagination.total || 0;
    const candidates = data.candidates || [];
    console.log(candidates);
    return (
      <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
        <CandidatesTable data={candidates} totalItems={totalCandidates} />
      </Suspense>
    );
  } catch (error) {
    console.error('Error in CandidatesListingPage:', error);
    return (
      <Alert variant='destructive'>
        <AlertTriangle className='h-4 w-4' />
        <AlertDescription>
          Failed to load candidates. Please try refreshing the page.
        </AlertDescription>
      </Alert>
    );
  }
}
