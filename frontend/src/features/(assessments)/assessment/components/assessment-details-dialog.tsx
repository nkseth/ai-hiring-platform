'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  CalendarIcon,
  Settings,
  Save,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Check,
  Plus,
  Minus,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { updateAssessment } from '@/lib/actions/assessment';

interface AssessmentDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assessment: any;
  onUpdate?: () => void;
}

const PROGRAMMING_LANGUAGES = [
  { id: '1', name: 'Python', value: 'python', color: 'bg-blue-500' },
  { id: '2', name: 'Java', value: 'java', color: 'bg-orange-500' },
  { id: '3', name: 'C++', value: 'cpp', color: 'bg-purple-500' },
  { id: '4', name: 'C', value: 'c', color: 'bg-gray-600' },
  { id: '5', name: 'PHP', value: 'php', color: 'bg-indigo-500' },
  { id: '6', name: 'Node.js', value: 'nodejs', color: 'bg-green-500' },
  { id: '7', name: 'Perl', value: 'perl', color: 'bg-yellow-600' },
  { id: '8', name: 'Ruby', value: 'ruby', color: 'bg-red-500' },
  { id: '9', name: 'R', value: 'r', color: 'bg-blue-600' },
  { id: '10', name: 'Lua', value: 'lua', color: 'bg-slate-500' },
  { id: '11', name: 'JavaScript', value: 'javascript', color: 'bg-yellow-500' },
  { id: '12', name: 'C#', value: 'csharp', color: 'bg-violet-500' }
];

// Form validation schema
const formSchema = z
  .object({
    assessment_name: z.string().min(1, 'Assessment name is required'),
    assessment_start_date: z.date({
      required_error: 'Start date is required'
    }),
    assessment_start_time: z.string().min(1, 'Start time is required'),
    assessment_end_date: z.date().optional(),
    assessment_end_time: z.string().optional(),
    duration_hours: z.number().min(0).max(23),
    duration_minutes: z.number().min(0).max(59),
    duration_seconds: z.number().min(0).max(59),
    assessment_min_percentage: z
      .number()
      .min(0, 'Percentage must be at least 0')
      .max(100, 'Percentage must be at most 100'),
    is_proctored: z.boolean(),
    is_flexi_end: z.boolean(),
    languages: z
      .array(z.string())
      .min(1, 'At least one language must be selected')
  })
  .refine(
    (data) => {
      return (
        data.duration_hours > 0 ||
        data.duration_minutes > 0 ||
        data.duration_seconds > 0
      );
    },
    {
      message: 'Duration must be greater than 0',
      path: ['duration_hours']
    }
  );

type FormData = z.infer<typeof formSchema>;

