import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BasicDetailsTab } from './basic-details-tab';
import { McqDetailsTab } from './mcq-details-tab';
import { CodingDetailsTab } from './coding-details-tab';
import { useTranslation } from '@/components/providers/i18n-provider';

import { QUESTION_TYPE } from '@/types/assessment';
import { QuestionFormData, FormErrors } from '@/types/question';
import { AssignmentDetailsTab } from './assessment-details-tab';

interface QuestionDetailsStepProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

export function QuestionDetailsStep({
  formData,
  setFormData,
  errors
}: QuestionDetailsStepProps) {
  const { t } = useTranslation();
  const questionType = QUESTION_TYPE.find(
    (type) => type.id === formData.question_type
  );

  return (
    <div className='space-y-8'>
      <div className='space-y-3 text-center'>
        <h1 className='text-4xl font-bold tracking-tight'>
          {t('assessments.questionCreation.form.configure').replace('{type}', questionType?.name || '')}
        </h1>
        <p className='text-muted-foreground text-lg'>
          {t('assessments.questionCreation.form.configureDescription')}
        </p>
      </div>

      <Tabs defaultValue='basic' className='w-full'>
        <TabsList className='grid h-12 w-full grid-cols-2'>
          <TabsTrigger value='basic' className='text-base font-medium'>
            {t('assessments.questionCreation.form.tabs.basicDetails')}
          </TabsTrigger>
          <TabsTrigger value='specific' className='text-base font-medium'>
            {t('assessments.questionCreation.form.tabs.specificConfiguration').replace('{type}', questionType?.name || '')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value='basic' className='mt-8'>
          <BasicDetailsTab
            formData={formData}
            setFormData={setFormData}
            errors={errors}
          />
        </TabsContent>

        <TabsContent value='specific' className='mt-8'>
          {formData.question_type === 2 && (
            <McqDetailsTab
              formData={formData}
              setFormData={setFormData}
              errors={errors}
            />
          )}

          {formData.question_type === 1 && (
            <CodingDetailsTab
              formData={formData}
              setFormData={setFormData}
              errors={errors}
            />
          )}

          {formData.question_type === 4 && (
            <AssignmentDetailsTab
              formData={formData}
              setFormData={setFormData}
              errors={errors}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
