'use client';

import type React from 'react';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  FileText,
  Calendar,
  Hash,
  CheckCircle,
  XCircle,
  AlertCircle,
  Globe,
  Clock,
  FileType,
  Settings
} from 'lucide-react';
import { formatDate, formatRelativeDate } from '@/lib/format';

interface Document {
  id: number;
  name: string;
  description: string | null;
  allowedFormats: string[];
  isRequired: boolean;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  country: string;
}

interface ViewDocumentDialogProps {
  document: Document;
  children?: React.ReactNode;
}

export function ViewDocumentDialog({
  document,
  children
}: ViewDocumentDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-[600px]'>
        <DialogHeader className='space-y-3'>
          <DialogTitle className='flex items-center gap-3 text-xl'>
            <FileText className='h-5 w-5' />
            {document.name}
          </DialogTitle>
          <div className='flex items-center gap-3'>
            <span className='text-muted-foreground flex items-center gap-1 text-sm'>
              <Hash className='h-3 w-3' />
              ID: {document.id}
            </span>
            <Badge
              variant={document.isActive ? 'default' : 'secondary'}
              className='flex items-center gap-1'
            >
              {document.isActive ? (
                <CheckCircle className='h-3 w-3' />
              ) : (
                <XCircle className='h-3 w-3' />
              )}
              {document.isActive ? 'Active' : 'Inactive'}
            </Badge>
            {document.isRequired && (
              <Badge variant='destructive' className='flex items-center gap-1'>
                <AlertCircle className='h-3 w-3' />
                Required
              </Badge>
            )}
          </div>
        </DialogHeader>

        <div className='space-y-6 pt-4'>
          {/* Basic Information */}
          <div className='space-y-4'>
            <div className='flex items-center gap-2'>
              <FileText className='text-muted-foreground h-4 w-4' />
              <h3 className='font-semibold'>Document Details</h3>
            </div>

            <div className='grid grid-cols-2 gap-6 pl-6'>
              <div className='space-y-1'>
                <label className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
                  Document Name
                </label>
                <p className='font-medium'>{document.name}</p>
              </div>
              <div className='space-y-1'>
                <label className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
                  Display Order
                </label>
                <p className='font-mono text-sm'>#{document.displayOrder}</p>
              </div>
            </div>

            <div className='pl-6'>
              <div className='flex items-center gap-2'>
                <Globe className='text-muted-foreground h-4 w-4' />
                <span className='text-muted-foreground text-sm'>Country:</span>
                <Badge variant='outline' className='font-mono uppercase'>
                  {document.country}
                </Badge>
              </div>
            </div>

            {document.description && (
              <div className='space-y-2 pl-6'>
                <label className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
                  Description
                </label>
                <div className='bg-muted/50 rounded-lg p-4 text-sm leading-relaxed'>
                  {document.description}
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* File Formats */}
          <div className='space-y-4'>
            <div className='flex items-center gap-2'>
              <FileType className='text-muted-foreground h-4 w-4' />
              <h3 className='font-semibold'>Allowed Formats</h3>
            </div>
            <div className='pl-6'>
              <div className='flex flex-wrap gap-2'>
                {document.allowedFormats.map((format, index) => (
                  <Badge
                    key={index}
                    variant='outline'
                    className='font-mono text-xs'
                  >
                    {format.toUpperCase()}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <Separator />

          {/* Configuration */}
          <div className='space-y-4'>
            <div className='flex items-center gap-2'>
              <Settings className='text-muted-foreground h-4 w-4' />
              <h3 className='font-semibold'>Configuration</h3>
            </div>
            <div className='pl-6'>
              <div className='grid grid-cols-3 gap-6'>
                <div className='space-y-2 text-center'>
                  <div className='flex items-center justify-center'>
                    {document.isRequired ? (
                      <AlertCircle className='h-8 w-8 text-red-500' />
                    ) : (
                      <CheckCircle className='h-8 w-8 text-green-500' />
                    )}
                  </div>
                  <div>
                    <p className='text-sm font-medium'>
                      {document.isRequired ? 'Required' : 'Optional'}
                    </p>
                    <p className='text-muted-foreground text-xs'>Requirement</p>
                  </div>
                </div>
                <div className='space-y-2 text-center'>
                  <div className='flex items-center justify-center'>
                    {document.isActive ? (
                      <CheckCircle className='h-8 w-8 text-green-500' />
                    ) : (
                      <XCircle className='h-8 w-8 text-gray-400' />
                    )}
                  </div>
                  <div>
                    <p className='text-sm font-medium'>
                      {document.isActive ? 'Active' : 'Inactive'}
                    </p>
                    <p className='text-muted-foreground text-xs'>Status</p>
                  </div>
                </div>
                <div className='space-y-2 text-center'>
                  <div className='flex items-center justify-center'>
                    <Hash className='h-8 w-8 text-blue-500' />
                  </div>
                  <div>
                    <p className='text-sm font-medium'>
                      #{document.displayOrder}
                    </p>
                    <p className='text-muted-foreground text-xs'>Order</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Timeline */}
          <div className='space-y-4'>
            <div className='flex items-center gap-2'>
              <Clock className='text-muted-foreground h-4 w-4' />
              <h3 className='font-semibold'>Timeline</h3>
            </div>
            <div className='pl-6'>
              <div className='grid grid-cols-2 gap-6'>
                <div className='space-y-1'>
                  <div className='flex items-center gap-1'>
                    <Calendar className='text-muted-foreground h-3 w-3' />
                    <label className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
                      Created
                    </label>
                  </div>
                  <div>
                    <p className='text-sm font-medium'>
                      {formatDate(document.createdAt)}
                    </p>
                    <p className='text-muted-foreground text-xs'>
                      {formatRelativeDate(document.createdAt)}
                    </p>
                  </div>
                </div>
                <div className='space-y-1'>
                  <div className='flex items-center gap-1'>
                    <Calendar className='text-muted-foreground h-3 w-3' />
                    <label className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
                      Updated
                    </label>
                  </div>
                  <div>
                    <p className='text-sm font-medium'>
                      {formatDate(document.updatedAt)}
                    </p>
                    <p className='text-muted-foreground text-xs'>
                      {formatRelativeDate(document.updatedAt)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
