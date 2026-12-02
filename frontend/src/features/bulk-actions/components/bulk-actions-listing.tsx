import { listBulkActions } from '@/lib/actions/bulk-operations';
import { bulkActionsCache } from '@/lib/searchparams';
import { BulkActionTable } from './bulk-action-table';

interface BulkActionsListingProps {
  jobId: number;
}

export async function BulkActionsListing({ jobId }: BulkActionsListingProps) {
  const page = bulkActionsCache.get('page') || 1;
  const perPage = bulkActionsCache.get('perPage') || 10;
  const search = bulkActionsCache.get('search') || undefined;
  const status = bulkActionsCache.get('status') || undefined;
  const actionType = bulkActionsCache.get('actionType') || undefined;

  let totalItems = 0;
  let items: any[] = [];
  let error: string | undefined;

  try {
    const result = await listBulkActions({
      jobId,
      status: status as any,
      actionType: actionType as any,
      search,
      page,
      limit: perPage
    });

    if (result.success && result.data) {
      items = result.data.items || [];
      totalItems = result.data.total || 0;
    } else if (!result.success) {
      error = typeof result.error === 'string' ? result.error : 'Failed to load bulk actions';
    }
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to load bulk actions';
  }

  return <BulkActionTable data={items} totalItems={totalItems} jobId={jobId} error={error} />;
}
