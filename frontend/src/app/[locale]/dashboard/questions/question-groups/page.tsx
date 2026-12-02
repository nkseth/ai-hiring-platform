import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import FavoriteQuestionListListing from '@/features/questions/components/favorite-question-list-listing';
import { CreateFavoriteListDialog } from '@/features/questions/components/create-favorite-list-dialog';
import { Suspense } from 'react';

export const metadata = {
  title: 'Question Groups',
  description: 'Manage favorite question lists'
};

export default async function QuestionGroupsPage() {
  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Question Groups'
            description='Manage your favorite question lists'
          />
          <CreateFavoriteListDialog />
        </div>
        <Separator />
        <Suspense fallback={<DataTableSkeleton columnCount={5} rowCount={8} />}>
          <FavoriteQuestionListListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
