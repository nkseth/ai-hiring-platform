'use client';

import { updateDocument } from '@/lib/actions/admin/required-document';
import { Switch } from '@radix-ui/react-switch';
import { useState } from 'react';
import { toast } from 'sonner';

// Document Status Cell Component with Switch
export const DocumentStatusCell = ({ row }: { row: any }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(row.getValue('isActive') as boolean);

  const handleStatusChange = async (checked: boolean) => {
    try {
      setIsLoading(true);
      await updateDocument(row.original.id, { isActive: checked });
      setStatus(checked);
      toast.success(
        `Document ${checked ? 'activated' : 'deactivated'} successfully`
      );
    } catch (error) {
      toast.error('Failed to update document status');
      setStatus(!checked);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='flex items-center'>
      <Switch
        checked={status}
        onCheckedChange={handleStatusChange}
        disabled={isLoading}
        aria-label='Toggle document status'
      />
    </div>
  );
};
