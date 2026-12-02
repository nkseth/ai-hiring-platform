'use client';

import { Button } from '@/components/ui/button';
import { Activity } from 'lucide-react';
import { useState } from 'react';
import type { OrganizationHealthRow } from './columns';
import { OrganizationHealthDetailSheet } from '../organization-health-detail-sheet';

interface OrganizationHealthCellActionProps {
  data: OrganizationHealthRow;
}

export function OrganizationHealthCellAction({ data }: OrganizationHealthCellActionProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
        <Activity className='mr-2 h-4 w-4' />
        View Health
      </Button>
      <OrganizationHealthDetailSheet
        organizationId={data.id}
        organizationName={data.name}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
