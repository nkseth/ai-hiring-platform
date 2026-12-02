import { getInvites } from '@/lib/actions/member';
import { InviteCache } from '@/lib/searchparams';
import { InviteTable } from './invite-table';
import { columns } from './invite-table/columns';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';

export default async function InviteListingPage() {
  // Showcasing the use of search params cache in nested RSCs
  const page = InviteCache.get('page') || 1;
  const search = InviteCache.get('search') || undefined;
  const pageSize = InviteCache.get('pageSize') || 1;
  const status = InviteCache.get('status') || 'PENDING';
  const createdAt = InviteCache.get('createdAt') || undefined;

  const filters = {
    page,
    pageSize,
    status,
    search,
    createdAt
  };

  const data = await getInvites(filters);

  const totalInvites = data?.pagination?.total ?? 0;
  const invites = data?.data ?? [];

  return (
    <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
      <InviteTable data={invites} totalItems={totalInvites} columns={columns} />
    </Suspense>
  );
}
