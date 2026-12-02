'use client';

import type React from 'react';

import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Edit, MoreVertical, Phone, Settings2, Trash } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import { deletePhoneAgent } from '@/lib/actions/admin/agent-phone';
import { EditPhoneAgentDialog } from '../edit-phone-agent-dialog';
import { ConfigureElevenLabsAgentDialog } from '../configure-elevenlabs-agent-dialog';
import { PhoneAgentDialog } from '../create-phone-agent-dialog';

interface CellActionProps {
  data: any;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showConnectDialog, setShowConnectDialog] = useState(false);
  const [showElevenLabsDialog, setShowElevenLabsDialog] = useState(false);
  const router = useRouter();
  const mappingId = data.mappingId || data.id;

  const onConfirm = async () => {
    try {
      setLoading(true);
      await deletePhoneAgent(mappingId);
      toast.success('Phone connection removed');
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
      setOpen(false);
    }
  };

  return (
    <>
      <AlertModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        loading={loading}
        title='Remove phone connection'
        description='This does not delete the agent. It only removes the country, timezone, and phone number link.'
      />

      {showEditDialog && (
        <EditPhoneAgentDialog
          phoneAgent={{ ...data, id: mappingId, mappingId }}
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
        />
      )}

      {showConnectDialog && (
        <PhoneAgentDialog
          phoneAgent={data}
          open={showConnectDialog}
          onOpenChange={setShowConnectDialog}
          mode='create'
        />
      )}

      {showElevenLabsDialog && (
        <ConfigureElevenLabsAgentDialog
          agentId={data.agentId}
          mappingId={mappingId}
          open={showElevenLabsDialog}
          onOpenChange={setShowElevenLabsDialog}
        />
      )}

      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' className='h-8 w-8 p-0'>
            <span className='sr-only'>Open menu</span>
            <MoreVertical className='h-4 w-4' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuLabel>Actions</DropdownMenuLabel>

          <DropdownMenuItem onClick={() => setShowElevenLabsDialog(true)}>
            <Settings2 className='mr-2 h-4 w-4' /> Configure agent
          </DropdownMenuItem>

          {data.connected ? (
            <DropdownMenuItem onClick={() => setShowEditDialog(true)}>
              <Edit className='mr-2 h-4 w-4' /> Edit phone connection
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => setShowConnectDialog(true)}>
              <Phone className='mr-2 h-4 w-4' /> Connect phone
            </DropdownMenuItem>
          )}

          {mappingId ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpen(true)} className='text-destructive'>
                <Trash className='mr-2 h-4 w-4' /> Remove phone connection
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
