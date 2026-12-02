import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import CandidateDebugDashboard from '@/features/admin/candidate-debug/components/candidate-debug-dashboard';

export const metadata = {
  title: 'Dashboard: Candidate Debug',
  description: 'Debug candidate pipeline state'
};

export default function CandidateDebugPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-1 flex-col space-y-4 pb-8'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Candidate Debug'
            description='Inspect candidate state, stage progress, and recent audit logs'
          />
        </div>
        <Separator />
        <CandidateDebugDashboard />
      </div>
    </PageContainer>
  );
}
