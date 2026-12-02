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
import { deleteJob } from '@/lib/actions/job';
import type { Job } from '@/types/job';
import { MoreVertical, Trash, Eye, Edit, ClipboardList } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import { JobDetailsDialog } from '@/features/candidates/components/jobs-detail-dialog';
import { EditJobDatesDialog } from '@/features/jobs/components/edit-job-settings-dialog';
import { useTranslation } from '@/components/providers/i18n-provider';
import { LocaleLink } from '@/components/locale-link';

interface CellActionProps {
  data: Job;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [showJobDetails, setShowJobDetails] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const router = useRouter();

  const onConfirm = async () => {
    try {
      setLoading(true);
      await deleteJob(data.id, data.organizationId);
      toast.success(t('jobs.jobDeleted'));
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || t('common.error'));
    } finally {
      setLoading(false);
      setOpen(false);
    }
  };

  return (
    <>
      <AlertModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        loading={loading}
        title={t('jobs.deleteJob')}
        description={t('jobs.deleteJobDescription')}
      />
      
      <JobDetailsDialog 
        job={data as any} 
        open={showJobDetails} 
        onOpenChange={setShowJobDetails} 
      />

      <EditJobDatesDialog 
        jobId={data.id}
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
      />
      
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' className='h-8 w-8 p-0'>
            <span className='sr-only'>{t('jobs.openMenu')}</span>
            <MoreVertical className='h-4 w-4' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuLabel>{t('jobs.actions')}</DropdownMenuLabel>

          <DropdownMenuItem
            onClick={() => setShowJobDetails(true)}
          >
            <Eye className='mr-2 h-4 w-4' /> {t('jobs.view')}
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => setShowEditDialog(true)}
          >
            <Edit className='mr-2 h-4 w-4' /> {t('jobs.editJob')}
          </DropdownMenuItem>

          <LocaleLink href={`/dashboard/jobs/${data.id}/questionnaire`}>
            <DropdownMenuItem>
              <ClipboardList className='mr-2 h-4 w-4' /> Questionnaires
            </DropdownMenuItem>
          </LocaleLink>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => setOpen(true)}>
            <Trash className='mr-2 h-4 w-4' /> {t('common.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
