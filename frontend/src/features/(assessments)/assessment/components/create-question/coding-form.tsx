'use client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { AlertCircle } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';

import { TestCasesTab } from './coding-tabs/test-cases-tab';
import { StubsTab } from './coding-tabs/stubs-tab';
import { QuestionFormData, FormErrors } from '@/types/question';
import { BasicDetailsTab } from './basic-details-tab';
import { AdditionalDetailsTab } from './coding-tabs/additonal-details';

interface CodingFormProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function CodingForm({ formData, setFormData, errors }: CodingFormProps) {
  const { t } = useTranslation();
  
  const getTabErrors = (tabName: string) => {
    const tabErrorKeys = {
      basic: ['question_name', 'question_description', 'difficulty', 'score'],
      additional: [
        'coding.input_description',
        'coding.output_description',
        'coding.constraints'
      ],
      testcases: Object.keys(errors).filter((key) =>
        key.startsWith('coding.test_cases')
      ),
      stubs: Object.keys(errors).filter((key) => key.startsWith('coding.stubs'))
    };

    return (
      tabErrorKeys[tabName as keyof typeof tabErrorKeys]?.some(
        (key) => errors[key]
      ) || false
    );
  };

  const TabTriggerWithError = ({
    value,
    children,
    hasError
  }: {
    value: string;
    children: React.ReactNode;
    hasError: boolean;
  }) => (
    <TabsTrigger value={value} className='relative text-xs'>
      {children}
      {hasError && (
        <Badge
          variant='destructive'
          className='absolute -top-1 -right-1 h-2 w-2 p-0'
        >
          <AlertCircle className='h-2 w-2' />
        </Badge>
      )}
    </TabsTrigger>
  );

  return (
    <Tabs defaultValue='basic' className='w-full'>
      <TabsList className='grid h-9 w-full grid-cols-4'>
        <TabTriggerWithError value='basic' hasError={getTabErrors('basic')}>
          {t('assessments.questionCreation.form.tabs.basicDetails')}
        </TabTriggerWithError>
        <TabTriggerWithError
          value='additional'
          hasError={getTabErrors('additional')}
        >
          {t('assessments.questionCreation.form.tabs.additionalDetails')}
        </TabTriggerWithError>
        <TabTriggerWithError
          value='testcases'
          hasError={getTabErrors('testcases')}
        >
          {t('assessments.questionCreation.form.tabs.testCases')}
        </TabTriggerWithError>
        <TabTriggerWithError value='stubs' hasError={getTabErrors('stubs')}>
          {t('assessments.questionCreation.form.tabs.stubs')}
        </TabTriggerWithError>
      </TabsList>

      <TabsContent value='basic' className='mt-4'>
        <BasicDetailsTab
          formData={formData}
          setFormData={setFormData}
          errors={errors}
        />
      </TabsContent>

      <TabsContent value='additional' className='mt-4'>
        <AdditionalDetailsTab
          formData={formData}
          setFormData={setFormData}
          errors={errors}
        />
      </TabsContent>

      <TabsContent value='testcases' className='mt-4'>
        <TestCasesTab
          formData={formData}
          setFormData={setFormData}
          errors={errors}
        />
      </TabsContent>

      <TabsContent value='stubs' className='mt-4'>
        <StubsTab
          formData={formData}
          setFormData={setFormData}
          errors={errors}
        />
      </TabsContent>
    </Tabs>
  );
}
