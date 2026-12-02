import { getCandidates } from '@/lib/actions/candidate';
import { cookies } from 'next/headers';
import CandidatesTableClient from './CandidatesTableClient';

interface CandidateListingProps {
  jobId: string;
}

/**
 * Get filter values from cookie-based cache
 * Since this is a server component, we use cookies to pass filter state
 */
async function getFiltersFromCookies(jobId: string) {
  const cookieStore = await cookies();
  const filtersCookie = cookieStore.get(`candidates_filters_${jobId}`);
  
  if (filtersCookie) {
    try {
      const parsed = JSON.parse(filtersCookie.value);
  
      return parsed;
    } catch {
      // Ignore parse errors, return defaults
    }
  }
  
  const defaults = {
    page: 1,
    perPage: 10,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  };
  

  
  return defaults;
}

export default async function CandidateListing({
  jobId
}: CandidateListingProps) {
  // Get filters from cookies (synchronized with localStorage on client)
  const filters = await getFiltersFromCookies(jobId);
  
  // Extract filter values
  const {
    page = 1,
    perPage = 10,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    riskStatus,
    overallScore,
    appliedDateFrom,
    appliedDateTo,
    stageFilters = [],
    questionnaireFilters = []
  } = filters;

  // Fetch data with filters (all sent in POST body)
  const requestFilters: any = {
    page,
    pageSize: perPage,
    sortBy,
    sortOrder
  };

  // Add optional filters only if they exist
  if (search) requestFilters.search = search;
  if (riskStatus) requestFilters.riskStatus = riskStatus;
  if (overallScore !== undefined && overallScore !== null) requestFilters.overallScore = overallScore;
  if (appliedDateFrom) requestFilters.appliedDateFrom = appliedDateFrom;
  if (appliedDateTo) requestFilters.appliedDateTo = appliedDateTo;
  
  // Add advanced filters
  if (stageFilters && stageFilters.length > 0) requestFilters.stageFilters = stageFilters;
  if (questionnaireFilters && questionnaireFilters.length > 0) requestFilters.questionnaireFilters = questionnaireFilters;

  const data = await getCandidates(Number.parseInt(jobId), requestFilters);
  

  const totalItems = data.data?.total || 0;
  const candidates = data.data?.candidates || [];

  return (
    <CandidatesTableClient
      candidates={candidates}
      totalItems={totalItems}
      jobId={jobId}
    />
  );
}
