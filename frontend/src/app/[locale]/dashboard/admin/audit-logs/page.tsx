import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import AuditLogsDashboard from '@/features/admin/audit-logs/components/audit-logs-dashboard';

export const metadata = {
  title: 'Dashboard: Audit Logs',
  description: 'View system audit logs'
};

export default function AuditLogsPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-1 flex-col space-y-4 pb-8'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Audit Logs'
            description='Track actions, credit changes, and failures across organizations'
          />
        </div>
        <Separator />
        <AuditLogsDashboard />
      </div>
    </PageContainer>
  );
}
