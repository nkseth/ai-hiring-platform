'use client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2 } from 'lucide-react';
import { FormField } from '@/components/form-field';
import { QuestionFormData, FormErrors } from '@/types/question';
import { useTranslation } from '@/components/providers/i18n-provider';

interface TestCasesTabProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function TestCasesTab({
  formData,
  setFormData,
  errors
}: TestCasesTabProps) {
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

  const addTestCase = () => {
    const newTestCase = { input: '', output: '' };
    updateCodingData({
      test_cases: [...codingData.test_cases, newTestCase]
    });
  };

  const updateTestCase = (index: number, field: string, value: string) => {
    const updatedTestCases = [...codingData.test_cases];
    updatedTestCases[index] = { ...updatedTestCases[index], [field]: value };
    updateCodingData({ test_cases: updatedTestCases });
  };

  const removeTestCase = (index: number) => {
    const updatedTestCases = codingData.test_cases.filter(
      (_, i) => i !== index
    );
    updateCodingData({ test_cases: updatedTestCases });
  };

  return (
    <div className='space-y-6'>
      {/* Test Cases */}
      <div className='space-y-4'>
        <div className='flex items-center justify-between'>
          <div>
            <Label className='text-sm font-medium'>{t('questions.codingForm.testCases.title')}</Label>
            <p className='text-muted-foreground mt-1 text-xs'>
              {t('questions.codingForm.testCases.description')}
            </p>
          </div>
          <Button
            onClick={addTestCase}
            size='sm'
            variant='outline'
            className='h-8 gap-1'
          >
            <Plus className='h-3 w-3' />
            {t('questions.codingForm.testCases.addTestCase')}
          </Button>
        </div>

        <div className='space-y-3'>
          {codingData.test_cases.map((testCase, index) => (
            <Card key={index} className='border'>
              <CardContent className='p-4'>
                <div className='mb-3 flex items-center justify-between'>
                  <Badge variant='outline' className='text-xs'>
                    {t('questions.codingForm.testCases.testCase')} {index + 1}
                  </Badge>
                  <Button
                    onClick={() => removeTestCase(index)}
                    size='sm'
                    variant='ghost'
                    className='text-destructive hover:bg-destructive/10 h-6 w-6 p-0'
                  >
                    <Trash2 className='h-3 w-3' />
                  </Button>
                </div>

                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  <FormField
                    label={t('questions.codingForm.testCases.input')}
                    name={`test_input_${index}`}
                    value={testCase.input}
                    onChange={(value) => updateTestCase(index, 'input', value)}
                    type='textarea'
                    placeholder={t('questions.codingForm.testCases.testInputPlaceholder')}
                    rows={4}
                    required
                  />

                  <FormField
                    label={t('questions.codingForm.testCases.output')}
                    name={`test_output_${index}`}
                    value={testCase.output}
                    onChange={(value) => updateTestCase(index, 'output', value)}
                    type='textarea'
                    placeholder={t('questions.codingForm.testCases.testOutputPlaceholder')}
                    rows={4}
                    required
                  />
                </div>
              </CardContent>
            </Card>
          ))}

          {codingData.test_cases.length === 0 && (
            <Card className='border-dashed'>
              <CardContent className='flex flex-col items-center justify-center py-8'>
                <p className='text-muted-foreground text-center text-sm'>
                  {t('questions.codingForm.testCases.noTestCases')}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
