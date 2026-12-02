'use client';
import { FormField } from '@/components/form-field';
import {
  DIFFICULTY_LEVEL,
  CATEGORIES,
  SUB_CATEGORIES
} from '@/types/assessment';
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
    setFormData({ ...formData, [field]: value });
  };

  return (
    <div className='space-y-4'>
      <FormField
        label={t('questions.codingForm.basicDetails.questionName')}
        name='question_name'
        value={formData.question_name}
        onChange={(value) => updateField('question_name', value)}
        error={errors.question_name}
        placeholder={t('questions.codingForm.basicDetails.questionNamePlaceholder')}
        required
      />

      <FormField
        label={t('questions.codingForm.basicDetails.questionDescription')}
        name='question_description'
        value={formData.question_description}
        onChange={(value) => updateField('question_description', value)}
        error={errors.question_description}
        type='html-editor'
        placeholder={t('questions.codingForm.basicDetails.questionDescriptionPlaceholder')}
        minHeight='120px'
        required
      />

      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
        <FormField
          label={t('questions.codingForm.basicDetails.difficultyLevel')}
          name='difficulty'
          value={formData.difficulty}
          onChange={(value) => updateField('difficulty', value)}
          error={errors.difficulty}
          type='select'
          options={DIFFICULTY_LEVEL}
          placeholder={t('questions.codingForm.basicDetails.selectDifficulty')}
          required
        />

        <FormField
          label={t('questions.codingForm.basicDetails.scorePoints')}
          name='score'
          value={formData.score}
          onChange={(value) => updateField('score', value)}
          error={errors.score}
          placeholder={t('questions.codingForm.basicDetails.enterScore')}
          required
        />
      </div>

      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
        <FormField
          label={t('questions.codingForm.basicDetails.category')}
          name='category'
          value={
            formData.category.length > 0 ? formData.category[0].toString() : ''
          }
          onChange={(value) =>
            updateField('category', value ? [parseInt(value)] : [])
          }
          type='select'
          options={CATEGORIES}
          placeholder={t('questions.codingForm.basicDetails.selectCategory')}
        />

        <FormField
          label={t('questions.codingForm.basicDetails.subCategory')}
          name='sub_category'
          value={
            formData.sub_category.length > 0
              ? formData.sub_category[0].toString()
              : ''
          }
          onChange={(value) =>
            updateField('sub_category', value ? [parseInt(value)] : [])
          }
          type='select'
          options={SUB_CATEGORIES}
          placeholder={t('questions.codingForm.basicDetails.selectSubCategory')}
        />
      </div>
    </div>
  );
}
