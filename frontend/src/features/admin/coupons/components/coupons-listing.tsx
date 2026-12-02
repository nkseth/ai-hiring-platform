import { getCoupons } from '@/lib/actions/admin/coupon';
import { couponsCache } from '@/lib/searchparams';
import { columns } from './coupons-table/columns';
import { CouponsTable } from './coupons-table';

export default async function CouponsListing() {
  // Get search params from cache
  const page = couponsCache.get('page');
  const perPage = couponsCache.get('perPage');
  const uniqueId = couponsCache.get('uniqueId');
  const isActive = couponsCache.get('isActive');
  const sortBy = couponsCache.get('sortBy');
  const sortOrder = couponsCache.get('sortOrder');

  // Fetch data with filters
  const filters: any = {
    page,
    pageSize: perPage,
    uniqueId,
    isActive,
    sortBy,
    sortOrder
  };

  const data = await getCoupons(filters);

  const totalItems = data.pagination?.total || 0;
  const coupons = data.data || [];

  return (
    <CouponsTable data={coupons} totalItems={totalItems} columns={columns} />
  );
}
