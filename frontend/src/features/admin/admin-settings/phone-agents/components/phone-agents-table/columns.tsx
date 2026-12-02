'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CellAction } from './cell-action';

function CopyAgentId({ agentId }: { agentId?: string }) {
  const [copied, setCopied] = useState(false);
  if (!agentId) return <span className='text-muted-foreground'>—</span>;

  const copy = async () => {
    await navigator.clipboard.writeText(agentId);
    setCopied(true);
    toast.success('Agent ID copied');
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className='flex items-center gap-1'>
      <code className='max-w-[160px] truncate font-mono text-xs'>{agentId}</code>
      <Button variant='ghost' size='icon' className='h-7 w-7' onClick={copy}>
        {copied ? <Check className='h-3.5 w-3.5' /> : <Copy className='h-3.5 w-3.5' />}
      </Button>
    </div>
  );
}

export const columns: ColumnDef<any>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Agent' />
    ),
    cell: ({ row }) => (
      <div className='font-medium'>{row.original.name || 'Untitled agent'}</div>
    ),
    enableSorting: true,
    meta: { label: 'Agent' }
  },
  {
    id: 'agentId',
    accessorKey: 'agentId',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Agent ID' />
    ),
    cell: ({ row }) => <CopyAgentId agentId={row.original.agentId} />,
    enableSorting: false,
    meta: { label: 'Agent ID' }
  },
  {
    id: 'country',
    accessorKey: 'country',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Country' />
    ),
    cell: ({ row }) => (
      <div className='font-medium'>
        {row.original.country || row.original.countryCode || '—'}
      </div>
    ),
    enableSorting: true,
    meta: { label: 'Country' }
  },
  {
    id: 'timezone',
    accessorKey: 'timezone',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Timezone' />
    ),
    cell: ({ row }) => (
      <div className='font-medium'>{row.original.timezone || '—'}</div>
    ),
    enableSorting: true,
    meta: { label: 'Timezone' }
  },
  {
    id: 'phoneNumber',
    accessorKey: 'phoneNumber',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Phone number' />
    ),
    cell: ({ row }) => (
      <div className='font-medium'>{row.original.phoneNumber || '—'}</div>
    ),
    enableSorting: true,
    meta: { label: 'Phone number' }
  },
  {
    id: 'phoneNoId',
    accessorKey: 'phoneNoId',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Phone number ID' />
    ),
    cell: ({ row }) => (
      <div className='text-muted-foreground font-mono text-xs'>
        {row.original.phoneNoId || '—'}
      </div>
    ),
    enableSorting: false,
    meta: { label: 'Phone number ID' }
  },
  {
    id: 'connected',
    accessorKey: 'connected',
    header: ({ column }: { column: Column<any, unknown> }) => (
      <DataTableColumnHeader column={column} title='Phone' />
    ),
    cell: ({ row }) =>
      row.original.connected ? (
        <Badge variant='outline'>Connected</Badge>
      ) : (
        <Badge variant='secondary'>Not connected</Badge>
      ),
    enableSorting: true,
    meta: { label: 'Phone' }
  },
  {
    id: 'actions',
    cell: ({ row }) => <CellAction data={row.original} />,
    meta: { label: 'Actions' }
  }
];
