import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import AdminUsersListing from '@/features/admin/admin-users/components/admin-users-listing';
import { CreateUserDialog } from '@/features/admin/admin-users/components/create-user-dialog';

import { AdminUsersCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: All Users',
  description: 'Manage Users'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function AdminUsersPage(props: PageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params
  AdminUsersCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='All Users'
            description='Manage Users and their details'
          />
          <CreateUserDialog />
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={7} rowCount={8} filterCount={3} />
          }
        >
          <AdminUsersListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
