import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { QuestionForm } from '@/features/(assessments)/assessment/components/create-question/question-form';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: 'Create Question',
  description: 'Create a new Question'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
};

export default async function CreateQuestionPage(props: PageProps) {
  const params = await props.params;
  const dictionary = await getDictionary(params.locale);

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
              title= {dictionary.questions.createQuestion}
              description='Configure your question details'
            />
          </div>
        </div>
        <Separator />

        <QuestionForm />
      </div>
    </PageContainer>
  );
}
