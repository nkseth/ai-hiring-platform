'use client';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Plus,
  Trash2,
  Check,
  Circle,
  FileText,
  ClipboardList
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';
import { FormField } from '@/components/form-field';
import { DIFFICULTY_LEVEL } from '@/types/assessment';
import { QuestionFormData, FormErrors, MCQ_TYPES } from '@/types/question';

interface McqDetailsTabProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function McqDetailsTab({
  formData,
  setFormData,
  errors
}: McqDetailsTabProps) {
  const mcqData = formData.mcq || { mcq_type: 'NORMAL', options: [] };
   const { t } = useTranslation();
  const updateMcqData = (updates: any) => {
    setFormData({
      ...formData,
      mcq: {
        ...mcqData,
        ...updates
      }
    });
  };

  const addOption = () => {
    const newOption = {
      id: uuidv4(),
      option_name: '',
      selected: false,
      image_file: null
    };

    updateMcqData({
      options: [...(mcqData.options || []), newOption]
    });
  };

  const updateOption = (index: number, field: string, value: any) => {
    const updatedOptions = [...(mcqData.options || [])];
    updatedOptions[index] = { ...updatedOptions[index], [field]: value };

    if (field === 'selected' && value) {
      updatedOptions.forEach((opt, i) => {
        if (i !== index) opt.selected = false;
      });
    }

    updateMcqData({ options: updatedOptions });
  };

  const removeOption = (index: number) => {
    const updatedOptions = (mcqData.options || []).filter(
      (_, i) => i !== index
    );
    updateMcqData({ options: updatedOptions });
  };

  const addQuestionSet = () => {
    const newQuestionSet = {
      question_name: '',
      question_description: '',
      difficulty: '1',
      score: '1',
      options: [
        { id: uuidv4(), option_name: '', selected: false, image_file: null },
        { id: uuidv4(), option_name: '', selected: false, image_file: null }
      ]
    };

    const comprehensionData = mcqData.comprehension_data || {
      question_sets: []
    };
    updateMcqData({
      comprehension_data: {
        question_sets: [...comprehensionData.question_sets, newQuestionSet]
      }
    });
  };

  const updateQuestionSet = (setIndex: number, field: string, value: any) => {
    const comprehensionData = mcqData.comprehension_data || {
      question_sets: []
    };
    const updatedSets = [...comprehensionData.question_sets];
    updatedSets[setIndex] = { ...updatedSets[setIndex], [field]: value };

    updateMcqData({
      comprehension_data: { question_sets: updatedSets }
    });
  };

  const updateQuestionSetOption = (
    setIndex: number,
    optionIndex: number,
    field: string,
    value: any
  ) => {
    const comprehensionData = mcqData.comprehension_data || {
      question_sets: []
    };
    const updatedSets = [...comprehensionData.question_sets];
    const updatedOptions = [...updatedSets[setIndex].options];
    updatedOptions[optionIndex] = {
      ...updatedOptions[optionIndex],
      [field]: value
    };

    if (field === 'selected' && value) {
      updatedOptions.forEach((opt, i) => {
        if (i !== optionIndex) opt.selected = false;
      });
    }

    updatedSets[setIndex] = {
      ...updatedSets[setIndex],
      options: updatedOptions
    };
    updateMcqData({
      comprehension_data: { question_sets: updatedSets }
    });
  };

  return (
    <div className='space-y-8'>
      <FormField
        label={t('assessments.questionCreation.mcq.type.label')}
        name='mcq_type'
        value={mcqData.mcq_type}
        onChange={(value) =>
          updateMcqData({ mcq_type: value as 'NORMAL' | 'COMPREHENSION' })
        }
        type='select'
        options={MCQ_TYPES}
        placeholder={t('assessments.questionCreation.mcq.type.placeholder')}
        required
      />

      {mcqData.mcq_type === 'NORMAL' && (
        <div className='space-y-6'>
          <div className='flex items-center justify-between'>
            <div>
              <Label className='text-lg font-semibold'>{t('assessments.questionCreation.mcq.answerOptions.title')}</Label>
              <p className='text-muted-foreground mt-1 text-sm'>
                {t('assessments.questionCreation.mcq.answerOptions.description')}
              </p>
            </div>
            <Button onClick={addOption} size='sm' className='gap-2'>
              <Plus className='h-4 w-4' />
              {t('assessments.questionCreation.mcq.answerOptions.addOption')}
            </Button>
          </div>

          <div className='space-y-4'>
            {(mcqData.options || []).map((option, index) => (
              <Card
                key={option.id}
                className={cn(
                  'transition-all duration-200 hover:shadow-md',
                  option.selected
                    ? 'border-green-500 bg-green-50 dark:bg-green-950/20'
                    : 'hover:border-muted-foreground/50'
                )}
              >
                <CardContent className='p-6'>
                  <div className='flex items-start gap-4'>
                    <button
                      type='button'
                      onClick={() =>
                        updateOption(index, 'selected', !option.selected)
                      }
                      className={cn(
                        'mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all',
                        option.selected
                          ? 'border-green-500 bg-green-500 text-white'
                          : 'border-muted-foreground hover:border-green-500'
                      )}
                    >
                      {option.selected ? (
                        <Check className='h-4 w-4' />
                      ) : (
                        <Circle className='h-4 w-4 opacity-0' />
                      )}
                    </button>

                    <div className='flex-1 space-y-3'>
                      <div className='flex items-center gap-2'>
                        <Badge variant='secondary' className='text-xs'>
                          {t('assessments.questionCreation.mcq.answerOptions.optionLabel')} {String.fromCharCode(65 + index)}
                        </Badge>
                        {option.selected && (
                          <Badge className='bg-green-100 text-green-800 hover:bg-green-100'>
                            {t('assessments.questionCreation.mcq.answerOptions.correctAnswer')}
                          </Badge>
                        )}
                      </div>
                      <FormField
                        label=''
                        name={`option_${index}`}
                        value={option.option_name}
                        onChange={(value) =>
                          updateOption(index, 'option_name', value)
                        }
                        placeholder={t('assessments.questionCreation.mcq.answerOptions.optionPlaceholder')}
                      />
                    </div>

                    <Button
                      onClick={() => removeOption(index)}
                      size='sm'
                      variant='ghost'
                      className='text-destructive hover:bg-destructive/10 hover:text-destructive'
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            {(mcqData.options || []).length === 0 && (
              <Card className='border-dashed'>
                <CardContent className='flex flex-col items-center justify-center py-12'>
                  <ClipboardList className='text-muted-foreground mb-4 h-12 w-12' />
                  <p className='text-muted-foreground text-center'>
                    {t('assessments.questionCreation.mcq.answerOptions.emptyState.description')}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {mcqData.mcq_type === 'COMPREHENSION' && (
        <div className='space-y-6'>
          <div className='flex items-center justify-between'>
            <div>
              <Label className='text-lg font-semibold'>{t('assessments.questionCreation.mcq.comprehension.title')}</Label>
              <p className='text-muted-foreground mt-1 text-sm'>
                {t('assessments.questionCreation.mcq.comprehension.description')}
              </p>
            </div>
            <Button onClick={addQuestionSet} size='sm' className='gap-2'>
              <Plus className='h-4 w-4' />
              {t('assessments.questionCreation.mcq.comprehension.addQuestionSet')}
            </Button>
          </div>

          <div className='space-y-8'>
            {(mcqData.comprehension_data?.question_sets || []).map(
              (questionSet, setIndex) => (
                <Card key={setIndex} className='border-2'>
                  <CardContent className='p-6'>
                    <div className='space-y-6'>
                      <div className='flex items-center justify-between'>
                        <Badge variant='outline' className='text-sm'>
                          {t('assessments.questionCreation.mcq.comprehension.questionSetTitle').replace('{index}', String(setIndex + 1))}
                        </Badge>
                      </div>

                      <FormField
                        label={t('assessments.questionCreation.mcq.comprehension.questionName.label')}
                        name={`question_set_${setIndex}_name`}
                        value={questionSet.question_name}
                        onChange={(value) =>
                          updateQuestionSet(setIndex, 'question_name', value)
                        }
                        placeholder={t('assessments.questionCreation.mcq.comprehension.questionName.placeholder')}
                        required
                      />

                      <FormField
                        label={t('assessments.questionCreation.mcq.comprehension.questionDescription.label')}
                        name={`question_set_${setIndex}_description`}
                        value={questionSet.question_description}
                        onChange={(value) =>
                          updateQuestionSet(
                            setIndex,
                            'question_description',
                            value
                          )
                        }
                        type='html-editor'
                        placeholder={t('assessments.questionCreation.mcq.comprehension.questionDescription.placeholder')}
                        minHeight='300px'
                        required
                      />

                      <div className='grid grid-cols-2 gap-4'>
                        <FormField
                          label={t('assessments.questionCreation.mcq.comprehension.difficulty.label')}
                          name={`question_set_${setIndex}_difficulty`}
                          value={questionSet.difficulty}
                          onChange={(value) =>
                            updateQuestionSet(setIndex, 'difficulty', value)
                          }
                          type='select'
                          options={DIFFICULTY_LEVEL}
                          placeholder={t('assessments.questionCreation.mcq.comprehension.difficulty.placeholder')}
                          required
                        />

                        <FormField
                          label={t('assessments.questionCreation.mcq.comprehension.score.label')}
                          name={`question_set_${setIndex}_score`}
                          value={questionSet.score}
                          onChange={(value) =>
                            updateQuestionSet(setIndex, 'score', value)
                          }
                          placeholder={t('assessments.questionCreation.mcq.comprehension.score.placeholder')}
                          required
                        />
                      </div>

                      <div className='space-y-4'>
                        <Label className='text-sm font-medium'>{t('assessments.questionCreation.mcq.answerOptions.title')}</Label>
                        {questionSet.options.map((option, optionIndex) => (
                          <Card
                            key={option.id}
                            className={cn(
                              'transition-all duration-200',
                              option.selected
                                ? 'border-green-500 bg-green-50 dark:bg-green-950/20'
                                : 'hover:border-muted-foreground/50'
                            )}
                          >
                            <CardContent className='p-4'>
                              <div className='flex items-start gap-4'>
                                <button
                                  type='button'
                                  onClick={() =>
                                    updateQuestionSetOption(
                                      setIndex,
                                      optionIndex,
                                      'selected',
                                      !option.selected
                                    )
                                  }
                                  className={cn(
                                    'mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all',
                                    option.selected
                                      ? 'border-green-500 bg-green-500'
                                      : 'border-muted-foreground hover:border-green-500'
                                  )}
                                >
                                  {option.selected && (
                                    <Check className='h-3 w-3 text-white' />
                                  )}
                                </button>

                                <div className='flex-1'>
                                  <FormField
                                    label=''
                                    name={`question_set_${setIndex}_option_${optionIndex}`}
                                    value={option.option_name}
                                    onChange={(value) =>
                                      updateQuestionSetOption(
                                        setIndex,
                                        optionIndex,
                                        'option_name',
                                        value
                                      )
                                    }
                                    placeholder={t('assessments.questionCreation.mcq.answerOptions.optionPlaceholder')}
                                  />
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            )}

            {(mcqData.comprehension_data?.question_sets || []).length === 0 && (
              <Card className='border-dashed'>
                <CardContent className='flex flex-col items-center justify-center py-12'>
                  <FileText className='text-muted-foreground mb-4 h-12 w-12' />
                  <p className='text-muted-foreground text-center'>
                    {t('assessments.questionCreation.mcq.comprehension.emptyState.description')}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
