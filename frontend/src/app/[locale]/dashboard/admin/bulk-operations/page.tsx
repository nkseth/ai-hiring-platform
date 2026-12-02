import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import BulkOperationsDashboard from '@/features/admin/bulk-operations/components/bulk-operations-dashboard';

export const metadata = {
  title: 'Dashboard: Bulk Operations',
  description: 'Monitor bulk operation progress'
};

export default function BulkOperationsPage() {
  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Bulk Operations'
            description='Track in-progress bulk actions and their completion status'
          />
        </div>
        <Separator />
        <BulkOperationsDashboard />
      </div>
    </PageContainer>
  );
}
