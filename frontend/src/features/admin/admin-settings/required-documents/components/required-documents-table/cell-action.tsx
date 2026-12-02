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
import { MoreVertical, Trash, Eye, Edit } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { deleteDocument } from '@/lib/actions/admin/required-document';
import { EditDocumentDialog } from '../edit-required-document';
import { ViewDocumentDialog } from '../view-required-document';

// Define the Document type to match your data structure
interface Document {
  id: number;
  country: string;
  countryCode: string;
  name: string;
  description: string;
  allowedFormats: string[];
  isRequired: boolean;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  creator: {
    firstName: string;
    lastName: string;
    email: string;
    avatar: string;
  } | null;
  countryName: string;
}

interface CellActionProps {
  data: Document;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const onConfirm = async () => {
    try {
      setLoading(true);
      await deleteDocument(data.id);
      toast.success('Document deleted successfully');
      router.refresh();
    } catch (error: any) {
      console.error('Error deleting document:', error);
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
      setOpen(false);
    }
  };

  const getMemberName = () => {
    return data.name || 'Unknown Document';
  };

  return (
    <>
      <AlertModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        loading={loading}
        title='Delete Document'
        description={`Are you sure you want to delete "${getMemberName()}"? This action cannot be undone.`}
      />

      <div className='flex items-center gap-2'>
        {/* Actions Dropdown */}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant='ghost' className='h-8 w-8 p-0' disabled={loading}>
              <span className='sr-only'>Open menu</span>
              <MoreVertical className='h-4 w-4' />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-48'>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <ViewDocumentDialog document={data}>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                <Eye className='mr-2 h-4 w-4' />
                View Details
              </DropdownMenuItem>
            </ViewDocumentDialog>
            <EditDocumentDialog document={data}>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                <Edit className='mr-2 h-4 w-4' />
                Edit Document
              </DropdownMenuItem>
            </EditDocumentDialog>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setOpen(true)}
              disabled={loading}
              className='text-destructive focus:text-destructive cursor-pointer'
            >
              <Trash className='mr-2 h-4 w-4' />
              Delete Document
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
};
