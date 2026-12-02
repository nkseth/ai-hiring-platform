import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { getFavoriteQuestionLists } from '@/lib/actions/question';
import { QuestionGroupTable } from './question-group-table';

export default async function FavoriteQuestionListListing() {
  const res = await getFavoriteQuestionLists();

  const lists = res.success ? res.data || [] : [];
  const totalLists = lists.length;

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={4} rowCount={8} />}>
      <QuestionGroupTable data={lists} totalItems={totalLists} />
    </Suspense>
  );
}
