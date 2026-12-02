'use client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2 } from 'lucide-react';
import { FormField } from '@/components/form-field';
import { QuestionFormData, FormErrors } from '@/types/question';
import { useTranslation } from '@/components/providers/i18n-provider';

interface AdditionalDetailsTabProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function AdditionalDetailsTab({
  formData,
  setFormData,
  errors
}: AdditionalDetailsTabProps) {
  const { t } = useTranslation();
  
  const codingData = formData.coding || {
    sample_test_cases: [],
    test_cases: [],
    constraints: '',
    input_description: '',
    output_description: '',
    tags: '',
    stubs: []
  };

  const updateCodingData = (updates: any) => {
    setFormData({
      ...formData,
      coding: { ...codingData, ...updates }
    });
  };

  const addSampleTestCase = () => {
    const newTestCase = { input: '', output: '', explanation: '' };
    updateCodingData({
      sample_test_cases: [...codingData.sample_test_cases, newTestCase]
    });
  };

  const updateSampleTestCase = (
    index: number,
    field: string,
    value: string
  ) => {
    const updatedTestCases = [...codingData.sample_test_cases];
    updatedTestCases[index] = { ...updatedTestCases[index], [field]: value };
    updateCodingData({ sample_test_cases: updatedTestCases });
  };

  const removeSampleTestCase = (index: number) => {
    const updatedTestCases = codingData.sample_test_cases.filter(
      (_, i) => i !== index
    );
    updateCodingData({ sample_test_cases: updatedTestCases });
  };

  return (
    <div className='space-y-6'>
      {/* Problem Descriptions */}
      <div className='space-y-4'>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
          <FormField
            label={t('questions.codingForm.additionalDetails.inputDescription')}
            name='input_description'
            value={codingData.input_description}
            onChange={(value) => updateCodingData({ input_description: value })}
            error={errors['coding.input_description']}
            type='textarea'
            placeholder={t('questions.codingForm.additionalDetails.inputDescriptionPlaceholder')}
            rows={4}
            required
          />

          <FormField
            label={t('questions.codingForm.additionalDetails.outputDescription')}
            name='output_description'
            value={codingData.output_description}
            onChange={(value) =>
              updateCodingData({ output_description: value })
            }
            error={errors['coding.output_description']}
            type='textarea'
            placeholder={t('questions.codingForm.additionalDetails.outputDescriptionPlaceholder')}
            rows={4}
            required
          />
        </div>

        <FormField
          label={t('questions.codingForm.additionalDetails.constraints')}
          name='constraints'
          value={codingData.constraints}
          onChange={(value) => updateCodingData({ constraints: value })}
          error={errors['coding.constraints']}
          type='textarea'
          placeholder={t('questions.codingForm.additionalDetails.constraintsPlaceholder')}
          rows={3}
          required
        />
      </div>

      {/* Sample Test Cases */}
      <div className='space-y-4'>
        <div className='flex items-center justify-between'>
          <div>
            <Label className='text-sm font-medium'>{t('questions.codingForm.additionalDetails.sampleTestCases')}</Label>
            <p className='text-muted-foreground mt-1 text-xs'>
              {t('questions.codingForm.additionalDetails.sampleTestCasesDescription')}
            </p>
          </div>
          <Button
            onClick={addSampleTestCase}
            size='sm'
            variant='outline'
            className='h-8 gap-1'
          >
            <Plus className='h-3 w-3' />
            {t('questions.codingForm.additionalDetails.addSample')}
          </Button>
        </div>

        <div className='space-y-4'>
          {codingData.sample_test_cases.map((testCase, index) => (
            <Card key={index} className='border'>
              <CardContent className='p-4'>
                <div className='mb-4 flex items-center justify-between'>
                  <Badge variant='outline' className='text-xs'>
                    {t('questions.codingForm.additionalDetails.sampleTestCase')} {index + 1}
                  </Badge>
                  <Button
                    onClick={() => removeSampleTestCase(index)}
                    size='sm'
                    variant='ghost'
                    className='text-destructive hover:bg-destructive/10 h-6 w-6 p-0'
                  >
                    <Trash2 className='h-3 w-3' />
                  </Button>
                </div>

                <div className='space-y-4'>
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <FormField
                      label={`${t('questions.codingForm.additionalDetails.sampleInput')} ${index + 1}`}
                      name={`sample_input_${index}`}
                      value={testCase.input}
                      onChange={(value) =>
                        updateSampleTestCase(index, 'input', value)
                      }
                      type='textarea'
                      placeholder={t('questions.codingForm.additionalDetails.sampleInputPlaceholder')}
                      rows={4}
                      required
                    />

                    <FormField
                      label={`${t('questions.codingForm.additionalDetails.sampleOutput')} ${index + 1}`}
                      name={`sample_output_${index}`}
                      value={testCase.output}
                      onChange={(value) =>
                        updateSampleTestCase(index, 'output', value)
                      }
                      type='textarea'
                      placeholder={t('questions.codingForm.additionalDetails.sampleOutputPlaceholder')}
                      rows={4}
                      required
                    />
                  </div>

                  <FormField
                    label={`${t('questions.codingForm.additionalDetails.explanation')} ${index + 1}`}
                    name={`sample_explanation_${index}`}
                    value={testCase.explanation}
                    onChange={(value) =>
                      updateSampleTestCase(index, 'explanation', value)
                    }
                    type='html-editor'
                    placeholder={t('questions.codingForm.additionalDetails.explanationPlaceholder')}
                    minHeight='100px'
                  />
                </div>
              </CardContent>
            </Card>
          ))}

          {codingData.sample_test_cases.length === 0 && (
            <Card className='border-dashed'>
              <CardContent className='flex flex-col items-center justify-center py-8'>
                <p className='text-muted-foreground text-center text-sm'>
                  {t('questions.codingForm.additionalDetails.noSampleTestCases')}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
