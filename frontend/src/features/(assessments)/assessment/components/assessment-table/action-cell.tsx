'use client';

import type React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  MoreVertical,
  Copy,
  Trash2,
  Link,
  Edit
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/components/providers/i18n-provider';
import { cloneAssessment, deleteAssessment } from '@/lib/actions/assessment';

// Define the Assessment type to match your data structure
interface Assessment {
  assessment_id: number;
  assessment_name: string;
  assessment_status: number;
  assessment_min_percentage: number;
  assessment_summary: {
    total_candidates: number;
    not_started: number;
    started: number;
    passed: number;
    failed: number;
  };
  hex_token: string;
}

interface CellActionProps {
  data: Assessment;
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const handleEdit = () => {
    router.push(`/dashboard/assessments/create/${data.assessment_id}`);
  };
  const handleClone = async () => {
    setIsLoading(true);
    try {
      await cloneAssessment(data.assessment_id);
      toast.success(t('assessments.table.messages.cloneSuccess').replace('{name}', data.assessment_name));
    } catch (error) {
      toast.error(t('assessments.table.messages.cloneError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(t('assessments.table.confirmDelete').replace('{name}', data.assessment_name))
    ) {
      return;
    }

    setIsLoading(true);
    try {
      await deleteAssessment(data.assessment_id);
      toast.success(
        t('assessments.table.messages.deleteSuccess').replace('{name}', data.assessment_name)
      );
    } catch (error) {
      toast.error(t('assessments.table.messages.deleteError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyExamUrl = async () => {
    const examUrl = `https://dev.codexpro.ai/codexpro/proc-assessment/${data.hex_token}/100?utm_source=email&utm_medium=test-invitation&utm_campaign=candidate-assessment&utm_content=exam-link`;

    try {
      await navigator.clipboard.writeText(examUrl);
      toast.success(t('assessments.table.messages.examUrlCopied'));
    } catch (error) {
      toast.error(t('assessments.table.messages.copyUrlError'));
    }
  };

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' className='h-8 w-8 p-0' disabled={isLoading}>
          <span className='sr-only'>{t('assessments.table.actions.title')}</span>
          <MoreVertical className='h-4 w-4' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-48'>
        <DropdownMenuLabel>{t('assessments.table.actions.title')}</DropdownMenuLabel>
        <DropdownMenuItem onClick={handleEdit}>
          <Edit className='mr-2 h-4 w-4' />
          {t('assessments.table.actions.editAssessment')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleClone}>
          <Copy className='mr-2 h-4 w-4' />
          {t('assessments.table.actions.cloneAssessment')}
        </DropdownMenuItem>

        {(data.assessment_status === 2 || data.assessment_status === 3) && (
          <DropdownMenuItem onClick={handleCopyExamUrl}>
            <Link className='mr-2 h-4 w-4' />
            {t('assessments.table.actions.copyExamUrl')}
          </DropdownMenuItem>
        )}
        {data.assessment_status === 8 && (
          <DropdownMenuItem
            onClick={handleDelete}
            className='text-destructive focus:text-destructive'
          >
            <Trash2 className='mr-2 h-4 w-4' />
            {t('assessments.table.actions.delete')}
        </DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
