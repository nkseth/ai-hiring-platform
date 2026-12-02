'use client';

import React, { useState } from 'react';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { HTMLEditor } from '@/components/html-editor';
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/format';
import { CalendarIcon, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { generateJobDescription } from '@/lib/actions/job';
import { fetchJobLanguages } from '@/lib/actions/metadata';
import { useTranslation } from '@/components/providers/i18n-provider';
import { DraftFormProps } from '../types';

export const JobDescriptionStep: React.FC<DraftFormProps> = ({ form }) => {
  const { t } = useTranslation();
  const [skillInput, setSkillInput] = useState('');
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);

  const handleSkillInput = (value: string) => {
    setSkillInput(value);
  };

  const addSkill = () => {
    if (skillInput.trim() === '') return;

    const skillsToAdd = skillInput
      .split(',')
      .map((skill) => skill.trim())
      .filter((skill) => skill.length > 0);

    const currentSkills = form.getValues('skills') || [];
    const newSkills = skillsToAdd.filter(
      (skill) => !currentSkills.includes(skill)
    );

    if (newSkills.length > 0) {
      const updatedSkills = [...currentSkills, ...newSkills];
      form.setValue('skills', updatedSkills, { shouldDirty: true });
      
      if (updatedSkills.length > 0) {
        form.clearErrors('skills');
      }
    }

    setSkillInput('');
  };

  const removeSkill = (skillToRemove: string) => {
    const currentSkills = form.getValues('skills') || [];
    const updatedSkills = currentSkills.filter((skill: any) => skill !== skillToRemove);
    form.setValue('skills', updatedSkills, { shouldDirty: true });
    
    if (updatedSkills.length > 0) {
      form.clearErrors('skills');
    }
  };

  const generateDescription = async () => {
    try {
      setIsGeneratingDescription(true);
      const jobTitle = form.getValues('title');
      const skills = (form.getValues('skills') || []).join(', ');
      const educationLevel = form.getValues('maxEducation');
      const industry = form.getValues('jobIndustry');
      const jobLanguage = form.getValues('jobLanguage');

      if (!jobTitle) {
        toast.error(t('jobs.draftEditor.jobDescriptionStep.enterJobTitleFirst'));
        return;
      }

      if (skills.length === 0) {
        toast.error(t('jobs.draftEditor.jobDescriptionStep.addAtLeastOneSkill'));
        return;
      }

      const result = await generateJobDescription({
        jobTitle,
        skills,
        education: educationLevel,
        company_industry: industry,
        jobLanguage: jobLanguage || 'English',
      });

      if (!result.success) {
        toast.error(result.error || t('jobs.draftEditor.jobDescriptionStep.failedToGenerate'));
        return;
      }

      const response = result.data;
      let htmlDescription = `<h1>${response.job_title || jobTitle}</h1>
<div class="job-summary">
  <h2>${response.job_summary_heading || "Job Summary"}</h2>
  <p>${response.job_summary || ""}</p>
</div>`;

      if (response.responsibilities && response.responsibilities.length > 0) {
        htmlDescription += `
<div class="responsibilities">
  <h2>${response.responsibilities_heading || "Key Responsibilities"}</h2>
  <ul>
    ${response.responsibilities.map((item: string) => `<li>${item}</li>`).join("\n    ")}
  </ul>
</div>`;
      }

      if (response.requirements && response.requirements.length > 0) {
        htmlDescription += `
<div class="requirements">
  <h2>${response.requirements_heading || "Requirements"}</h2>
  <ul>
    ${response.requirements.map((item: string) => `<li>${item}</li>`).join("\n    ")}
  </ul>
</div>`;
      }

      if (response.preferred_qualifications && response.preferred_qualifications.length > 0) {
        htmlDescription += `
<div class="preferred-qualifications">
  <h2>${response.preferred_qualifications_heading || "Preferred Qualifications"}</h2>
  <ul>
    ${response.preferred_qualifications.map((item: string) => `<li>${item}</li>`).join("\n    ")}
  </ul>
</div>`;
      }

      form.setValue('description', htmlDescription, { shouldDirty: true });
      form.clearErrors('description');
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate job description');
    } finally {
      setIsGeneratingDescription(false);
    }
  };

  return (
    <div className='space-y-6'>
      {/* Skills Section */}
      <FormField
        control={form.control}
        name='skills'
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('jobs.addSkillsLabel')}</FormLabel>
            <div className='space-y-4'>
              <div className='flex gap-2'>
                <Input
                  value={skillInput}
                  onChange={(e) => handleSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder={t('jobs.skillsPlaceholder')}
                  className='flex-1'
                  disabled={isGeneratingDescription}
                />
                <Button 
                  type='button' 
                  onClick={addSkill}
                  disabled={isGeneratingDescription}
                >
                  {t('jobs.addSkill')}
                </Button>
              </div>
              {field.value && field.value.length > 0 && (
                <div className={cn(
                  'flex flex-wrap gap-2 p-4 bg-muted/30 rounded-lg border',
                  isGeneratingDescription && 'opacity-50'
                )}>
                  {field.value.map((skill: string, index: number) => (
                    <Badge
                      key={index}
                      variant='secondary'
                      className={cn(
                        'px-3 py-1 cursor-pointer hover:bg-destructive hover:text-destructive-foreground transition-colors',
                        isGeneratingDescription && 'pointer-events-none'
                      )}
                      onClick={() => removeSkill(skill)}
                    >
                      {skill} ×
                    </Badge>
                  ))}
                </div>
              )}
              <p className='text-xs text-muted-foreground'>
                {t('jobs.draftEditor.jobDescriptionStep.clickToRemove')}
                {isGeneratingDescription && ` • ${t('jobs.draftEditor.jobDescriptionStep.skillsLocked')}`}
              </p>
            </div>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Job Language and Generate Description */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6 items-end'>
        <FormField
          control={form.control}
          name='jobLanguage'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.jobLanguageLabel')}</FormLabel>
              <FormControl>
                <MetadataCombobox
                  value={field.value || ''}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value) form.clearErrors('jobLanguage');
                  }}
                  placeholder={t('jobs.jobLanguagePlaceholder')}
                  searchPlaceholder={t('jobs.searchJobLanguages')}
                  fetchOptions={fetchJobLanguages}
                  error={!!form.formState.errors.jobLanguage}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className='flex items-center justify-end'>
          <Button
            type='button'
            variant='outline'
            onClick={generateDescription}
            disabled={isGeneratingDescription}
            className='flex items-center gap-2'
          >
            {isGeneratingDescription ? (
              <Loader2 className='h-4 w-4 animate-spin' />
            ) : (
              <Sparkles className='h-4 w-4' />
            )}
            {isGeneratingDescription ? t('jobs.generating') : t('jobs.generateWithAI')}
          </Button>
        </div>
      </div>

      {/* Job Description */}
      {isGeneratingDescription && (
        <div className='bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3'>
          <p className='text-blue-800 dark:text-blue-200 text-sm flex items-center gap-2'>
            <Loader2 className='h-4 w-4 animate-spin' />
            {t('jobs.draftEditor.jobDescriptionStep.generating')}
          </p>
        </div>
      )}

      <FormField
        control={form.control}
        name='description'
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('jobs.jobDescriptionLabel')}</FormLabel>
            <FormControl>
              <div className={cn(
                'border rounded-lg overflow-hidden bg-background',
                isGeneratingDescription && 'opacity-50 pointer-events-none'
              )}>
                <HTMLEditor
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                    if (value && value.trim().length >= 10) {
                      form.clearErrors('description');
                    }
                  }}
                  placeholder={t('jobs.draftEditor.jobDescriptionStep.descriptionPlaceholder')}
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Critical Instructions */}
      <FormField
        control={form.control}
        name='criticalInstructions'
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('jobs.draftEditor.jobDescriptionStep.criticalInstructionsLabel')}</FormLabel>
            <FormControl>
              <Textarea
                {...field}
                value={field.value || ''}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  if (e.target.value) form.clearErrors('criticalInstructions');
                }}
                placeholder={t('jobs.draftEditor.jobDescriptionStep.criticalInstructionsPlaceholder')}
                className='min-h-[120px] resize-y'
                rows={6}
              />
            </FormControl>
            <p className='text-xs text-muted-foreground mt-1.5'>
              {t('jobs.draftEditor.jobDescriptionStep.criticalInstructionsHelp')}
            </p>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Timeline Section */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
        <FormField
          control={form.control}
          name='joiningDate'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.joiningDateLabel')}</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant='outline'
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !field.value && 'text-muted-foreground'
                      )}
                    >
                      <CalendarIcon className='mr-2 h-4 w-4' />
                      {field.value ? formatDate(field.value) : <span>{t('jobs.draftEditor.jobDescriptionStep.pickDate')}</span>}
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className='w-auto p-0' align='start'>
                  <Calendar
                    mode='single'
                    selected={field.value}
                    onSelect={(date) => {
                      field.onChange(date);
                      if (date) form.clearErrors('joiningDate');
                    }}
                    disabled={(date) => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      return date < today;
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='expiryDate'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.expiryDateLabel')}</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant='outline'
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !field.value && 'text-muted-foreground'
                      )}
                    >
                      <CalendarIcon className='mr-2 h-4 w-4' />
                      {field.value ? formatDate(field.value) : <span>{t('jobs.draftEditor.jobDescriptionStep.pickDate')}</span>}
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className='w-auto p-0' align='start'>
                  <Calendar
                    mode='single'
                    selected={field.value}
                    onSelect={(date) => {
                      field.onChange(date);
                      if (date) form.clearErrors('expiryDate');
                    }}
                    disabled={(date) => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      return date < today;
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
};
