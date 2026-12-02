import { getMembers } from '@/lib/actions/member';
import { MemberTable } from './member-table';
import { columns } from './member-table/columns';
import { MembersCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';

export default async function MemberListingPage() {

    // Get search params from cache with error handling
    const page = MembersCache.get('page') || 1;
    const search = MembersCache.get('search') || undefined;
    const pageLimit = MembersCache.get('pageSize') || 10;
    const permission = MembersCache.get('permission') || undefined;
    const role = MembersCache.get('role') || undefined;
    const sortBy = MembersCache.get('sortBy') || undefined;
    const sortOrder = MembersCache.get('sortOrder') || undefined;
    const createdAt = MembersCache.get('createdAt') || undefined;

    const filters = {
      page: Math.max(1, page),
      pageSize: Math.min(100, Math.max(1, pageLimit)),
      search: search?.trim(),
      permission: permission?.toString(),
      role,
      sortBy,
      sortOrder,
      createdAt
    };

    const data = await getMembers(filters);
    // Handle the new response format
    if (!data.success) {
      // Return empty state when there's an error
      return (
        <Suspense fallback={<DataTableSkeleton columnCount={6} rowCount={10} />}>
          <MemberTable
            data={[]}
            totalItems={0}
            columns={columns}
            pagination={{ 
              page: 1, 
              pageSize: 10, 
              totalPages: 0, 
              totalItems: 0 
            }}
          />
        </Suspense>
      );
    }

    // Extract data from the success response
    const members = data.data || [];
    const paginationData = data.pagination || { total: 0, page: 1, pageSize: 10, totalPages: 0 };
    
    // Transform pagination to match the expected interface
    const pagination = {
      page: paginationData.page,
      pageSize: paginationData.pageSize,
      totalPages: paginationData.totalPages,
      totalItems: paginationData.total // Map 'total' to 'totalItems'
    };
    
    const totalMembers = pagination.totalItems;

    return (
      <Suspense fallback={<DataTableSkeleton columnCount={6} rowCount={10} />}>
        <MemberTable
          data={members}
          totalItems={totalMembers}
          columns={columns}
          pagination={pagination}
        />
      </Suspense>
    );
}
