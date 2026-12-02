import { getJob } from '@/lib/actions/job';
import { notFound } from 'next/navigation';
import JobForm from './job-form';
import type { Job } from '@/types/job';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

type JobViewPageProps = {
  jobId: string;
  locale: Locale;
};

export default async function JobViewPage({ jobId, locale }: JobViewPageProps) {
  const dictionary = await getDictionary(locale);
  let job = null;
  let pageTitle = dictionary.jobs.createNewJob;

  if (jobId !== 'new') {
    try {
      const response = await getJob(Number(jobId));
      if (!response) {
        notFound();
      }
      job = response.data
      pageTitle = `${dictionary.jobs.editJob}: ${job.title}`;
    } catch (error) {
      notFound();
    }
  }

  return <JobForm initialData={job as Job | null} pageTitle={pageTitle} />;
}
