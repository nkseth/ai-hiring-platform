import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { getAssessmentDetails } from '@/lib/actions/assessment';
import CreateAssessmentForm from '@/features/(assessments)/assessment/components/create/create-assessment-form';
import { AllQuestionCache } from '@/lib/searchparams';

export const metadata = {
  title: 'Edit Assessment',
  description: 'Edit assessment details and questions'
};

type PageProps = {
  params: Promise<{ assessmentId: string }>;
  searchParams: Promise<any>;
};

export default async function EditAssessmentPage(props: PageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;

  AllQuestionCache.parse(searchParams);
  const assessment = await getAssessmentDetails(Number(params.assessmentId));

  return (
    <PageContainer scrollable={true}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <div className='space-y-1'>
            <div className='flex items-center gap-2'>
              <LocaleLink href='/dashboard/assessments'>
                <Button variant='ghost' size='sm'>
                  <ArrowLeft className='mr-2 h-4 w-4' />
                  Back to assessments
                </Button>
              </LocaleLink>
            </div>
            <Heading
              title='Edit Assessment'
              description='Modify your assessment details and questions'
            />
          </div>
        </div>
        <Separator />
        <CreateAssessmentForm
          assessmentId={Number(params.assessmentId)}
          initialData={assessment}
          mode='edit'
        />
      </div>
    </PageContainer>
  );
}
