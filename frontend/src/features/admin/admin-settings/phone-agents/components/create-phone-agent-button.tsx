'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PhoneAgentDialog } from './create-phone-agent-dialog';

export function CreatePhoneAgentDialog() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)} className="shrink-0">
        <Plus className="mr-2 h-4 w-4" />
        Connect phone
      </Button>
      
      <PhoneAgentDialog
        open={open}
        onOpenChange={setOpen}
        mode="create"
      />
    </>
  );
}