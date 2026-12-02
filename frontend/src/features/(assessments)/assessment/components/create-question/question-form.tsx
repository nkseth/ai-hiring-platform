'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from '@/components/providers/i18n-provider';
import { QuestionFormData, FormErrors } from '@/types/question';
import { QuestionTypeStep } from './question-type-step';
import { McqForm } from './mcq-form';
import { AssignmentForm } from './assignment-form';
import { CodingForm } from './coding-form';
import { createQuestion } from '@/lib/actions/question';

const initialFormData: QuestionFormData = {
  question_name: '',
  question_description: '',
  difficulty: '',
  score: '',
  question_type: 0,
  category: [],
  sub_category: []
};

export function QuestionForm() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<QuestionFormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [currentStep, setCurrentStep] = useState<'type' | 'details'>('type');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTypeSelect = (typeId: number) => {
    setFormData({
      ...formData,
      question_type: typeId,
      mcq: undefined,
      assignment: undefined,
      coding: undefined
    });
    setCurrentStep('details');
  };

  const handleBack = () => {
    setCurrentStep('type');
    setErrors({});
  };

  const validateForm = (): {
    isValid: boolean;
    tabErrors: Record<string, string[]>;
  } => {
    const newErrors: FormErrors = {};
    const tabErrors: Record<string, string[]> = {};

    // Basic validation for all question types
    if (!formData.question_name.trim()) {
      newErrors.question_name = t('assessments.questionCreation.form.basicDetails.questionName.required');
      if (formData.question_type === 1) {
        tabErrors.basic = tabErrors.basic || [];
        tabErrors.basic.push(t('assessments.questionCreation.form.basicDetails.questionName.required'));
      }
    }

    if (!formData.question_description.trim()) {
      newErrors.question_description = t('assessments.questionCreation.form.basicDetails.questionDescription.required');
      if (formData.question_type === 1) {
        tabErrors.basic = tabErrors.basic || [];
        tabErrors.basic.push(t('assessments.questionCreation.form.basicDetails.questionDescription.required'));
      }
    }

    if (!formData.difficulty) {
      newErrors.difficulty = t('assessments.questionCreation.form.basicDetails.difficulty.required');
      if (formData.question_type === 1) {
        tabErrors.basic = tabErrors.basic || [];
        tabErrors.basic.push(t('assessments.questionCreation.form.basicDetails.difficulty.required'));
      }
    }

    if (!formData.score.trim()) {
      newErrors.score = t('assessments.questionCreation.form.basicDetails.score.required');
      if (formData.question_type === 1) {
        tabErrors.basic = tabErrors.basic || [];
        tabErrors.basic.push(t('assessments.questionCreation.form.basicDetails.score.required'));
      }
    }

    // MCQ specific validation
    if (formData.question_type === 2 && formData.mcq) {
      if (formData.mcq.mcq_type === 'NORMAL') {
        if (!formData.mcq.options || formData.mcq.options.length < 2) {
          newErrors['mcq.options'] = 'At least 2 options are required';
        } else if (!formData.mcq.options.some((opt) => opt.selected)) {
          newErrors['mcq.options'] =
            'Please select at least one correct answer';
        }
      } else if (formData.mcq.mcq_type === 'COMPREHENSION') {
        if (
          !formData.mcq.comprehension_data?.question_sets ||
          formData.mcq.comprehension_data.question_sets.length === 0
        ) {
          newErrors['mcq.comprehension'] =
            'At least one question set is required';
        } else {
          formData.mcq.comprehension_data.question_sets.forEach(
            (questionSet, index) => {
              if (!questionSet.question_name.trim()) {
                newErrors[`mcq.comprehension.${index}.question_name`] =
                  'Question name is required';
              }
              if (!questionSet.question_description.trim()) {
                newErrors[`mcq.comprehension.${index}.question_description`] =
                  'Question description is required';
              }
              if (!questionSet.options.some((opt) => opt.selected)) {
                newErrors[`mcq.comprehension.${index}.options`] =
                  'Please select at least one correct answer';
              }
            }
          );
        }
      }
    }

    // Coding specific validation
    if (formData.question_type === 1 && formData.coding) {
      // Additional Details tab validation
      if (!formData.coding.input_description.trim()) {
        newErrors['coding.input_description'] = 'Input description is required';
        tabErrors.additional = tabErrors.additional || [];
        tabErrors.additional.push('Input description is required');
      }
      if (!formData.coding.output_description.trim()) {
        newErrors['coding.output_description'] =
          'Output description is required';
        tabErrors.additional = tabErrors.additional || [];
        tabErrors.additional.push('Output description is required');
      }
      if (!formData.coding.constraints.trim()) {
        newErrors['coding.constraints'] = 'Constraints are required';
        tabErrors.additional = tabErrors.additional || [];
        tabErrors.additional.push('Constraints are required');
      }

      // Test Cases tab validation
      if (
        !formData.coding.test_cases ||
        formData.coding.test_cases.length === 0
      ) {
        newErrors['coding.test_cases'] = 'At least one test case is required';
        tabErrors.testcases = tabErrors.testcases || [];
        tabErrors.testcases.push('At least one test case is required');
      } else {
        formData.coding.test_cases.forEach((testCase, index) => {
          if (!testCase.input.trim()) {
            newErrors[`coding.test_cases.${index}.input`] =
              'Test case input is required';
            tabErrors.testcases = tabErrors.testcases || [];
            tabErrors.testcases.push(
              `Test case ${index + 1} input is required`
            );
          }
          if (!testCase.output.trim()) {
            newErrors[`coding.test_cases.${index}.output`] =
              'Test case output is required';
            tabErrors.testcases = tabErrors.testcases || [];
            tabErrors.testcases.push(
              `Test case ${index + 1} output is required`
            );
          }
        });
      }
    }

    // Assignment specific validation
    if (formData.question_type === 4 && formData.assignment) {
      if (!formData.assignment.skills.trim()) {
        newErrors['assignment.skills'] = 'Skills are required';
      }
    }

    setErrors(newErrors);
    return {
      isValid: Object.keys(newErrors).length === 0,
      tabErrors
    };
  };

  const prepareDataForSubmission = () => {
    const baseData = {
      question_name: formData.question_name,
      question_description: formData.question_description,
      difficulty: formData.difficulty,
      score: formData.score,
      question_type: formData.question_type,
      category: formData.category,
      sub_category: formData.sub_category
    };

    if (formData.question_type === 2 && formData.mcq) {
      return {
        ...baseData,
        mcq: formData.mcq
      };
    }

    if (formData.question_type === 1 && formData.coding) {
      return {
        ...baseData,
        coding: formData.coding
      };
    }

    if (formData.question_type === 4 && formData.assignment) {
      return {
        ...baseData,
        assignment: formData.assignment
      };
    }

    return baseData;
  };

  const showTabErrors = (tabErrors: Record<string, string[]>) => {
    Object.entries(tabErrors).forEach(([tab, errors]) => {
      const tabName =
        tab === 'basic'
          ? t('assessments.questionCreation.form.validation.basicDetailsTab')
          : tab === 'additional'
            ? t('assessments.questionCreation.form.validation.additionalDetailsTab')
            : tab === 'testcases'
              ? t('assessments.questionCreation.form.validation.testCasesTab')
              : tab === 'stubs'
                ? t('assessments.questionCreation.form.validation.stubsTab')
                : tab;

      toast.error(`${tabName} ${t('assessments.questionCreation.form.validation.tabErrors')}`, {
        description: errors.join(', '),
        duration: 5000
      });
    });
  };

  const handleSubmit = async () => {
    const { isValid, tabErrors } = validateForm();

    if (!isValid) {
      if (Object.keys(tabErrors).length > 0) {
        showTabErrors(tabErrors);
      } else {
        toast.error('Please fill in all required fields');
      }
      return;
    }

    setIsSubmitting(true);

    try {
      const submissionData = prepareDataForSubmission();
      await createQuestion(submissionData);

      toast.success(t('assessments.questionCreation.form.createSuccess'), {
        description: t('assessments.questionCreation.form.createSuccessDescription'),
        duration: 4000
      });

      // Reset form
      setFormData(initialFormData);
      setCurrentStep('type');
      setErrors({});
    } catch (error) {
      toast.error(t('assessments.questionCreation.form.createError'), {
        description:
          error instanceof Error
            ? error.message
            : t('assessments.questionCreation.form.unexpectedError'),
        duration: 5000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className='mb-8 space-y-4'>
      {currentStep === 'type' ? (
        <QuestionTypeStep onTypeSelect={handleTypeSelect} />
      ) : (
        <Card>
          <CardHeader className='pb-4'>
            <div className='flex items-center justify-between'>
              <CardTitle className='text-lg'>Create Question</CardTitle>
              <div className='flex gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={handleBack}
                  disabled={isSubmitting}
                >
                  {t('assessments.questionCreation.form.back')}
                </Button>
                <Button
                  size='sm'
                  onClick={handleSubmit}
                  className='gap-2'
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className='h-4 w-4 animate-spin' />
                      {t('assessments.questionCreation.form.creating')}
                    </>
                  ) : (
                    <>
                      <Save className='h-4 w-4' />
                      {t('assessments.questionCreation.form.create')}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {formData.question_type === 2 && (
              <McqForm
                formData={formData}
                setFormData={setFormData}
                errors={errors}
              />
            )}
            {formData.question_type === 4 && (
              <AssignmentForm
                formData={formData}
                setFormData={setFormData}
                errors={errors}
              />
            )}
            {formData.question_type === 1 && (
              <CodingForm
                formData={formData}
                setFormData={setFormData}
                errors={errors}
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
