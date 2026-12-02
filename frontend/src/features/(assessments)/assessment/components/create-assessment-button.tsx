'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation'; // [^1]
import { Button } from '@/components/ui/button';
import { Loader2, Plus, Code, ListChecks, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { createAssessment } from '@/lib/actions/assessment'; // Assuming this is a Server Action
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';

export function CreateAssessmentButton() {
  const { t } = useTranslation();
  const router = useRouter(); // [^1]
  const [isCreating, setIsCreating] = useState(false);
  
  // The assessment types provided by the user
  const ASSESSMENT_TYPES = [
    {
      id: 1,
      name: t('assessments.assessmentTypes.coding.name'),
      icon: Code,
      description: t('assessments.assessmentTypes.coding.description')
    },
    {
      id: 2,
      name: t('assessments.assessmentTypes.mcq.name'),
      icon: ListChecks,
      description: t('assessments.assessmentTypes.mcq.description')
    },
    {
      id: 4,
      name: t('assessments.assessmentTypes.assignment.name'),
      icon: FileText,
      description: t('assessments.assessmentTypes.assignment.description')
    }
  ];
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedAssessmentType, setSelectedAssessmentType] = useState<
    number | null
  >(null);

  const handleCreateAssessment = async (assessmentType: number) => {
    setSelectedAssessmentType(assessmentType);
    setIsCreating(true);
    try {
      // Call the server action with the selected assessment type
      const response = await createAssessment({
        assessment_type: assessmentType,
        auto_select_question: false
      });
      if (response.status && response.data.assessment_id) {
        toast.success(t('assessments.messages.createSuccess'));
        // Navigate to the new assessment's creation page
        router.push(
          `/dashboard/assessments/create/${response.data.assessment_id}`
        );
        setOpenDialog(false); // Close the dialog on success
      } else {
        toast.error(
          t('assessments.messages.createError') + ': ' +
            (response.message || 'Unknown error')
        );
      }
    } catch (error) {
      toast.error(t('assessments.messages.createError'));
    } finally {
      setIsCreating(false);
      setSelectedAssessmentType(null);
    }
  };

  return (
    <Dialog open={openDialog} onOpenChange={setOpenDialog}>
      <DialogTrigger asChild>
        <Button>
          <Plus className='mr-2 h-4 w-4' />
          {t('assessments.createAssessment')}
        </Button>
      </DialogTrigger>
      <DialogContent className='p-6 sm:max-w-[600px]'>
        <DialogHeader className='mb-4'>
          <DialogTitle className='text-2xl font-bold'>
            {t('assessments.selectAssessmentType')}
          </DialogTitle>
          <DialogDescription className='text-muted-foreground text-base'>
            {t('assessments.selectAssessmentTypeDescription')}
          </DialogDescription>
        </DialogHeader>
        <div className='grid grid-cols-1 gap-4 py-4 sm:grid-cols-3'>
          {ASSESSMENT_TYPES.map((type) => (
            <Card
              key={type.id}
              className={cn(
                'relative flex cursor-pointer flex-col items-center justify-center p-6 text-center transition-all duration-200 ease-in-out',
                'hover:border-primary/50 rounded-xl border-2 border-transparent hover:shadow-lg',
                isCreating && selectedAssessmentType === type.id
                  ? 'border-primary bg-primary/5 text-primary pointer-events-none shadow-md'
                  : ''
              )}
              onClick={() => !isCreating && handleCreateAssessment(type.id)}
            >
              <CardHeader className='flex flex-col items-center space-y-2 p-0'>
                <CardTitle className='text-lg font-semibold'>
                  {type.name}
                </CardTitle>
              </CardHeader>
              <CardContent className='mt-2 p-0'>
                <CardDescription className='text-muted-foreground text-sm'>
                  {type.description}
                </CardDescription>
              </CardContent>
              {isCreating && selectedAssessmentType === type.id && (
                <div className='bg-background/80 absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl backdrop-blur-sm'>
                  <Loader2 className='text-primary h-8 w-8 animate-spin' />
                  <span className='text-primary mt-2 text-sm'>{t('assessments.creating')}</span>
                </div>
              )}
            </Card>
          ))}
        </div>
        {/* DialogFooter removed as no explicit buttons are needed here */}
      </DialogContent>
    </Dialog>
  );
}
