import { getJobRequests } from '@/lib/actions/job-request';
import { getJobFilterMetadata } from '@/lib/actions/job';
import { jobRequestsCache } from '@/lib/searchparams';
import { JobRequestTable } from './job-request-table';

export default async function JobRequestListingPage() {
  // Get search params from cache with error handling
  const page = jobRequestsCache.get('page') || 1;
  const pageSize = jobRequestsCache.get('pageSize') || 10;
  const search = jobRequestsCache.get('search') || undefined;
  const status = jobRequestsCache.get('status') || undefined;
  const sortBy = jobRequestsCache.get('sortBy') || undefined;
  const sortOrder = jobRequestsCache.get('sortOrder') || undefined;
  const location = jobRequestsCache.get('location') || undefined;
  const jobType = jobRequestsCache.get('jobType') || undefined;
  const jobCategory = jobRequestsCache.get('jobCategory') || undefined;

  const filters = {
    page,
    pageSize,
    search,
    status,
    sortBy,
    sortOrder,
    location,
    jobType,
    jobCategory
  };

  // Fetch job requests and filter metadata in parallel
  const [jobRequestsData, filterMetadata] = await Promise.allSettled([
    getJobRequests(filters),
    getJobFilterMetadata()
  ]);

  // Process job requests data
  let totalJobRequests = 0;
  let jobRequests = [];
  console.log(jobRequestsData)

  if (jobRequestsData.status === 'fulfilled') {
    // Map the nested API response structure: value.data.pagination.total and value.data.jobRequests
    const responseData = jobRequestsData.value?.data;
    totalJobRequests = typeof responseData?.pagination?.total === 'number' ? responseData.pagination.total : 0;
    jobRequests = Array.isArray(responseData?.jobRequests) ? responseData.jobRequests : [];
  }

  // Process filter metadata
  let filterOptions = {
    jobCategoryOptions: [] as { label: string; value: string }[],
    jobTypeOptions: [] as { label: string; value: string }[],
    locationOptions: [] as { label: string; value: string }[]
  };

  if (filterMetadata.status === 'fulfilled') {
    filterOptions = filterMetadata.value;
  }

  return (
    <JobRequestTable
      data={jobRequests}
      totalItems={totalJobRequests}
      filterOptions={filterOptions}
    />
  );
}
