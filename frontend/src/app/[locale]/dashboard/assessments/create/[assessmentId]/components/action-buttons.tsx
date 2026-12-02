'use client';

import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/components/providers/i18n-provider';
import { Loader2, PlusIcon, Save, X } from 'lucide-react';
import Link from 'next/link';

interface ActionButtonsProps {
  activeTab: string;
  mode: 'create' | 'edit';
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  isCreating: boolean;
  onSave: () => void;
  onCancel: () => void;
  onCreateAssessment: () => void;
}

export const ActionButtons = memo(function ActionButtons({
  activeTab,
  mode,
  hasUnsavedChanges,
  isSaving,
  isCreating,
  onSave,
  onCancel,
  onCreateAssessment
}: ActionButtonsProps) {
  const { t } = useTranslation();

  if (activeTab === 'test-details') {
    return (
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={!hasUnsavedChanges || isSaving}
          size="sm"
          className="transition-all duration-200"
        >
          <X className="mr-2 h-4 w-4" />
          {t('assessments.creation.actions.cancel')}
        </Button>
        <Button
          onClick={onSave}
          disabled={!hasUnsavedChanges || isSaving}
          size="sm"
          className="transition-all duration-200"
        >
          {isSaving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          {isSaving ? t('assessments.creation.actions.saving') : t('assessments.creation.actions.save')}
        </Button>
      </div>
    );
  }

  if (activeTab === 'questions') {
    return (
      <div className="flex gap-2">
        <Link href="/dashboard/assessments/create-question">
          <Button variant="outline" className="gap-2 transition-all duration-200">
            <PlusIcon className="h-4 w-4" />
            {t('assessments.creation.actions.createQuestion')}
          </Button>
        </Link>
        {mode === 'create' && (
          <Button
            onClick={onCreateAssessment}
            disabled={isCreating}
            className="transition-all duration-200"
          >
            {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isCreating ? t('assessments.creation.actions.creating') : t('assessments.creation.actions.createAssessment')}
          </Button>
        )}
      </div>
    );
  }

  return null;
});

ActionButtons.displayName = 'ActionButtons';