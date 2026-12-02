'use client';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/components/providers/i18n-provider';
import { PROGRAMMING_LANGUAGES } from '@/types/assessment';
import { QuestionFormData, FormErrors } from '@/types/question';
import { Plus, Trash2, Code, TestTube, FileCode } from 'lucide-react';

interface CodingDetailsTabProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function CodingDetailsTab({
  formData,
  setFormData,
  errors
}: CodingDetailsTabProps) {
  const { t } = useTranslation();
  const codingData = formData.coding || {
    sample_test_cases: [],
    constraints: '',
    input_description: '',
    output_description: '',
    tags: '',
    test_cases: [],
    stubs: []
  };

  const updateCodingData = (updates: any) => {
    setFormData({
      ...formData,
      coding: {
        ...codingData,
        ...updates
      }
    });
  };

  const addSampleTestCase = () => {
    const newTestCase = {
      input: '',
      output: '',
      explanation: ''
    };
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

  const addTestCase = () => {
    const newTestCase = {
      input: '',
      output: ''
    };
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

  const addStub = () => {
    const newStub = {
      language_id: '',
      code: ''
    };
    updateCodingData({
      stubs: [...codingData.stubs, newStub]
    });
  };

  const updateStub = (index: number, field: string, value: string) => {
    const updatedStubs = [...codingData.stubs];
    updatedStubs[index] = { ...updatedStubs[index], [field]: value };
    updateCodingData({ stubs: updatedStubs });
  };

  const removeStub = (index: number) => {
    const updatedStubs = codingData.stubs.filter((_, i) => i !== index);
    updateCodingData({ stubs: updatedStubs });
  };

  return (
    <div className='space-y-8'>
      {/* Problem Description */}
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <FileCode className='h-5 w-5' />
            {t('assessments.questionCreation.coding.problemDescription.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className='space-y-6'>
          <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
            <FormField
              label={t('assessments.questionCreation.coding.problemDescription.inputDescription.label')}
              name='input_description'
              value={codingData.input_description}
              onChange={(value) =>
                updateCodingData({ input_description: value })
              }
              error={errors['coding.input_description']}
              type='textarea'
              placeholder={t('assessments.questionCreation.coding.problemDescription.inputDescription.placeholder')}
              rows={6}
              required
            />

            <FormField
              label={t('assessments.questionCreation.coding.problemDescription.outputDescription.label')}
              name='output_description'
              value={codingData.output_description}
              onChange={(value) =>
                updateCodingData({ output_description: value })
              }
              error={errors['coding.output_description']}
              type='textarea'
              placeholder={t('assessments.questionCreation.coding.problemDescription.outputDescription.placeholder')}
              rows={6}
              required
            />
          </div>

          <FormField
            label={t('assessments.questionCreation.coding.problemDescription.constraints.label')}
            name='constraints'
            value={codingData.constraints}
            onChange={(value) => updateCodingData({ constraints: value })}
            error={errors['coding.constraints']}
            type='textarea'
            placeholder={t('assessments.questionCreation.coding.problemDescription.constraints.placeholder')}
            rows={4}
            required
          />

          <FormField
            label={t('assessments.questionCreation.coding.problemDescription.tags.label')}
            name='tags'
            value={codingData.tags}
            onChange={(value) => updateCodingData({ tags: value })}
            placeholder={t('assessments.questionCreation.coding.problemDescription.tags.placeholder')}
          />
        </CardContent>
      </Card>

      {/* Code Stubs Section */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <CardTitle className='flex items-center gap-2'>
              <Code className='h-5 w-5' />
              {t('assessments.questionCreation.coding.codeStubs.title')}
            </CardTitle>
            <Button onClick={addStub} size='sm' className='gap-2'>
              <Plus className='h-4 w-4' />
              {t('assessments.questionCreation.coding.codeStubs.addStub')}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className='space-y-6'>
            {codingData.stubs.map((stub, index) => (
              <Card key={index} className='border-2'>
                <CardContent className='p-6'>
                  <div className='mb-4 flex items-center justify-between'>
                    <Badge variant='outline'>{t('assessments.questionCreation.coding.codeStubs.stubTitle').replace('{index}', String(index + 1))}</Badge>
                    <Button
                      onClick={() => removeStub(index)}
                      size='sm'
                      variant='ghost'
                      className='text-destructive hover:bg-destructive/10'
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>

                  <div className='space-y-4'>
                    <FormField
                      label='Programming Language'
                      name={`stub_language_${index}`}
                      value={stub.language_id}
                      onChange={(value) =>
                        updateStub(index, 'language_id', value)
                      }
                      type='select'
                      options={PROGRAMMING_LANGUAGES}
                      placeholder='Select programming language'
                      required
                    />

                    <FormField
                      label='Code Template'
                      name={`stub_code_${index}`}
                      value={stub.code}
                      onChange={(value) => updateStub(index, 'code', value)}
                      type='textarea'
                      placeholder='Enter the code template/stub for this language...'
                      rows={8}
                      required
                    />
                  </div>
                </CardContent>
              </Card>
            ))}

            {codingData.stubs.length === 0 && (
              <Card className='border-dashed'>
                <CardContent className='flex flex-col items-center justify-center py-12'>
                  <Code className='text-muted-foreground mb-4 h-12 w-12' />
                  <p className='text-muted-foreground text-center'>
                    No code stubs added yet. Click &quot;Add Code Stub&quot; to
                    provide language-specific templates.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Sample Test Cases */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <CardTitle className='flex items-center gap-2'>
              <TestTube className='h-5 w-5' />
              Sample Test Cases
            </CardTitle>
            <Button onClick={addSampleTestCase} size='sm' className='gap-2'>
              <Plus className='h-4 w-4' />
              Add Sample Test Case
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className='space-y-6'>
            {codingData.sample_test_cases.map((testCase, index) => (
              <Card key={index} className='border-2'>
                <CardContent className='p-6'>
                  <div className='mb-4 flex items-center justify-between'>
                    <Badge variant='outline'>
                      {t('assessments.questionCreation.sampleTestCases.testCaseTitle').replace('{{index}}', String(index + 1))}
                    </Badge>
                    <Button
                      onClick={() => removeSampleTestCase(index)}
                      size='sm'
                      variant='ghost'
                      className='text-destructive hover:bg-destructive/10'
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>

                  <div className='space-y-4'>
                    <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                      <FormField
                        label={t('assessments.questionCreation.sampleTestCases.input.label')}
                        name={`sample_input_${index}`}
                        value={testCase.input}
                        onChange={(value) =>
                          updateSampleTestCase(index, 'input', value)
                        }
                        type='textarea'
                        placeholder={t('assessments.questionCreation.sampleTestCases.input.placeholder')}
                        rows={4}
                        required
                      />

                      <FormField
                        label={t('assessments.questionCreation.sampleTestCases.output.label')}
                        name={`sample_output_${index}`}
                        value={testCase.output}
                        onChange={(value) =>
                          updateSampleTestCase(index, 'output', value)
                        }
                        type='textarea'
                        placeholder={t('assessments.questionCreation.sampleTestCases.output.placeholder')}
                        rows={4}
                        required
                      />
                    </div>

                    <FormField
                      label={t('assessments.questionCreation.sampleTestCases.explanation.label')}
                      name={`sample_explanation_${index}`}
                      value={testCase.explanation}
                      onChange={(value) =>
                        updateSampleTestCase(index, 'explanation', value)
                      }
                      type='html-editor'
                      placeholder={t('assessments.questionCreation.sampleTestCases.explanation.placeholder')}
                      minHeight='300px'
                    />
                  </div>
                </CardContent>
              </Card>
            ))}

            {codingData.sample_test_cases.length === 0 && (
              <Card className='border-dashed'>
                <CardContent className='flex flex-col items-center justify-center py-12'>
                  <TestTube className='text-muted-foreground mb-4 h-12 w-12' />
                  <p className='text-muted-foreground text-center'>
                    {t('assessments.questionCreation.sampleTestCases.emptyState.description')}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Hidden Test Cases */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
            <CardTitle className='flex items-center gap-2'>
              <TestTube className='h-5 w-5' />
              {t('assessments.questionCreation.actualTestCases.title')}
            </CardTitle>
            <Button onClick={addTestCase} size='sm' className='gap-2'>
              <Plus className='h-4 w-4' />
              {t('assessments.questionCreation.actualTestCases.addTestCase')}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className='space-y-6'>
            {codingData.test_cases.map((testCase, index) => (
              <Card key={index} className='border-2'>
                <CardContent className='p-6'>
                  <div className='mb-4 flex items-center justify-between'>
                    <Badge variant='outline'>{t('assessments.questionCreation.actualTestCases.testCaseTitle').replace('{{index}}', String(index + 1))}</Badge>
                    <Button
                      onClick={() => removeTestCase(index)}
                      size='sm'
                      variant='ghost'
                      className='text-destructive hover:bg-destructive/10'
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>

                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <FormField
                      label={t('assessments.questionCreation.actualTestCases.input.label')}
                      name={`test_input_${index}`}
                      value={testCase.input}
                      onChange={(value) =>
                        updateTestCase(index, 'input', value)
                      }
                      type='textarea'
                      placeholder={t('assessments.questionCreation.actualTestCases.input.placeholder')}
                      rows={4}
                      required
                    />

                    <FormField
                      label={t('assessments.questionCreation.actualTestCases.output.label')}
                      name={`test_output_${index}`}
                      value={testCase.output}
                      onChange={(value) =>
                        updateTestCase(index, 'output', value)
                      }
                      type='textarea'
                      placeholder={t('assessments.questionCreation.actualTestCases.output.placeholder')}
                      rows={4}
                      required
                    />
                  </div>
                </CardContent>
              </Card>
            ))}

            {codingData.test_cases.length === 0 && (
              <Card className='border-dashed'>
                <CardContent className='flex flex-col items-center justify-center py-12'>
                  <TestTube className='text-muted-foreground mb-4 h-12 w-12' />
                  <p className='text-muted-foreground text-center'>
                    {t('assessments.questionCreation.actualTestCases.emptyState.description')}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
