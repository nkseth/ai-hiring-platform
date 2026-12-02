'use client';

import type React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { MoreVertical, Eye, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { VerificationReviewDialog } from '@/features/admin/verification-review/components/verification-review-dialog';

// Define the VerificationRequest type to match your data structure
interface VerificationRequest {
  id: number;
  organizationId: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW';
  submittedAt: string;
  reviewedAt: string | null;
  reviewedBy: number | null;
  organization: {
    id: number;
    name: string;
    email: string;
    category: 'STARTUP' | 'SME' | 'ENTERPRISE' | 'NON_PROFIT';
    industry: string;
  };
}

interface CellActionProps {
  data: VerificationRequest;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleViewDetails = () => {
    setDialogOpen(true);
  };

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' className='h-8 w-8 p-0'>
            <span className='sr-only'>Open menu</span>
            <MoreVertical className='h-4 w-4' />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align='end' className='w-48'>
          <DropdownMenuLabel>Actions</DropdownMenuLabel>

          <DropdownMenuItem onClick={handleViewDetails}>
            <Eye className='mr-2 h-4 w-4' />
            View Details
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <VerificationReviewDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        requestId={data.id}
      />
    </>
  );
};
