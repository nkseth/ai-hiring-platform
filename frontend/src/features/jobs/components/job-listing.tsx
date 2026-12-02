import { getJobs, getJobFilterMetadata } from '@/lib/actions/job';
import { jobsCache } from '@/lib/searchparams';
import { JobTable } from './job-table';

export default async function JobListingPage() {
  // Get search params from cache with error handling
  const page = jobsCache.get('page') || 1;
  const pageSize = jobsCache.get('pageSize') || 10;
  const search = jobsCache.get('search') || undefined;
  const status = jobsCache.get('status') || undefined;
  const sortBy = jobsCache.get('sortBy') || undefined;
  const sortOrder = jobsCache.get('sortOrder') || undefined;
  const location = jobsCache.get('location') || undefined;
  const jobType = jobsCache.get('jobType') || undefined;
  const jobCategory = jobsCache.get('jobCategory') || undefined;
  const orgHiringFlowId = jobsCache.get('orgHiringFlowId') || undefined;
  const expiryDate = jobsCache.get('expiryDate') || undefined;

  const filters = {
    page,
    pageSize,
    search,
    status,
    sortBy,
    sortOrder,
    location,
    jobType,
    jobCategory,
    orgHiringFlowId,
    expiryDate
  };

  // Fetch jobs and filter metadata in parallel
  const [jobsData, filterMetadata] = await Promise.allSettled([
    getJobs(filters),
    getJobFilterMetadata()
  ]);

  // Process jobs data
  let totalJobs = 0;
  let jobs = [];
  let jobsError = null;

  if (jobsData.status === 'fulfilled') {
    totalJobs = typeof jobsData.value.total === 'number' ? jobsData.value.total : 0;
    jobs = Array.isArray(jobsData.value.jobs) ? jobsData.value.jobs : [];
  } else {
    jobsError = 'Failed to load jobs';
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
    <JobTable
      data={jobs}
      totalItems={totalJobs}
      loading={false}
      error={jobsError}
      filterOptions={filterOptions}
    />
  );
}
