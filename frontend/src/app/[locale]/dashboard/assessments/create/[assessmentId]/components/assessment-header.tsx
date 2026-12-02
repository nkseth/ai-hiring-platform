'use client';

import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { useTranslation } from '@/components/providers/i18n-provider';

interface AssessmentHeaderProps {
  title?: string;
  description?: string;
  backUrl?: string;
  backLabel?: string;
}

export function AssessmentHeader({
  title,
  description,
  backUrl = '/dashboard/assessments',
  backLabel
}: AssessmentHeaderProps) {
  const { t } = useTranslation();
  
  const displayTitle = title || t('assessments.creation.title');
  const displayDescription = description || t('assessments.creation.description');
  const displayBackLabel = backLabel || t('assessments.creation.backToAssessments');
  
  return (
    <div className="flex items-start justify-between py-2">
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <LocaleLink href={backUrl}>
            <Button 
              variant="outline" 
              size="icon"
              className="h-8 w-8 rounded-full border-muted-foreground/20 hover:border-muted-foreground/40"
              title={displayBackLabel}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </LocaleLink>
          <h1 className="text-xl font-semibold tracking-tight">{displayTitle}</h1>
        </div>
        <div className="pl-11">
          <p className="text-sm text-muted-foreground">{displayDescription}</p>
        </div>
      </div>
    </div>
  );
}