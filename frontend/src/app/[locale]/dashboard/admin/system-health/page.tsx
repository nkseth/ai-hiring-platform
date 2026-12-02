import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import SystemHealthDashboard from '@/features/admin/system-health/components/system-health-dashboard';

export const metadata = {
  title: 'Dashboard: System Health',
  description: 'Monitor system and queue health'
};

export default function SystemHealthPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-1 flex-col space-y-4 pb-8'>
        <div className='flex items-start justify-between'>
          <Heading
            title='System Health'
            description='Real-time system, queue, and email health monitoring'
          />
        </div>
        <Separator />
        <SystemHealthDashboard />
      </div>
    </PageContainer>
  );
}