// Time Picker Component
function TimePicker({
  value,
  onChange,
  disabled = false
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [hours, minutes] = value.split(':').map(Number);

  return (
    <div className='flex items-center gap-2'>
      <Select
        value={hours.toString().padStart(2, '0')}
        onValueChange={(h) =>
          onChange(`${h}:${minutes.toString().padStart(2, '0')}`)
        }
        disabled={disabled}
      >
        <SelectTrigger className='w-20'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Array.from({ length: 24 }, (_, i) => (
            <SelectItem key={i} value={i.toString().padStart(2, '0')}>
              {i.toString().padStart(2, '0')}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className='text-muted-foreground'>:</span>
      <Select
        value={minutes.toString().padStart(2, '0')}
        onValueChange={(m) =>
          onChange(`${hours.toString().padStart(2, '0')}:${m}`)
        }
        disabled={disabled}
      >
        <SelectTrigger className='w-20'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Array.from({ length: 60 }, (_, i) => (
            <SelectItem key={i} value={i.toString().padStart(2, '0')}>
              {i.toString().padStart(2, '0')}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function AssessmentDetailsDialog({
  open,
  onOpenChange,
  assessment,
  onUpdate
}: AssessmentDetailsDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Parse duration from HH:MM:SS format
  const parseDuration = (duration: string) => {
    const parts = duration.split(':').map(Number);
    return {
      hours: parts[0] || 0,
      minutes: parts[1] || 0,
      seconds: parts[2] || 0
    };
  };

  // Parse dates and times from assessment data
  const parseDateTime = (dateTimeString: string) => {
    const date = new Date(dateTimeString);
    return {
      date: date,
      time: format(date, 'HH:mm')
    };
  };

  const startDateTime = parseDateTime(assessment.assessment_start_time);
  const endDateTime = assessment.assessment_end_time
    ? parseDateTime(assessment.assessment_end_time)
    : { date: undefined, time: '23:59' };

  const { hours, minutes, seconds } = parseDuration(
    assessment.assessment_duration
  );

  // Initialize form with proper default values
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      assessment_name: assessment.assessment_name || '',
      assessment_start_date: startDateTime.date,
      assessment_start_time: startDateTime.time,
      assessment_end_date: endDateTime.date,
      assessment_end_time: endDateTime.time,
      duration_hours: hours,
      duration_minutes: minutes,
      duration_seconds: seconds,
      assessment_min_percentage: assessment.assessment_min_percentage || 0,
      is_proctored: assessment.is_proctored || false,
      is_flexi_end: assessment.is_flexi_end || false,
      languages: assessment.allowed_lang || []
    }
  });

  const watchedLanguages = form.watch('languages');

  // Handle form submission
  const onSubmit = async (data: FormData) => {
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      // Combine date and time for start
      const startDate = new Date(data.assessment_start_date);
      const [startHours, startMinutes] = data.assessment_start_time
        .split(':')
        .map(Number);
      startDate.setHours(startHours, startMinutes, 0, 0);

      // Combine date and time for end (if provided)
      let endDate = null;
      if (data.assessment_end_date && data.assessment_end_time) {
        endDate = new Date(data.assessment_end_date);
        const [endHours, endMinutes] = data.assessment_end_time
          .split(':')
          .map(Number);
        endDate.setHours(endHours, endMinutes, 0, 0);
      }

      // Format duration as HH:MM:SS
      const duration = `${data.duration_hours.toString().padStart(2, '0')}:${data.duration_minutes.toString().padStart(2, '0')}:${data.duration_seconds.toString().padStart(2, '0')}`;

      const updateData = {
        assessment_id: assessment.assessment_id,
        assessment_name: data.assessment_name,
        assessment_duration: duration,
        assessment_min_percentage: data.assessment_min_percentage,
        is_proctored: data.is_proctored,
        assessment_start_time: startDate.toISOString(),
        assessment_end_time: endDate?.toISOString(),
        languages: data.languages
      };

      const res = await updateAssessment(updateData);

      setSuccess('Assessment updated successfully!');
      toast.success('Assessment updated successfully!');
      onUpdate?.();

      setTimeout(() => setSuccess(null), 3000);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error occurred';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleLanguage = (languageId: string) => {
    const currentLanguages = form.getValues('languages');
    const newLanguages = currentLanguages.includes(languageId)
      ? currentLanguages.filter((id) => id !== languageId)
      : [...currentLanguages, languageId];

    form.setValue('languages', newLanguages, { shouldValidate: true });
  };

  const selectAllLanguages = () => {
    form.setValue(
      'languages',
      PROGRAMMING_LANGUAGES.map((lang) => lang.id),
      { shouldValidate: true }
    );
  };

  const deselectAllLanguages = () => {
    form.setValue('languages', [], { shouldValidate: true });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-[1000px]'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <Settings className='h-5 w-5' />
            Edit Assessment Details
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className='space-y-6 p-6'
          >
            {/* Error Messages */}
            {error && (
              <Alert variant='destructive'>
                <AlertCircle className='h-4 w-4' />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Success Messages */}
            {success && (
              <Alert className='border-green-200 bg-green-50 text-green-800'>
                <CheckCircle2 className='h-4 w-4' />
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            {/* Assessment Name */}
            <FormField
              control={form.control}
              name='assessment_name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assessment Name *</FormLabel>
                  <FormControl>
                    <Input placeholder='Enter assessment name' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />

            {/* Grid Layout for Form Fields */}
            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
              {/* Left Column */}
              <div className='space-y-6'>
                {/* Start Date */}
                <FormField
                  control={form.control}
                  name='assessment_start_date'
                  render={({ field }) => (
                    <FormItem className='flex flex-col'>
                      <FormLabel>Start Date *</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant='outline'
                              className={cn(
                                'w-full pl-3 text-left font-normal',
                                !field.value && 'text-muted-foreground'
                              )}
                            >
                              {field.value ? (
                                format(field.value, 'PPP')
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className='ml-auto h-4 w-4 opacity-50' />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className='w-auto p-0' align='start'>
                          <Calendar
                            mode='single'
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date < new Date(new Date().setHours(0, 0, 0, 0))
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Date when the assessment begins.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Start Time */}
                <FormField
                  control={form.control}
                  name='assessment_start_time'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time *</FormLabel>
                      <FormControl>
                        <div className='flex items-center gap-2'>
                          <Clock className='text-muted-foreground h-4 w-4' />
                          <TimePicker
                            value={field.value}
                            onChange={field.onChange}
                          />
                        </div>
                      </FormControl>
                      <FormDescription>
                        The time at which the assessment begins.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* End Date */}
                <FormField
                  control={form.control}
                  name='assessment_end_date'
                  render={({ field }) => (
                    <FormItem className='flex flex-col'>
                      <FormLabel>End Date (Optional)</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant='outline'
                              className={cn(
                                'w-full pl-3 text-left font-normal',
                                !field.value && 'text-muted-foreground'
                              )}
                            >
                              {field.value ? (
                                format(field.value, 'PPP')
                              ) : (
                                <span>Pick an end date</span>
                              )}
                              <CalendarIcon className='ml-auto h-4 w-4 opacity-50' />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className='w-auto p-0' align='start'>
                          <Calendar
                            mode='single'
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date < form.getValues('assessment_start_date')
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Date when the assessment ends (optional).
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* End Time */}
                <FormField
                  control={form.control}
                  name='assessment_end_time'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Time (Optional)</FormLabel>
                      <FormControl>
                        <div className='flex items-center gap-2'>
                          <Clock className='text-muted-foreground h-4 w-4' />
                          <TimePicker
                            value={field.value || '23:59'}
                            onChange={field.onChange}
                            disabled={!form.watch('assessment_end_date')}
                          />
                        </div>
                      </FormControl>
                      <FormDescription>
                        The time at which the assessment ends.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Right Column */}
              <div className='space-y-6'>
                {/* Assessment Duration */}
                <div className='space-y-4'>
                  <Label className='text-sm font-medium'>
                    Assessment Duration *
                  </Label>
                  <p className='text-muted-foreground text-xs'>
                    Total time allocated for assessment.
                  </p>
                  <div className='grid grid-cols-3 gap-4'>
                    <FormField
                      control={form.control}
                      name='duration_hours'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-xs'>Hours</FormLabel>
                          <FormControl>
                            <Input
                              type='number'
                              min='0'
                              max='23'
                              {...field}
                              onChange={(e) =>
                                field.onChange(
                                  Number.parseInt(e.target.value) || 0
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name='duration_minutes'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-xs'>Minutes</FormLabel>
                          <FormControl>
                            <Input
                              type='number'
                              min='0'
                              max='59'
                              {...field}
                              onChange={(e) =>
                                field.onChange(
                                  Number.parseInt(e.target.value) || 0
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name='duration_seconds'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='text-xs'>Seconds</FormLabel>
                          <FormControl>
                            <Input
                              type='number'
                              min='0'
                              max='59'
                              {...field}
                              onChange={(e) =>
                                field.onChange(
                                  Number.parseInt(e.target.value) || 0
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className='text-muted-foreground text-sm'>
                    Current duration:{' '}
                    <span className='font-mono font-medium'>
                      {`${form.watch('duration_hours').toString().padStart(2, '0')}:${form.watch('duration_minutes').toString().padStart(2, '0')}:${form.watch('duration_seconds').toString().padStart(2, '0')}`}
                    </span>
                  </div>
                </div>

                {/* Pass Percentage */}
                <FormField
                  control={form.control}
                  name='assessment_min_percentage'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pass Percentage *</FormLabel>
                      <FormControl>
                        <div className='flex items-center gap-2'>
                          <Input
                            type='number'
                            min='0'
                            max='100'
                            className='w-24'
                            {...field}
                            onChange={(e) =>
                              field.onChange(
                                Number.parseInt(e.target.value) || 0
                              )
                            }
                          />
                          <span>%</span>
                        </div>
                      </FormControl>
                      <FormDescription>
                        Minimum percentage needed to pass (0-100).
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Proctoring */}
                <FormField
                  control={form.control}
                  name='is_proctored'
                  render={({ field }) => (
                    <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                      <div className='space-y-0.5'>
                        <FormLabel className='text-base'>Proctoring</FormLabel>
                        <FormDescription>
                          Enable proctoring to monitor candidate integrity.
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {/* Flexi End */}
                <FormField
                  control={form.control}
                  name='is_flexi_end'
                  render={({ field }) => (
                    <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                      <div className='space-y-0.5'>
                        <FormLabel className='text-base'>Flexi End</FormLabel>
                        <FormDescription>
                          Allow candidates to end assessment early.
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <Separator />

            {/* Programming Languages */}
            <FormField
              control={form.control}
              name='languages'
              render={() => (
                <FormItem>
                  <div className='mb-4'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <FormLabel className='text-base font-medium'>
                          Programming Languages *
                        </FormLabel>
                        <FormDescription className='mt-1'>
                          Select the programming languages allowed for this
                          assessment.
                        </FormDescription>
                      </div>
                      <div className='mb-2'>
                        <div className='flex gap-2'>
                          <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={selectAllLanguages}
                            className='bg-transparent text-xs'
                          >
                            <Plus className='mr-1 h-3 w-3' />
                            Select All
                          </Button>
                          <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={deselectAllLanguages}
                            className='bg-transparent text-xs'
                          >
                            <Minus className='mr-1 h-3 w-3' />
                            Clear All
                          </Button>
                        </div>
                        <div>
                          {' '}
                          {watchedLanguages.length > 0 && (
                            <Badge variant='secondary' className='text-xs'>
                              {watchedLanguages.length} of{' '}
                              {PROGRAMMING_LANGUAGES.length}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'>
                    {PROGRAMMING_LANGUAGES.map((lang) => {
                      const isSelected = watchedLanguages.includes(lang.id);
                      return (
                        <Card
                          key={lang.id}
                          className={cn(
                            'cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-md',
                            isSelected
                              ? 'border-primary bg-primary/5 border-2 shadow-sm'
                              : 'hover:border-primary/50 hover:bg-muted/50 border'
                          )}
                          onClick={() => toggleLanguage(lang.id)}
                        >
                          <CardContent className='p-3'>
                            <div className='flex items-center justify-between'>
                              <div className='flex items-center gap-2'>
                                <div
                                  className={cn(
                                    'h-3 w-3 rounded-full',
                                    lang.color
                                  )}
                                />
                                <p className='text-sm font-medium'>
                                  {lang.name}
                                </p>
                              </div>
                              {isSelected && (
                                <Check className='text-primary h-4 w-4' />
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {/* Selected Languages Summary */}
                  <div className='bg-muted/30 mt-4 rounded-lg border p-4'>
                    <div className='mb-2 flex items-center justify-between'>
                      <span className='text-sm font-medium'>
                        Selected Languages ({watchedLanguages.length})
                      </span>
                      {watchedLanguages.length > 0 && (
                        <Badge variant='secondary' className='text-xs'>
                          {watchedLanguages.length} of{' '}
                          {PROGRAMMING_LANGUAGES.length}
                        </Badge>
                      )}
                    </div>
                    <div className='flex flex-wrap gap-2'>
                      {watchedLanguages.length > 0 ? (
                        watchedLanguages.map((langId) => {
                          const lang = PROGRAMMING_LANGUAGES.find(
                            (l) => l.id === langId
                          );
                          return (
                            <Badge
                              key={langId}
                              variant='default'
                              className='flex items-center gap-1 text-xs'
                            >
                              <div
                                className={cn(
                                  'h-2 w-2 rounded-full',
                                  lang?.color
                                )}
                              />
                              {lang?.name}
                            </Badge>
                          );
                        })
                      ) : (
                        <span className='text-muted-foreground text-sm italic'>
                          No languages selected
                        </span>
                      )}
                    </div>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Submit Buttons */}
            <div className='flex items-center justify-end gap-4 pt-6'>
              <Button
                type='button'
                variant='outline'
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                <X className='mr-2 h-4 w-4' />
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={isSubmitting}
                className='min-w-[140px]'
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className='mr-2 h-4 w-4' />
                    Update Assessment
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
