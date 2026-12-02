import { languagesCache } from '@/lib/searchparams';
import { columns } from './languages-table/columns';

import { getLanguages } from '@/lib/actions/admin/languages';
import { LanguagesTable } from './languages-table';

export default async function LanguagesListing() {
  // Get search params from cache
  const page = languagesCache.get('page') ?? 1;
  const pageSize = languagesCache.get('pageSize') ?? 10;
  const search = languagesCache.get('search') ?? undefined;
  const countryCode = languagesCache.get('countryCode') ?? undefined;
  const country = languagesCache.get('country') ?? undefined;
  const languageName = languagesCache.get('languageName') ?? undefined;
  const isNative = languagesCache.get('isNative') ?? undefined;
  const isPrimary = languagesCache.get('isPrimary') ?? undefined;
  const isActive = languagesCache.get('isActive') ?? undefined;
  const priority = languagesCache.get('priority') ?? undefined;
  const sortBy = languagesCache.get('sortBy') ?? 'createdAt';
  const sortOrder = languagesCache.get('sortOrder') ?? 'desc';

  // Fetch data with filters
  const data = await getLanguages({
    page,
    pageSize,
    search,
    countryCode,
    country,
    languageName,
    isNative,
    isPrimary,
    isActive,
    priority,
    sortBy,
    sortOrder
  });

  const languages = data.data || [];
  const pagination = data.pagination || { total: 0, page: 1, pageSize: 10, totalPages: 0 };
  const pageCount = pagination.totalPages || Math.ceil(pagination.total / pagination.pageSize) || 0;

  return (
    <LanguagesTable
      data={languages}
      columns={columns}
      pageCount={pageCount}
    />
  );
}