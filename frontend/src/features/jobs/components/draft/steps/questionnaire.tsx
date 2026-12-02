'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  FormItem,
  FormControl
} from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ClipboardList, Plus, Trash2, Info, CheckCircle2, ExternalLink, Edit, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { 
  getQuestionnaires, 
  linkQuestionnairesToJob, 
  unlinkQuestionnaireFromJob 
} from '@/lib/actions/questionare';
import { DraftFormProps } from '../types';
import { LocaleLink } from '@/components/locale-link';
import { Controller } from 'react-hook-form';
import { CreateQuestionnaireDialog } from '@/features/questionnaires/components/create-questionnaire-dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Questionnaire } from '@/types/questionnaire';
import { useTranslation } from '@/components/providers/i18n-provider';
import { Skeleton } from '@/components/ui/skeleton';

interface LinkedQuestionnaire extends Questionnaire {
  jobQuestionnaireId?: number;
  isRequired?: boolean;
  order?: number;
}

interface QuestionnaireStepProps extends DraftFormProps {
  onSave?: () => Promise<boolean | void>;
}

export const QuestionnaireStep: React.FC<QuestionnaireStepProps> = ({ form, job, onSave }) => {
  const { t } = useTranslation();
  const [linkedQuestionnaires, setLinkedQuestionnaires] = useState<LinkedQuestionnaire[]>([]);
  const [availableQuestionnaires, setAvailableQuestionnaires] = useState<Questionnaire[]>([]);
  const [isLoadingAvailable, setIsLoadingAvailable] = useState(false);
  const [linkingQuestionId, setLinkingQuestionId] = useState<number | null>(null);
  const [unlinkingQuestionId, setUnlinkingQuestionId] = useState<number | null>(null);

  const loadLinkedQuestionnaires = useCallback(async () => {
    if (!job?.id) return;

    try {
      const response = await getQuestionnaires({
        jobId: job.id,
        isActive: true,
        showOnlyLinked: true,
        page: 1,
        pageSize: 100
      });

      if (response.success && response.data) {
        setLinkedQuestionnaires(response.data);
        // Don't automatically update questionnaireEnabled here
        // Let it be controlled by the user's manual toggle
      }
    } catch {
      // Silently fail - no questionnaires linked
    }
  }, [job?.id]);

  const loadAvailableQuestionnaires = useCallback(async () => {
    setIsLoadingAvailable(true);
    try {
      const response = await getQuestionnaires({
        isActive: true,
        showOnlyLinked: false, // Changed from undefined to false to get all questions
        page: 1,
        pageSize: 100
      });

      if (response.success && response.data) {
        setAvailableQuestionnaires(response.data);
      }
    } catch {
      // Silently fail
    } finally {
      setIsLoadingAvailable(false);
    }
  }, []);

  // Load questionnaires on mount
  useEffect(() => {
    if (!job?.id) return;
    
    loadLinkedQuestionnaires();
    loadAvailableQuestionnaires();
  }, [job?.id, loadLinkedQuestionnaires, loadAvailableQuestionnaires]);

  const handleToggleQuestionnaire = async (checked: boolean) => {
    form.setValue('questionnaireEnabled', checked, { shouldDirty: true });
    
    if (!checked && linkedQuestionnaires.length > 0) {
      toast.info(t('jobs.draftEditor.questionnaire.questionnaireDisabled'));
    } else if (checked) {
      toast.success(t('jobs.draftEditor.questionnaire.questionnaireEnabled'));
      // Auto-save when enabling questionnaire
      if (onSave) {
        await onSave();
      }
    }
  };

  const handleLinkQuestionnaire = async (questionnaireId: number) => {
    if (!job?.id) {
      toast.error(t('jobs.failedToLoad'));
      return;
    }

    // Check if already linked
    const alreadyLinked = linkedQuestionnaires.some(
      q => q.id === questionnaireId
    );

    if (alreadyLinked) {
      toast.error(t('jobs.draftEditor.questionnaire.alreadyLinked'));
      return;
    }

    setLinkingQuestionId(questionnaireId);
    try {
      const response = await linkQuestionnairesToJob(job.id, {
        questionnaireIds: [questionnaireId],
        isRequired: false,
        order: linkedQuestionnaires.length + 1
      });

      if (response.success) {
        
        await loadLinkedQuestionnaires();
      } else {
        toast.error(response.error || t('jobs.draftEditor.questionnaire.failedToLink'));
      }
    } catch (error: any) {
      toast.error(error.message || t('jobs.draftEditor.questionnaire.failedToLink'));
    } finally {
      setLinkingQuestionId(null);
    }
  };

  const handleUnlinkQuestionnaire = async (questionnaireId: number) => {
    if (!job?.id) return;

    setUnlinkingQuestionId(questionnaireId);
    try {
      const response = await unlinkQuestionnaireFromJob(job.id, questionnaireId);

      if (response.success) {
        
        await loadLinkedQuestionnaires();
      } else {
        toast.error(response.error || t('jobs.draftEditor.questionnaire.failedToUnlink'));
      }
    } catch (error: any) {
      toast.error(error.message || t('jobs.draftEditor.questionnaire.failedToUnlink'));
    } finally {
      setUnlinkingQuestionId(null);
    }
  };

  const getQuestionTypeDisplay = (type: string) => {
    const types: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
      SINGLE_CHOICE: { label: t('questionnaire.questionTypes.SINGLE_CHOICE'), variant: 'default' },
      MULTIPLE_CHOICE: { label: t('questionnaire.questionTypes.MULTIPLE_CHOICE'), variant: 'secondary' },
      BOOLEAN: { label: t('questionnaire.questionTypes.BOOLEAN'), variant: 'outline' },
      TEXT: { label: t('questionnaire.questionTypes.TEXT'), variant: 'default' },
      NUMBER: { label: t('questionnaire.questionTypes.NUMBER'), variant: 'secondary' },
      DATE: { label: t('questionnaire.questionTypes.DATE'), variant: 'outline' }
    };
    return types[type] || { label: type, variant: 'default' };
  };

  return (
    <div className='space-y-6'>
      {/* Info Banner */}
      <div className='bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 rounded-lg p-4'>
        <div className='flex items-start space-x-3'>
          <div className='bg-blue-100 dark:bg-blue-900/30 rounded-full p-2 flex-shrink-0'>
            <Info className='h-4 w-4 text-blue-600 dark:text-blue-400' />
          </div>
          <div>
            <h4 className='font-medium text-blue-900 dark:text-blue-100 text-sm'>
              {t('jobs.draftEditor.questionnaire.infoTitle')}
            </h4>
            <p className='text-sm text-blue-800 dark:text-blue-200 mt-1'>
              {t('jobs.draftEditor.questionnaire.infoDescription')}
            </p>
          </div>
        </div>
      </div>

      {/* Toggle Questionnaire */}
      <div className='bg-card border rounded-lg p-6'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center space-x-4'>
            <div className='bg-primary/10 dark:bg-primary/20 rounded-full p-3'>
              <ClipboardList className='h-5 w-5 text-primary' />
            </div>
            <div>
              <h4 className='font-semibold text-base'>{t('jobs.draftEditor.questionnaire.enableQuestionnaire')}</h4>
              <p className='text-sm text-muted-foreground'>
                {form.watch('questionnaireEnabled') 
                  ? t('jobs.draftEditor.questionnaire.enabledDescription')
                  : t('jobs.draftEditor.questionnaire.disabledDescription')}
              </p>
            </div>
          </div>
          
          <FormItem className='flex items-center space-x-3'>
            <Controller
              name='questionnaireEnabled'
              control={form.control}
              render={({ field }) => (
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={(checked) => {
                      field.onChange(checked);
                      handleToggleQuestionnaire(checked);
                    }}
                    className='data-[state=checked]:bg-primary'
                  />
                </FormControl>
              )}
            />
          </FormItem>
        </div>
      </div>

      {/* Questionnaire Selection & Management */}
      {form.watch('questionnaireEnabled') && (
        <div className='space-y-4'>
          {/* All Questions - Single List */}
          <div className='bg-card border rounded-lg p-6'>
            <div className='flex items-center justify-between mb-4'>
              <div>
                <h4 className='font-semibold text-base'>{t('jobs.draftEditor.questionnaire.linkedQuestions')}</h4>
                {linkedQuestionnaires.length > 0 && (
                  <p className='text-xs text-muted-foreground mt-1'>
                    {linkedQuestionnaires.length} {linkedQuestionnaires.length === 1 ? t('jobs.question') : t('jobs.draftEditor.questionnaire.linkedQuestions').toLowerCase()}
                  </p>
                )}
              </div>
              <CreateQuestionnaireDialog 
                trigger={
                  <Button type='button' size='sm'>
                    <Plus className='h-4 w-4 mr-2' />
                    {t('questionnaire.createQuestion')}
                  </Button>
                }
                onSuccess={() => {
                  loadAvailableQuestionnaires();
                }}
              />
            </div>
            
            {isLoadingAvailable ? (
              <div className='space-y-2'>
                {[1, 2, 3].map((i) => (
                  <div key={i} className='border rounded-lg p-4 bg-muted/30'>
                    <div className='flex items-start justify-between gap-4'>
                      <div className='flex-1 space-y-2'>
                        <div className='flex items-center gap-2'>
                          <Skeleton className='h-5 w-24' />
                          <Skeleton className='h-5 w-20' />
                        </div>
                        <Skeleton className='h-4 w-full' />
                      </div>
                      <Skeleton className='h-9 w-20' />
                    </div>
                  </div>
                ))}
              </div>
            ) : availableQuestionnaires.length > 0 ? (
              <ScrollArea className='h-[400px] pr-4'>
                <div className='space-y-2'>
                  {availableQuestionnaires.map((questionnaire) => {
                    const typeDisplay = getQuestionTypeDisplay(questionnaire.questionType);
                    const isLinked = linkedQuestionnaires.some(lq => lq.id === questionnaire.id);
                    const isLinking = linkingQuestionId === questionnaire.id;
                    const isUnlinking = unlinkingQuestionId === questionnaire.id;
                    
                    return (
                      <div 
                        key={questionnaire.id} 
                        className={`border rounded-lg p-4 hover:bg-muted/50 transition-colors group ${
                          isLinked ? 'bg-primary/5 border-primary/20' : 'bg-muted/30'
                        }`}
                      >
                        <div className='flex items-start justify-between gap-4'>
                          <div className='flex-1 min-w-0'>
                            <div className='flex items-center gap-2 mb-2'>
                              {isLinked && (
                                <CheckCircle2 className='h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0' />
                              )}
                              <Badge variant={typeDisplay.variant as any} className='text-xs'>
                                {typeDisplay.label}
                              </Badge>
                              {questionnaire.category && (
                                <Badge variant='outline' className='text-xs'>
                                  {questionnaire.category}
                                </Badge>
                              )}
                              {questionnaire.weightage !== undefined && questionnaire.weightage > 0 && (
                                <Badge variant='secondary' className='text-xs'>
                                  {t('jobs.weight')}: {questionnaire.weightage}%
                                </Badge>
                              )}
                            </div>
                            <p className='text-sm font-medium text-foreground break-words'>
                              {questionnaire.question}
                            </p>
                          </div>
                          <div className='flex items-center gap-2 flex-shrink-0'>
                            <CreateQuestionnaireDialog 
                              questionnaire={questionnaire}
                              trigger={
                                <Button
                                  type='button'
                                  variant='ghost'
                                  size='sm'
                                  className='opacity-0 group-hover:opacity-100 transition-opacity'
                                  disabled={isLinking || isUnlinking}
                                >
                                  <Edit className='h-4 w-4' />
                                </Button>
                              }
                              onSuccess={() => {
                                loadAvailableQuestionnaires();
                              }}
                            />
                            {isLinked ? (
                              <Button
                                type='button'
                                variant='ghost'
                                size='sm'
                                onClick={() => handleUnlinkQuestionnaire(questionnaire.id)}
                                className='text-destructive hover:text-destructive hover:bg-destructive/10'
                                disabled={isUnlinking}
                              >
                                {isUnlinking ? (
                                  <>
                                    <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                                    Removing...
                                  </>
                                ) : (
                                  <>
                                    <Trash2 className='h-4 w-4 mr-2' />
                                    {t('jobs.draftEditor.questionnaire.unlink')}
                                  </>
                                )}
                              </Button>
                            ) : (
                              <Button
                                type='button'
                                variant='default'
                                size='sm'
                                onClick={() => handleLinkQuestionnaire(questionnaire.id)}
                                disabled={isLinking}
                              >
                                {isLinking ? (
                                  <>
                                    <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                                    {t('jobs.draftEditor.questionnaire.linking')}
                                  </>
                                ) : (
                                  <>
                                    <Plus className='h-4 w-4 mr-2' />
                                    {t('jobs.addSkill')}
                                  </>
                                )}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            ) : (
              <div className='bg-muted/30 border border-dashed rounded-lg p-8 text-center'>
                <ClipboardList className='mx-auto h-12 w-12 text-muted-foreground/40 mb-3' />
                <h3 className='text-sm font-medium text-muted-foreground mb-1'>
                  {t('jobs.draftEditor.questionnaire.noQuestionsAvailable')}
                </h3>
                <p className='text-xs text-muted-foreground mb-4'>
                  {t('jobs.draftEditor.questionnaire.noLinkedQuestionsDescription')}
                </p>
                <CreateQuestionnaireDialog 
                  trigger={
                    <Button type='button' size='sm'>
                      <Plus className='h-4 w-4 mr-2' />
                      {t('questionnaire.createQuestion')}
                    </Button>
                  }
                  onSuccess={() => {
                    loadAvailableQuestionnaires();
                  }}
                />
              </div>
            )}
            
            <div className='mt-4 pt-4 border-t flex items-start gap-2'>
              <Info className='h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5' />
              <div className='flex-1'>
                <p className='text-xs text-muted-foreground'>
                  {t('jobs.draftEditor.questionnaire.linkQuestion')}{' '}
                  <LocaleLink 
                    href={`/dashboard/jobs/${job?.id}/questionnaire`}
                    className='text-primary hover:underline inline-flex items-center gap-1'
                  >
                    {t('questionnaire.title')}
                    <ExternalLink className='h-3 w-3' />
                  </LocaleLink>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
