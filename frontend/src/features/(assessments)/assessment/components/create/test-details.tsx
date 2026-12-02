'use client';
import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Clock,
  Settings,
  Code,
  Shield,
  Shuffle,
  Target,
  ChevronDownIcon,
  Lock
} from 'lucide-react';
import { PROGRAMMING_LANGUAGES } from '@/types/assessment';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

interface TestDetailsTabProps {
  assessmentData: any;
  onFieldChange: (field: string, value: any) => void;
  isLoading: boolean;
  mode: 'create' | 'edit';
}

export default function TestDetailsTab({
  assessmentData,
  onFieldChange,
  isLoading,
  mode
}: TestDetailsTabProps) {
  const { t } = useTranslation();
  
  // Only disable specific fields in edit mode
  const isShuffleDisabled = mode === 'edit';

  // Generate duration options in 15-minute intervals up to 2 hours
  const generateDurationOptions = () => {
    const options = [];
    for (let hours = 0; hours <= 2; hours++) {
      for (let minutes = 0; minutes < 60; minutes += 15) {
        // Skip 00:00
        if (hours === 0 && minutes === 0) continue;
        // Stop at 2:00
        if (hours === 2 && minutes > 0) break;
        
        const hourStr = hours.toString().padStart(2, '0');
        const minuteStr = minutes.toString().padStart(2, '0');
        const value = `${hourStr}:${minuteStr}`;
        const label = hours === 0 ? `${minutes} minutes` : 
                     minutes === 0 ? `${hours} hour${hours > 1 ? 's' : ''}` :
                     `${hours} hour${hours > 1 ? 's' : ''} ${minutes} minutes`;
        
        options.push({ value, label });
      }
    }
    return options;
  };

  const durationOptions = generateDurationOptions();

  const DateTimePicker = ({
    field,
    label,
    value,
    description
  }: {
    field: string;
    label: string;
    value: string | null;
    description?: string;
  }) => {
    const [open, setOpen] = useState(false);
    const [date, setDate] = useState<Date | undefined>(
      value ? new Date(value) : undefined
    );
    const [timeInput, setTimeInput] = useState(
      value ? new Date(value).toTimeString().slice(0, 8) : '10:30:00'
    );

    const handleDateChange = (selectedDate: Date | undefined) => {
      if (selectedDate) {
        setDate(selectedDate);
        const [hours, minutes, seconds] = timeInput.split(':').map(Number);
        const newDateTime = new Date(selectedDate);
        newDateTime.setHours(hours, minutes, seconds || 0, 0);
        const formattedDateTime = newDateTime.toISOString();
        onFieldChange(field, formattedDateTime);
        setOpen(false);
      }
    };

    const updateDateTime = (newTime: string) => {
      if (date) {
        const [hours, minutes, seconds] = newTime.split(':').map(Number);
        const newDateTime = new Date(date);
        newDateTime.setHours(hours, minutes, seconds || 0, 0);
        const formattedDateTime = newDateTime.toISOString();
        onFieldChange(field, formattedDateTime);
      }
    };

    const handleTimeInputChange = (newTime: string) => {
      setTimeInput(newTime);
    };

    const handleTimeBlur = () => {
      // Validate and update when user finishes editing
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/;
      if (timeRegex.test(timeInput)) {
        updateDateTime(timeInput);
      } else {
        // Reset to previous valid value if invalid
        const previousTime = value
          ? new Date(value).toTimeString().slice(0, 8)
          : '10:30:00';
        setTimeInput(previousTime);
      }
    };

    const handleTimeKeyPress = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleTimeBlur();
      }
    };

    return (
      <div className='space-y-2'>
        <Label className='text-sm font-medium'>{label}</Label>
        {description && (
          <p className='text-muted-foreground text-xs'>{description}</p>
        )}
        <div className='flex flex-col sm:flex-row gap-4'>
          <div className='flex flex-col gap-3 flex-1'>
            <Label htmlFor={`${field}-date`} className='px-1 text-xs'>
              {t('assessments.creation.testDetails.startDateTime.date')}
            </Label>
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant='outline'
                  id={`${field}-date`}
                  className='w-full sm:w-40 justify-between font-normal'
                >
                  {date ? date.toLocaleDateString() : 'Select date'}
                  <ChevronDownIcon className='h-4 w-4' />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className='w-auto overflow-hidden p-0'
                align='start'
              >
                <Calendar
                  mode='single'
                  selected={date}
                  captionLayout='dropdown'
                  onSelect={handleDateChange}
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className='flex flex-col gap-3 flex-1'>
            <Label htmlFor={`${field}-time`} className='px-1 text-xs'>
              {t('assessments.creation.testDetails.startDateTime.time')}
            </Label>
            <Input
              type='time'
              id={`${field}-time`}
              step='1'
              value={timeInput}
              onChange={(e) => handleTimeInputChange(e.target.value)}
              onBlur={handleTimeBlur}
              onKeyDown={handleTimeKeyPress}
              className='bg-background w-full sm:w-40 appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none'
            />
          </div>
        </div>
      </div>
    );
  };

  const handleLanguageToggle = (langId: number, isChecked: boolean) => {
    const currentLangs = [...(assessmentData.allowed_lang || [])];
    let newLangs;

    if (isChecked && !currentLangs.includes(langId)) {
      newLangs = [...currentLangs, langId];
    } else if (!isChecked && currentLangs.includes(langId)) {
      newLangs = currentLangs.filter((id: number) => id !== langId);
    } else {
      return;
    }

    onFieldChange('allowed_lang', newLangs);
  };

  const handleSelectAllLanguages = (isChecked: boolean) => {
    if (isChecked) {
      // Select all languages
      const allLanguageIds = PROGRAMMING_LANGUAGES.map((lang: any) => lang.id);
      onFieldChange('allowed_lang', allLanguageIds);
    } else {
      // Deselect all languages
      onFieldChange('allowed_lang', []);
    }
  };

  const isAllLanguagesSelected = () => {
    const currentLangs = assessmentData?.allowed_lang || [];
    return PROGRAMMING_LANGUAGES.length > 0 && currentLangs.length === PROGRAMMING_LANGUAGES.length;
  };

  const isSomeLanguagesSelected = () => {
    const currentLangs = assessmentData?.allowed_lang || [];
    return currentLangs.length > 0 && currentLangs.length < PROGRAMMING_LANGUAGES.length;
  };

  // Helper function to safely get boolean value
  const getSwitchValue = (key: string) => {
    return Boolean(assessmentData?.[key]);
  };

  // Helper function to handle switch changes
  const handleSwitchChange = (key: string, checked: boolean) => {
    onFieldChange(key, checked);
  };

  // Helper function to get current duration value
  const getCurrentDuration = () => {
    const duration = assessmentData?.assessment_duration;
    if (!duration) return '01:00'; // Default to 1 hour
    
    // Handle different formats that might come from backend
    if (duration.includes(':')) {
      // If it's already in HH:MM or HH:MM:SS format
      const parts = duration.split(':');
      return `${parts[0]}:${parts[1]}`;
    }
    
    return duration;
  };

  // Helper function to handle duration change
  const handleDurationChange = (value: string) => {
    onFieldChange('assessment_duration', value);
  };

  return (
    <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
      {/* Main Details - Left Side (2/3 width on large screens) */}
      <div className='space-y-6 lg:col-span-2'>
        {/* Basic Information */}
        <Card className='shadow-sm'>
          <CardHeader className='pb-4'>
            <CardTitle className='flex items-center gap-2'>
              <Settings className='h-5 w-5' />
              {t('assessments.creation.testDetails.title')}
            </CardTitle>
            <CardDescription>
              {t('assessments.creation.testDetails.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-6'>
            {/* Assessment Name */}
            <div className='space-y-2'>
              <Label className='text-sm font-medium'>{t('assessments.creation.testDetails.name.label')} *</Label>
              <Input
                value={assessmentData?.assessment_name || ''}
                onChange={(e) =>
                  onFieldChange('assessment_name', e.target.value)
                }
                placeholder={t('assessments.creation.testDetails.name.placeholder')}
                disabled={isLoading}
              />
            </div>

            {/* Schedule */}
            <div className='space-y-4'>
              <DateTimePicker
                field='assessment_start_time'
                label={t('assessments.creation.testDetails.startDateTime.label')}
                value={assessmentData?.assessment_start_time}
                description={t('assessments.creation.testDetails.startDateTime.description')}
              />
              <DateTimePicker
                field='assessment_end_time'
                label={t('assessments.creation.testDetails.endDateTime.label')}
                value={assessmentData?.assessment_end_time}
                description={t('assessments.creation.testDetails.endDateTime.description')}
              />
            </div>

            {/* Duration - Only for coding and MCQ assessments, not for assignments */}
            {assessmentData?.assessment_type && [1, 2].includes(assessmentData.assessment_type) && (
              <div className='space-y-2'>
                <Label className='text-sm font-medium'>Test Duration</Label>
                <div className='flex items-center gap-3'>
                  <div className='relative'>
                    <Clock className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-muted-foreground' />
                    <Select
                      value={getCurrentDuration()}
                      onValueChange={handleDurationChange}
                      disabled={isLoading}
                    >
                      <SelectTrigger className="w-[200px] pl-10">
                        <SelectValue placeholder="Select duration" />
                      </SelectTrigger>
                      <SelectContent>
                        {durationOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className='text-muted-foreground text-xs'>
                  Choose test duration from 15 minutes to 2 hours in 15-minute intervals
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Programming Languages (for Coding assessments) */}
        {assessmentData?.assessment_type === 1 && (
          <Card className='shadow-sm'>
            <CardHeader className='pb-4'>
              <CardTitle className='flex items-center gap-2'>
                <Code className='h-5 w-5' />
                {t('assessments.creation.testDetails.programmingLanguages.title')}
              </CardTitle>
              <CardDescription>
                {t('assessments.creation.testDetails.programmingLanguages.description')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className='space-y-4'>
                <div className='flex items-center justify-between'>
                  <Badge variant='secondary'>
                    {(assessmentData?.allowed_lang || []).length} selected
                  </Badge>
                  <div className='flex items-center space-x-2'>
                    <Checkbox
                      id='select-all-languages'
                      checked={isAllLanguagesSelected()}
                      onCheckedChange={handleSelectAllLanguages}
                      disabled={isLoading}
                      className={isSomeLanguagesSelected() ? 'data-[state=checked]:bg-primary/50' : ''}
                    />
                    <Label
                      htmlFor='select-all-languages'
                      className='cursor-pointer text-sm font-medium'
                    >
                      Select All
                    </Label>
                  </div>
                </div>
                <div className='grid grid-cols-2 gap-3 md:grid-cols-3'>
                  {PROGRAMMING_LANGUAGES.map((lang: any) => (
                    <div
                      key={lang.id}
                      className='flex items-center space-x-3 rounded-lg border p-3 transition-colors'
                    >
                      <Checkbox
                        id={`lang-${lang.id}`}
                        checked={(assessmentData?.allowed_lang || []).includes(
                          lang.id
                        )}
                        onCheckedChange={(checked) =>
                          handleLanguageToggle(lang.id, !!checked)
                        }
                        disabled={isLoading}
                      />
                      <Label
                        htmlFor={`lang-${lang.id}`}
                        className='cursor-pointer text-sm font-medium'
                      >
                        {lang.name}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Assessment Settings - Right Side (1/3 width on large screens) */}
      <div className='space-y-6'>
        <Card className='sticky top-6 shadow-sm'>
          <CardHeader className='pb-4'>
            <CardTitle className='flex items-center gap-2'>
              <Target className='h-5 w-5' />
              {t('assessments.creation.testDetails.settings.title')}
            </CardTitle>
            <CardDescription>
              {t('assessments.creation.testDetails.settings.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            {[
              {
                key: 'is_flexi_end',
                label: 'Flexible End Time',
                description: 'When disabled, assessment is only available from start time to scheduled duration',
                icon: null,
                disabled: false
              },
              {
                key: 'is_proctored',
                label: 'Proctoring',
                description: 'Enable monitoring features',
                icon: Shield,
                disabled: false
              },
              {
                key: 'shuffle_options',
                label: 'Shuffle Options',
                description:
                  mode === 'edit'
                    ? 'Randomize answer order (disabled in edit mode)'
                    : 'Randomize answer order',
                icon: Shuffle,
                disabled: isShuffleDisabled
              },
            ].map(
              ({
                key,
                label,
                description,
                icon: Icon,
                disabled: isSettingDisabled
              }) => (
                <div
                  key={key}
                  className={cn(
                    'flex items-center justify-between rounded-lg border p-3',
                    isSettingDisabled && 'opacity-50'
                  )}
                >
                  <div className='flex-1 space-y-1'>
                    <div className='flex items-center gap-2'>
                      {Icon && <Icon className='h-4 w-4' />}
                      <Label className='text-sm font-medium'>{label}</Label>
                      {isSettingDisabled && (
                        <Lock className='text-muted-foreground h-3 w-3' />
                      )}
                    </div>
                    <p className='text-muted-foreground text-xs'>
                      {description}
                    </p>
                  </div>
                  <Switch
                    checked={getSwitchValue(key)}
                    onCheckedChange={(checked) => {
                      if (!isSettingDisabled) {
                        handleSwitchChange(key, checked);
                      }
                    }}
                    disabled={isLoading || isSettingDisabled}
                  />
                </div>
              )
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}