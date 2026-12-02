'use client';

import type React from 'react';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { User, Calendar } from 'lucide-react';
import type { Template } from './templates-table/columns';

interface TemplateViewDialogProps {
  template: Template;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function TemplateViewDialog({
  template,
  children,
  open,
  onOpenChange
}: TemplateViewDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = open !== undefined && onOpenChange !== undefined;
  const dialogOpen = isControlled ? open : internalOpen;
  const setDialogOpen = isControlled ? onOpenChange : setInternalOpen;

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[60vw]'>
        <DialogHeader>
          <DialogTitle>Template Details</DialogTitle>
          <DialogDescription>
            View template content and information
          </DialogDescription>
        </DialogHeader>

        <div className='flex-1 space-y-6 overflow-y-auto'>
          <div className='flex items-center justify-between'>
            <div className='space-y-1'>
              <h3 className='text-lg font-medium'>
                {template.name || 'Untitled Template'}
              </h3>
              <div className='text-muted-foreground flex items-center gap-4 text-sm'>
                <div className='flex items-center gap-1'>
                  <User className='h-4 w-4' />
                  <span>Created by User {template.createdBy}</span>
                </div>
                <div className='flex items-center gap-1'>
                  <Calendar className='h-4 w-4' />
                  <span>
                    {formatDistanceToNow(new Date(template.createdAt), {
                      addSuffix: true
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {template.other && (
            <div className='space-y-3'>
              <h4 className='text-sm font-medium'>Additional Note</h4>
              <div className='rounded-lg border p-4'>{template.other}</div>
            </div>
          )}

          <div className='space-y-3'>
            <h4 className='text-sm font-medium'>Template Content</h4>
            <div className='bg-muted/50 rounded-lg border p-4'>
              <div
                className='prose prose-sm job-description-content max-w-none'
                dangerouslySetInnerHTML={{ __html: template.template }}
              />
            </div>
          </div>

          <div className='space-y-3'>
            <h4 className='text-sm font-medium'>Variables Used</h4>
            <div className='flex flex-wrap gap-2'>
              {template.template.match(/\{[^}]+\}/g)?.map((variable, index) => (
                <Badge key={index} variant='outline'>
                  {variable}
                </Badge>
              )) || (
                <span className='text-muted-foreground text-sm'>
                  No variables found
                </span>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
