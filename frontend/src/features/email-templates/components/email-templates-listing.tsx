import { getEmailTemplates } from '@/lib/actions/email-template';
import { emailTemplatesCache } from '@/lib/searchparams';
import { EmailTemplatesTable } from './email-templates-table';
import { columns } from './email-templates-table/columns';

export default async function EmailTemplatesListing() {
  const page = emailTemplatesCache.get('page');
  const pageSize = emailTemplatesCache.get('pageSize');
  const search = emailTemplatesCache.get('search');
  const category = emailTemplatesCache.get('category');
  const sortBy = emailTemplatesCache.get('sortBy');
  const sortOrder = emailTemplatesCache.get('sortOrder');

  const filters = {
    page,
    pageSize,
    search: search ?? undefined,
    category: category ?? undefined,
    sortBy: sortBy as 'id' | 'createdAt' | 'updatedAt' | 'name' | undefined,
    sortOrder
  };

  const data = await getEmailTemplates(filters);

  const totalItems = data?.pagination?.total ?? 0;
  const templates = data?.data ?? [];

  return (
    <EmailTemplatesTable
      data={templates}
      totalItems={totalItems}
      columns={columns}
    />
  );
}
