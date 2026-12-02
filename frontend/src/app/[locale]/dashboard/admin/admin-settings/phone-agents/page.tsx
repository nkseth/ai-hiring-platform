import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import PhoneAgentListing from '@/features/admin/admin-settings/phone-agents/components/phone-agent-listing';
import { CreateElevenLabsAgentButton } from '@/features/admin/admin-settings/phone-agents/components/create-elevenlabs-agent-button';

import { agentPhoneCache } from '@/lib/searchparams';
import { Suspense } from 'react';

export const metadata = {
  title: 'Dashboard: Agents',
  description: 'Configure agents and connect them to a country, timezone, and phone number'
};

type PageProps = {
  searchParams: Promise<any>;
};

export default async function PhoneAgentsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  agentPhoneCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between gap-2'>
          <Heading
            title='Agents'
            description='All ElevenLabs agents. Open an agent to configure it or connect a country, timezone, and phone number.'
          />
          <div className='flex shrink-0 gap-2'>
            <CreateElevenLabsAgentButton />
          </div>
        </div>
        <Separator />
        <Suspense
          fallback={
            <DataTableSkeleton columnCount={8} rowCount={10} filterCount={3} />
          }
        >
          <PhoneAgentListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
