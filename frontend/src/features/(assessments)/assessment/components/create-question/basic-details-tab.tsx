'use client';

import { FormField } from '@/components/form-field';
import { DIFFICULTY_LEVEL } from '@/types/assessment';
import { QuestionFormData, FormErrors } from '@/types/question';
import { useTranslation } from '@/components/providers/i18n-provider';

interface BasicDetailsTabProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function BasicDetailsTab({
  formData,
  setFormData,
  errors
}: BasicDetailsTabProps) {
  const { t } = useTranslation();
  
  const updateField = (field: keyof QuestionFormData, value: any) => {
    setFormData({
      ...formData,
      [field]: value
    });
  };

  return (
    <div className='space-y-8'>
      <FormField
        label={t('assessments.questionCreation.form.basicDetails.questionName.label')}
        name='question_name'
        value={formData.question_name}
        onChange={(value) => updateField('question_name', value)}
        error={errors.question_name}
        placeholder={t('assessments.questionCreation.form.basicDetails.questionName.placeholder')}
        required
      />

      <FormField
        label={t('assessments.questionCreation.form.basicDetails.questionDescription.label')}
        name='question_description'
        value={formData.question_description}
        onChange={(value) => updateField('question_description', value)}
        error={errors.question_description}
        type='html-editor'
        placeholder={t('assessments.questionCreation.form.basicDetails.questionDescription.placeholder')}
        minHeight='300px'
        required
      />

      <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
        <FormField
          label={t('assessments.questionCreation.form.basicDetails.difficulty.label')}
          name='difficulty'
          value={formData.difficulty}
          onChange={(value) => updateField('difficulty', value)}
          error={errors.difficulty}
          type='select'
          options={DIFFICULTY_LEVEL}
          placeholder={t('assessments.questionCreation.form.basicDetails.difficulty.placeholder')}
          required
        />

        <FormField
          label={t('assessments.questionCreation.form.basicDetails.score.label')}
          name='score'
          value={formData.score}
          onChange={(value) => updateField('score', value)}
          error={errors.score}
          placeholder={t('assessments.questionCreation.form.basicDetails.score.placeholder')}
          required
        />
      </div>
    </div>
  );
}
