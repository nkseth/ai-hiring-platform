'use client';
import { FormField } from '@/components/form-field';
import { useTranslation } from '@/components/providers/i18n-provider';
import { DIFFICULTY_LEVEL } from '@/types/assessment';
import { QuestionFormData, FormErrors } from '@/types/question';

interface AssignmentFormProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function AssignmentForm({
  formData,
  setFormData,
  errors
}: AssignmentFormProps) {
  const { t } = useTranslation();
  const assignmentData = formData.assignment || {
    recommended_time: '',
    skills: ''
  };

  const updateField = (field: keyof QuestionFormData, value: any) => {
    setFormData({ ...formData, [field]: value });
  };

  const updateAssignmentData = (updates: any) => {
    setFormData({
      ...formData,
      assignment: { ...assignmentData, ...updates }
    });
  };

  return (
    <div className='space-y-6'>
      {/* Basic Details */}
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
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
          label={t('assessments.questionCreation.assignment.configuration.recommendedTime.label')}
          name='recommended_time'
          value={assignmentData.recommended_time}
          onChange={(value) =>
            updateAssignmentData({ recommended_time: value })
          }
          error={errors['assignment.recommended_time']}
          placeholder={t('assessments.questionCreation.assignment.configuration.recommendedTime.placeholder')}
        />
      </div>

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

      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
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

      <FormField
        label={t('assessments.questionCreation.assignment.configuration.skills.label')}
        name='skills'
        value={assignmentData.skills}
        onChange={(value) => updateAssignmentData({ skills: value })}
        error={errors['assignment.skills']}
        type='textarea'
        placeholder={t('assessments.questionCreation.assignment.configuration.skills.placeholder')}
        rows={3}
        required
      />
    </div>
  );
}
