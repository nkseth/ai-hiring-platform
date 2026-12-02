import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import AllQuestionsListingPage from '@/features/questions/components/all-questions-listing';

import { AllQuestionCache } from '@/lib/searchparams';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';
import { PlusIcon } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { Suspense } from 'react';

export const metadata = {
  title: 'Questions Bank',
  description: 'Manage all questions'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<any>;
};

export default async function QuestionsPage(props: PageProps) {
  const [params, searchParams] = await Promise.all([
    props.params,
    props.searchParams
  ]);

  const dictionary = await getDictionary(params.locale);
  
  // Allow nested RSCs to access the search params
  AllQuestionCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.questions.title}
            description={dictionary.questions.description}
          />
          <LocaleLink href={'/dashboard/assessments/create-question'}>
            <Button>
              <PlusIcon className='h-4 w-4' />
              {dictionary.questions.createQuestion}
            </Button>
          </LocaleLink>
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={6} rowCount={8} filterCount={4} />
          }
        >
          <AllQuestionsListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
