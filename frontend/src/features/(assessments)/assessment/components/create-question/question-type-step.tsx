'use client';

import { Code, FileText, ClipboardList } from 'lucide-react';
import { cn } from '@/lib/utils';
import { QUESTION_TYPE } from '@/types/assessment';
import { BulkQuestionsUploadButton } from './bulk-question-dialog';
import { useTranslation } from '@/components/providers/i18n-provider';

interface QuestionTypeStepProps {
  onTypeSelect: (typeId: number) => void;
}

const typeIcons = {
  1: Code,
  2: ClipboardList,
  4: FileText
};

export function QuestionTypeStep({ onTypeSelect }: QuestionTypeStepProps) {
  const { t } = useTranslation();

  const getTypeDescription = (typeId: number) => {
    switch (typeId) {
      case 1:
        return t('assessments.questionCreation.questionTypes.coding.description');
      case 2:
        return t('assessments.questionCreation.questionTypes.mcq.description');
      case 4:
        return t('assessments.questionCreation.questionTypes.assignment.description');
      default:
        return '';
    }
  };

  const getTypeName = (typeId: number) => {
    switch (typeId) {
      case 1:
        return t('assessments.questionCreation.questionTypes.coding.name');
      case 2:
        return t('assessments.questionCreation.questionTypes.mcq.name');
      case 4:
        return t('assessments.questionCreation.questionTypes.assignment.name');
      default:
        return '';
    }
  };
  return (
    <div className='mx-auto max-w-4xl space-y-6'>
      <div className='space-y-2 text-center'>
        <h1 className='text-2xl font-bold'>{t('assessments.questionCreation.selectQuestionType')}</h1>
        <p className='text-muted-foreground text-sm'>
          {t('assessments.questionCreation.selectQuestionTypeDescription')}
        </p>
      </div>

      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        {QUESTION_TYPE.map((type) => {
          const Icon = typeIcons[type.id as keyof typeof typeIcons];

          return (
            <div
              key={type.id}
              className={cn(
                'group hover:border-primary/50 cursor-pointer rounded-lg border-2 p-6 transition-all duration-200 hover:shadow-md'
              )}
              onClick={() => onTypeSelect(type.id)}
            >
              <div className='space-y-4 text-center'>
                <div className='bg-muted group-hover:bg-primary/10 mx-auto flex h-12 w-12 items-center justify-center rounded-lg transition-colors'>
                  <Icon className='text-muted-foreground group-hover:text-primary h-6 w-6 transition-colors' />
                </div>

                <div className='space-y-2'>
                  <h3 className='font-semibold'>{getTypeName(type.id)}</h3>
                  <p className='text-muted-foreground text-xs leading-relaxed'>
                    {getTypeDescription(type.id)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      <div className='relative'>
        <div className='absolute inset-0 flex items-center'>
          <span className='w-full border-t border-muted-foreground/20' />
        </div>
        <div className='relative flex justify-center text-xs uppercase'>
          <span className='bg-background px-2 text-muted-foreground'>{t('assessments.questionCreation.or')}</span>
        </div>
      </div>

      <div className='space-y-3 text-center'>
        <h3 className='text-sm font-medium text-muted-foreground'>
          {t('assessments.questionCreation.importFromExcel')}
        </h3>
        <div className='flex items-center justify-center'>
          <BulkQuestionsUploadButton />
        </div>
      </div>
    </div>
  );
}
