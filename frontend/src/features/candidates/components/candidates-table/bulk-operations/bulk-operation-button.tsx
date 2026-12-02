'use client';

import { useState, memo } from 'react';
import { Button } from '@/components/ui/button';
import { Zap } from 'lucide-react';
import { BulkOperationDialog } from './bulk-operation-dialog';

interface BulkOperationButtonProps {
  jobId: number;
}

function BulkOperationButtonComponent({ jobId }: BulkOperationButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant='outline'
        size='sm'
        onClick={() => setIsOpen(true)}
        className='h-8'
      >
        <Zap className='h-4 w-4' />
        Bulk Actions
      </Button>
      <BulkOperationDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        jobId={jobId}
      />
    </>
  );
}

export const BulkOperationButton = memo(BulkOperationButtonComponent);
