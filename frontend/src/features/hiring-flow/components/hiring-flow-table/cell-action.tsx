'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {  Eye } from 'lucide-react';
import type { HiringFlow } from '@/types/hiring-flow';
import { ViewHiringFlowDialog } from '@/components/ui/hiring-flow/view-hiring-flow-dialog';

interface CellActionProps {
  data: HiringFlow;
}

export function CellAction({ data }: CellActionProps) {

  const [showViewDialog, setShowViewDialog] = useState(false);
  return (
    <>
      {/* Visible inline actions: View button */}
      <div className='flex items-center gap-2'>
        <Button
          type='button'
          variant='ghost'
          size='sm'
          onClick={() => setShowViewDialog(true)}
          className=''
          aria-label={`View ${data.name}`}
        >
          <Eye className='h-4 w-4' />
          View
        </Button>

      </div>

      <ViewHiringFlowDialog
        hiringFlow={data}
        open={showViewDialog}
        onOpenChange={setShowViewDialog}
        configurationDetails={false}
      />     
    </>
  );
}
