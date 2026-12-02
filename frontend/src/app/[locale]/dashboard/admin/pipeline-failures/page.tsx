import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import PipelineFailuresDashboard from '@/features/admin/pipeline-failures/components/pipeline-failures-dashboard';

export const metadata = {
  title: 'Dashboard: Pipeline Failures',
  description: 'Monitor and retry pipeline failures'
};

export default function PipelineFailuresPage() {
  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Pipeline Failures'
            description='See which sourcing, screening, assessment, or interview pipelines failed and retry them'
          />
        </div>
        <Separator />
        <PipelineFailuresDashboard />
      </div>
    </PageContainer>
  );
}
