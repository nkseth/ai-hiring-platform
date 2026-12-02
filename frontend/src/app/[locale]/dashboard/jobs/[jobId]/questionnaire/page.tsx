import { getJob } from '@/lib/actions/job';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { LocaleLink } from '@/components/locale-link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/get-dictionary';
import { questionnaireCache } from '@/lib/searchparams';
import QuestionnaireListing from '@/features/questionnaires/components/questionnaire-listing';
import { CreateQuestionnaireDialog } from '@/features/questionnaires/components/create-questionnaire-dialog';

export const metadata = {
  title: 'Job Questionnaires',
  description: 'Manage screening questions for job applications'
};

type PageProps = {
  params: Promise<{ jobId: string; locale: Locale }>;
  searchParams: Promise<any>;
};

export default async function JobQuestionnairesPage(props: PageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const jobId = Number.parseInt(params.jobId);
  const dictionary = await getDictionary(params.locale);

  questionnaireCache.parse(searchParams);
  

  try {
    const result = await getJob(jobId);
    const job = result.data;

    if (!job) {
      notFound();
    }

    return (
      <PageContainer scrollable={false}>
        <div className='flex flex-1 flex-col space-y-4'>
          <div className='flex items-start justify-between'>
            <div className='flex items-center space-x-2'>
              <LocaleLink href='/dashboard/jobs'>
                <Button variant='outline' size='sm' className='w-8 h-8 rounded-full p-0 flex items-center justify-center'>
                  <ArrowLeft className='h-4 w-4' />
                </Button>
              </LocaleLink>
              <Heading
                title={dictionary.questionnaire.jobQuestionnaire.title.replace('{jobTitle}', job.title)}
                description={dictionary.questionnaire.jobQuestionnaire.description}
              />
            </div>
            <div className='flex gap-2'>
              <CreateQuestionnaireDialog />
            </div>
          </div>

          <Separator />
          <Suspense
            fallback={<DataTableSkeleton columnCount={8} rowCount={10} />}
          >
            <QuestionnaireListing jobId={jobId} />
          </Suspense>
        </div>
      </PageContainer>
    );
  } catch (error) {
    notFound();
  }
}
