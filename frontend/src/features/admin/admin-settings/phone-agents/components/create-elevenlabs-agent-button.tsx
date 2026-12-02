'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfigureElevenLabsAgentDialog } from './configure-elevenlabs-agent-dialog';

export function CreateElevenLabsAgentButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant='outline' onClick={() => setOpen(true)} className='shrink-0'>
        <Sparkles className='mr-2 h-4 w-4' />
        Create agent
      </Button>
      <ConfigureElevenLabsAgentDialog mode='create' open={open} onOpenChange={setOpen} />
    </>
  );
}
