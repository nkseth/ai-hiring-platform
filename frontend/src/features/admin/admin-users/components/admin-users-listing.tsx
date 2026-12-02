import { AdminUsersCache } from '@/lib/searchparams';
import { getAdminUsers } from '@/lib/actions/admin/admin-user';
import { AdminUsersTable } from './admin-users-table';

export default async function AdminUsersListing() {
  // Get search params from cache
  const page = AdminUsersCache.get('page');
  const pageSize = AdminUsersCache.get('pageSize');
  const search = AdminUsersCache.get('search');
  const role = AdminUsersCache.get('role');
  const sortBy = AdminUsersCache.get('sortBy');
  const title = AdminUsersCache.get('title');
  const claimed = AdminUsersCache.get('claimed');
  const sortOrder = AdminUsersCache.get('sortOrder');
  const createdAt = AdminUsersCache.get('createdAt');
  const emailVerified = AdminUsersCache.get('emailVerified');
  const mobileVerified = AdminUsersCache.get('mobileVerified');
  const accountStatus = AdminUsersCache.get('accountStatus');

  // Fetch data with filters
  const filters: any = {
    page,
    pageSize,
    sortBy,
    sortOrder,
    title,
    role,
    claimed,
    createdAt,
    emailVerified,
    mobileVerified,
    accountStatus,
    search
  };

  const data = await getAdminUsers(filters);
  const totalItems = data.pagination?.total || 0;
  const users = data.data || [];
  
  return <AdminUsersTable data={users} totalItems={totalItems} />;
}
