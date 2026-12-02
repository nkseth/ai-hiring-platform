'use client';
import { FormField } from '@/components/form-field';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Award } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';
import { QuestionFormData, FormErrors } from '@/types/question';

interface AssignmentDetailsTabProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function AssignmentDetailsTab({
  formData,
  setFormData,
  errors
}: AssignmentDetailsTabProps) {
  const { t } = useTranslation();
  const assignmentData = formData.assignment || {
    recommended_time: '',
    skills: ''
  };

  const updateAssignmentData = (updates: any) => {
    setFormData({
      ...formData,
      assignment: {
        ...assignmentData,
        ...updates
      }
    });
  };

  return (
    <div className='space-y-8'>
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <Award className='h-5 w-5' />
            {t('assessments.questionCreation.assignment.configuration.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className='space-y-6'>
          <FormField
            label={t('assessments.questionCreation.assignment.configuration.recommendedTime.label')}
            name='recommended_time'
            value={assignmentData.recommended_time}
            onChange={(value) =>
              updateAssignmentData({ recommended_time: value })
            }
            error={errors['assignment.recommended_time']}
            placeholder={t('assessments.questionCreation.assignment.configuration.recommendedTime.placeholder')}
          />

          <FormField
            label={t('assessments.questionCreation.assignment.configuration.skills.label')}
            name='skills'
            value={assignmentData.skills}
            onChange={(value) => updateAssignmentData({ skills: value })}
            error={errors['assignment.skills']}
            type='textarea'
            placeholder={t('assessments.questionCreation.assignment.configuration.skills.placeholder')}
            rows={4}
            required
          />
        </CardContent>
      </Card>
    </div>
  );
}
