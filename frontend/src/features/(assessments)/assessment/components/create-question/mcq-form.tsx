'use client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Plus, Trash2, Check, Circle, Upload, X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';
import { FormField } from '@/components/form-field';
import { DIFFICULTY_LEVEL } from '@/types/assessment';
import { QuestionFormData, FormErrors, MCQ_TYPES } from '@/types/question';
import { useRef } from 'react';

interface McqFormProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function McqForm({ formData, setFormData, errors }: McqFormProps) {
  const { t } = useTranslation();
  const mcqData = formData.mcq || { mcq_type: 'NORMAL', options: [] };

  const updateField = (field: keyof QuestionFormData, value: any) => {
    setFormData({ ...formData, [field]: value });
  };

  const updateMcqData = (updates: any) => {
    setFormData({
      ...formData,
      mcq: { ...mcqData, ...updates }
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
    updateMcqData({ options: updatedOptions });
  };

  const removeOption = (index: number) => {
    const updatedOptions = (mcqData.options || []).filter(
      (_, i) => i !== index
    );
    updateMcqData({ options: updatedOptions });
  };

  const handleImageUpload = (index: number, file: File | null) => {
    updateOption(index, 'image_file', file);
  };

  // Comprehension functions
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

  const removeQuestionSet = (setIndex: number) => {
    const comprehensionData = mcqData.comprehension_data || {
      question_sets: []
    };
    const updatedSets = comprehensionData.question_sets.filter(
      (_, i) => i !== setIndex
    );
    updateMcqData({
      comprehension_data: { question_sets: updatedSets }
    });
  };

  const addQuestionSetOption = (setIndex: number) => {
    const comprehensionData = mcqData.comprehension_data || {
      question_sets: []
    };
    const updatedSets = [...comprehensionData.question_sets];
    const newOption = {
      id: uuidv4(),
      option_name: '',
      selected: false,
      image_file: null
    };
    updatedSets[setIndex].options.push(newOption);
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

    updatedSets[setIndex] = {
      ...updatedSets[setIndex],
      options: updatedOptions
    };
    updateMcqData({
      comprehension_data: { question_sets: updatedSets }
    });
  };

  const removeQuestionSetOption = (setIndex: number, optionIndex: number) => {
    const comprehensionData = mcqData.comprehension_data || {
      question_sets: []
    };
    const updatedSets = [...comprehensionData.question_sets];
    updatedSets[setIndex].options = updatedSets[setIndex].options.filter(
      (_, i) => i !== optionIndex
    );
    updateMcqData({
      comprehension_data: { question_sets: updatedSets }
    });
  };

  const handleQuestionSetImageUpload = (
    setIndex: number,
    optionIndex: number,
    file: File | null
  ) => {
    updateQuestionSetOption(setIndex, optionIndex, 'image_file', file);
  };

  const ImageUploadComponent = ({
    imageFile,
    onImageChange,
    optionIndex
  }: {
    imageFile: File | null;
    onImageChange: (file: File | null) => void;
    optionIndex: number;
  }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] || null;
      onImageChange(file);
    };

    const removeImage = () => {
      onImageChange(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    return (
      <div className='space-y-2'>
        <div className='flex items-center gap-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => fileInputRef.current?.click()}
            className='h-7 gap-1 text-xs'
          >
            <Upload className='h-3 w-3' />
            {imageFile ? 'Change Image' : 'Add Image'}
          </Button>
          {imageFile && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={removeImage}
              className='text-destructive hover:bg-destructive/10 h-7 w-7 p-0'
            >
              <X className='h-3 w-3' />
            </Button>
          )}
        </div>

        <Input
          ref={fileInputRef}
          type='file'
          accept='image/*'
          onChange={handleFileChange}
          className='hidden'
        />

        {imageFile && (
          <div className='text-muted-foreground text-xs'>
            Selected: {imageFile.name}
          </div>
        )}
      </div>
    );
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

      {/* Normal MCQ Options */}
      {mcqData.mcq_type === 'NORMAL' && (
        <div className='space-y-4'>
          <div className='flex items-center justify-between'>
            <div>
              <Label className='text-sm font-medium'>{t('assessments.questionCreation.answerOptions.title')}</Label>
              <p className='text-muted-foreground mt-1 text-xs'>
                {t('assessments.questionCreation.answerOptions.description')}
              </p>
            </div>
            <Button
              onClick={addOption}
              size='sm'
              variant='outline'
              className='h-8 gap-1'
            >
              <Plus className='h-3 w-3' />
              {t('assessments.questionCreation.answerOptions.addOption')}
            </Button>
          </div>

          <div className='space-y-3'>
            {(mcqData.options || []).map((option, index) => (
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
                  <div className='flex items-start gap-3'>
                    <button
                      type='button'
                      onClick={() =>
                        updateOption(index, 'selected', !option.selected)
                      }
                      className={cn(
                        'mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border-2 transition-all',
                        option.selected
                          ? 'border-green-500 bg-green-500 text-white'
                          : 'border-muted-foreground hover:border-green-500'
                      )}
                    >
                      {option.selected ? (
                        <Check className='h-3 w-3' />
                      ) : (
                        <Circle className='h-3 w-3 opacity-0' />
                      )}
                    </button>

                    <div className='flex-1 space-y-3'>
                      <div className='flex items-center gap-2'>
                        <Badge variant='secondary' className='h-5 text-xs'>
                          Option {String.fromCharCode(65 + index)}
                        </Badge>
                        {option.selected && (
                          <Badge className='h-5 bg-green-100 text-xs text-green-800 hover:bg-green-100'>
                            Correct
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
                        placeholder={`${t('assessments.questionCreation.answerOptions.optionPlaceholder')} ${String.fromCharCode(65 + index)}`}
                      />

                      {/* <ImageUploadComponent
                        imageFile={option.image_file}
                        onImageChange={(file) => handleImageUpload(index, file)}
                        optionIndex={index}
                      /> */}
                    </div>

                    <Button
                      onClick={() => removeOption(index)}
                      size='sm'
                      variant='ghost'
                      className='text-destructive hover:bg-destructive/10 h-8 w-8 p-0'
                    >
                      <Trash2 className='h-3 w-3' />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            {(mcqData.options || []).length === 0 && (
              <Card className='border-dashed'>
                <CardContent className='flex flex-col items-center justify-center py-8'>
                  <p className='text-muted-foreground text-sm'>
                    {t('assessments.questionCreation.answerOptions.emptyState.description')}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Comprehension MCQ Question Sets */}
      {mcqData.mcq_type === 'COMPREHENSION' && (
        <div className='space-y-4'>
          <div className='flex items-center justify-between'>
            <Label className='text-sm font-medium'>{t('assessments.questionCreation.comprehension.title')}</Label>
            <Button
              onClick={addQuestionSet}
              size='sm'
              variant='outline'
              className='h-8 gap-1'
            >
              <Plus className='h-3 w-3' />
              {t('assessments.questionCreation.comprehension.addQuestionSet')}
            </Button>
          </div>

          <div className='space-y-4'>
            {(mcqData.comprehension_data?.question_sets || []).map(
              (questionSet, setIndex) => (
                <Card key={setIndex} className='border-2'>
                  <CardContent className='p-4'>
                    <div className='space-y-4'>
                      <div className='flex items-center justify-between'>
                        <Badge variant='outline' className='text-xs'>
                          {t('assessments.questionCreation.comprehension.questionSetTitle').replace('{{index}}', String(setIndex + 1))}
                        </Badge>
                        <Button
                          onClick={() => removeQuestionSet(setIndex)}
                          size='sm'
                          variant='ghost'
                          className='text-destructive hover:bg-destructive/10 h-6 w-6 p-0'
                        >
                          <Trash2 className='h-3 w-3' />
                        </Button>
                      </div>

                      <FormField
                        label='Question Name'
                        name={`question_set_${setIndex}_name`}
                        value={questionSet.question_name}
                        onChange={(value) =>
                          updateQuestionSet(setIndex, 'question_name', value)
                        }
                        placeholder={t('assessments.questionCreation.comprehension.questionName.placeholder')}
                        required
                      />

                      <FormField
                        label='Question Description'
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
                        placeholder={t('assessments.questionCreation.comprehension.questionDescription.placeholder')}
                        minHeight='300px'
                        required
                      />

                      <div className='grid grid-cols-2 gap-4'>
                        <FormField
                          label='Difficulty'
                          name={`question_set_${setIndex}_difficulty`}
                          value={questionSet.difficulty}
                          onChange={(value) =>
                            updateQuestionSet(setIndex, 'difficulty', value)
                          }
                          type='select'
                          options={DIFFICULTY_LEVEL}
                          required
                        />

                        <FormField
                          label='Score'
                          name={`question_set_${setIndex}_score`}
                          value={questionSet.score}
                          onChange={(value) =>
                            updateQuestionSet(setIndex, 'score', value)
                          }
                          placeholder={t('assessments.questionCreation.comprehension.score.placeholder')}
                          required
                        />
                      </div>

                      {/* Question Set Options */}
                      <div className='space-y-3'>
                        <div className='flex items-center justify-between'>
                          <div>
                            <Label className='text-xs font-medium'>
                              Options
                            </Label>
                            <p className='text-muted-foreground text-xs'>
                              {t('assessments.questionCreation.answerOptions.description')}
                            </p>
                          </div>
                          <Button
                            onClick={() => addQuestionSetOption(setIndex)}
                            size='sm'
                            variant='outline'
                            className='h-6 gap-1 text-xs'
                          >
                            <Plus className='h-2 w-2' />
                            {t('assessments.questionCreation.answerOptions.addOption')}
                          </Button>
                        </div>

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
                            <CardContent className='p-3'>
                              <div className='flex items-start gap-3'>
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
                                    'mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border-2 transition-all',
                                    option.selected
                                      ? 'border-green-500 bg-green-500'
                                      : 'border-muted-foreground hover:border-green-500'
                                  )}
                                >
                                  {option.selected && (
                                    <Check className='h-2 w-2 text-white' />
                                  )}
                                </button>

                                <div className='flex-1 space-y-2'>
                                  <div className='flex items-center gap-2'>
                                    <Badge
                                      variant='secondary'
                                      className='h-4 text-xs'
                                    >
                                      {String.fromCharCode(65 + optionIndex)}
                                    </Badge>
                                    {option.selected && (
                                      <Badge className='h-4 bg-green-100 text-xs text-green-800 hover:bg-green-100'>
                                        Correct
                                      </Badge>
                                    )}
                                  </div>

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
                                    placeholder={`${t('assessments.questionCreation.answerOptions.optionPlaceholder')} ${String.fromCharCode(65 + optionIndex)}`}
                                  />

                                  {/* <ImageUploadComponent
                                    imageFile={option.image_file}
                                    onImageChange={(file) =>
                                      handleQuestionSetImageUpload(
                                        setIndex,
                                        optionIndex,
                                        file
                                      )
                                    }
                                    optionIndex={optionIndex}
                                  /> */}
                                </div>

                                <Button
                                  onClick={() =>
                                    removeQuestionSetOption(
                                      setIndex,
                                      optionIndex
                                    )
                                  }
                                  size='sm'
                                  variant='ghost'
                                  className='text-destructive hover:bg-destructive/10 h-6 w-6 p-0'
                                >
                                  <Trash2 className='h-2 w-2' />
                                </Button>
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
                <CardContent className='flex flex-col items-center justify-center py-8'>
                  <p className='text-muted-foreground text-sm'>
                    {t('assessments.questionCreation.comprehension.emptyState.description')}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {errors['mcq.options'] && (
        <p className='text-destructive text-xs'>{errors['mcq.options']}</p>
      )}
    </div>
  );
}
