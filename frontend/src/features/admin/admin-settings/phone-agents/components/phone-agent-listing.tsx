import { getElevenLabsAgents } from '@/lib/actions/admin/elevenlabs-agents';
import { PhoneAgentTable } from './phone-agents-table';
import { columns } from './phone-agents-table/columns';

export default async function PhoneAgentListing() {
  const agents = (await getElevenLabsAgents()) || [];

  return (
    <PhoneAgentTable
      data={Array.isArray(agents) ? agents : []}
      columns={columns}
      pageCount={1}
    />
  );
}
