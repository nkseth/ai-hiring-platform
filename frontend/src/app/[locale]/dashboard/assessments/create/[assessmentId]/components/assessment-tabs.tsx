'use client';

import { memo } from 'react';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/components/providers/i18n-provider';

interface AssessmentTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  isLoading?: boolean;
}

export const AssessmentTabs = memo(function AssessmentTabs({
  isLoading = false
}: AssessmentTabsProps) {
  const { t } = useTranslation();
  
  return (
    <TabsList className="mb-8 grid w-full max-w-md grid-cols-2">
      <TabsTrigger
        value="test-details"
        className="text-sm font-medium transition-all duration-200"
        disabled={isLoading}
      >
        {t('assessments.creation.steps.testDetails')}
      </TabsTrigger>
      <TabsTrigger
        value="questions"
        className="text-sm font-medium transition-all duration-200"
        disabled={isLoading}
      >
        {t('assessments.creation.steps.questions')}
      </TabsTrigger>
    </TabsList>
  );
});

AssessmentTabs.displayName = 'AssessmentTabs';