'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { useTranslation } from '@/components/providers/i18n-provider';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Form,
  FormControl,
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
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Loader2, Plus, X, Clock, Globe, Calendar as CalendarIcon } from 'lucide-react';
import { getTimezones, updateOrganizationTimezone, getOrganizationTimezone, type Timezone } from '@/lib/actions/timezone';
import { TimezoneCombobox } from '@/components/ui/combobox/timezone-combobox';

const timezoneSettingsSchema = z.object({
  timezone: z.string().min(1, 'Please select a timezone'),
  countryCode: z.string().optional(),
  businessHours: z.object({
    startHour: z.number().min(0, 'Start hour must be between 0 and 23').max(23, 'Start hour must be between 0 and 23'),
    endHour: z.number().min(0, 'End hour must be between 0 and 23').max(23, 'End hour must be between 0 and 23'),
    workingDays: z.array(z.number().min(0).max(6)).min(1, 'Select at least one working day').max(7, 'Cannot select more than 7 days'),
    holidays: z.array(z.string()).optional().default([]),
    customSchedule: z.record(z.string()).optional()
  })
}).refine((data) => {
  return data.businessHours.startHour < data.businessHours.endHour;
}, {
  message: "End hour must be after start hour",
  path: ["businessHours", "endHour"],
});

type TimezoneSettingsForm = z.infer<typeof timezoneSettingsSchema>;

const FALLBACK_TIMEZONES: Timezone[] = [
  { id: '1', name: 'UTC', displayName: 'UTC' },
  { id: '2', name: 'America/New_York', displayName: 'Eastern Time' },
  { id: '3', name: 'America/Chicago', displayName:'Central Time' },
  { id: '4', name: 'America/Denver', displayName: 'Mountain Time' },
  { id: '5', name: 'America/Los_Angeles', displayName: 'Pacific Time' },
  { id: '6', name: 'Europe/London', displayName: 'GMT' },
  { id: '7', name: 'Europe/Paris', displayName: 'Central European Time' },
  { id: '8', name: 'Asia/Tokyo', displayName: 'Japan Standard Time' },
  { id: '9', name: 'Asia/Kolkata', displayName: 'India Standard Time' },
  { id: '10', name: 'Australia/Sydney', displayName: 'Australian Eastern Time' }
];

const DAYS_OF_WEEK_KEYS = [
  { value: 0, key: 'sunday' },
  { value: 1, key: 'monday' },
  { value: 2, key: 'tuesday' },
  { value: 3, key: 'wednesday' },
  { value: 4, key: 'thursday' },
  { value: 5, key: 'friday' },
  { value: 6, key: 'saturday' }
];

const HOURS = Array.from({ length: 24 }, (_, i) => ({
  value: i,
  label: `${i.toString().padStart(2, '0')}:00`
}));

const COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'IN', name: 'India' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'JP', name: 'Japan' },
  { code: 'SG', name: 'Singapore' },
  { code: 'AE', name: 'United Arab Emirates' }
];

interface TimezoneManagementProps {
  canEdit: boolean;
  timezone?: string;
}

export function TimezoneManagement({ canEdit, timezone }: TimezoneManagementProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [timezones, setTimezones] = useState<Timezone[]>([]);
  const [newHoliday, setNewHoliday] = useState('');
  const [holidays, setHolidays] = useState<string[]>([]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  // Create days of week with translations
  const DAYS_OF_WEEK = DAYS_OF_WEEK_KEYS.map((day) => ({
    value: day.value,
    label: t(`timezone.${day.key}`)
  }));

  const form = useForm<TimezoneSettingsForm>({
    resolver: zodResolver(timezoneSettingsSchema),
    defaultValues: {
      timezone: timezone || '',
      countryCode: '',
      businessHours: {
        startHour: 9,
        endHour: 17,
        workingDays: [1, 2, 3, 4, 5], // Monday to Friday
        holidays: [],
        customSchedule: {}
      }
    }
  });

  // Debug form state (can be enabled temporarily by changing to true)
  const debugMode = false;
  const formValues = form.watch();
  const formErrors = form.formState.errors;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      try {
        // Fetch timezones and settings in parallel
        const [timezonesResponse, settingsResponse] = await Promise.all([
          getTimezones(),
          getOrganizationTimezone()
        ]);

        // Handle timezones data
        if (!timezonesResponse.error && timezonesResponse.data) {
          const timezonesData = timezonesResponse.data?.data?.timezones;
          if (Array.isArray(timezonesData)) {
            setTimezones(timezonesData);
          } else if (timezonesData && typeof timezonesData === 'object' && Array.isArray(timezonesData.timezones)) {
            setTimezones(timezonesData.timezones);
          } else if (timezonesData && typeof timezonesData === 'object' && Array.isArray(timezonesData.data)) {
            setTimezones(timezonesData.data);
          } else {
            setTimezones(FALLBACK_TIMEZONES);
          }
        } else {
          // Use fallback timezones if API fails
          setTimezones(FALLBACK_TIMEZONES);
        }

        if (!settingsResponse.error && settingsResponse.data) {
          const settings = settingsResponse.data;
          const formData = {
            timezone: settings.timezone || '',
            countryCode: settings.countryCode || '',
            businessHours: {
              startHour: settings.businessHours?.startHour || 9,
              endHour: settings.businessHours?.endHour || 17,
              workingDays: settings.businessHours?.workingDays || [1, 2, 3, 4, 5],
              holidays: settings.businessHours?.holidays || [],
              customSchedule: settings.businessHours?.customSchedule || {}
            }
          };
          form.reset(formData);
          setHolidays(settings.businessHours?.holidays || []);
        }
      } catch (error) {
        toast.error(t('timezone.failedToLoadTimezone'));
        // Set fallback timezones even on error
        setTimezones(FALLBACK_TIMEZONES);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [form]);

  const onSubmit = async (data: TimezoneSettingsForm) => {
    if (!canEdit) {
      toast.error(t('timezone.noPermissionToUpdate'));
      return;
    }

    // Validate the data before submission
    try {
      timezoneSettingsSchema.parse(data);
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        // Show detailed validation errors
        const errorMessages = validationError.errors.map(error => {
          const path = error.path.join('.');
          return `${path}: ${error.message}`;
        });
        
        toast.error(`${t('timezone.validationErrors')}: ${errorMessages.join(', ')}`);
        return;
      }
      toast.error(t('timezone.validationFailed'));
      return;
    }

    setSaving(true);
    try {
      // Update form data with current holidays
      const submitData = {
        ...data,
        businessHours: {
          ...data.businessHours,
          holidays: holidays
        }
      };
      
      const response = await updateOrganizationTimezone(submitData);
      
      if (response.error) {
        toast.error(response.message || t('timezone.failedToUpdateTimezone'));
      } else {
        toast.success(t('timezone.timezoneSettingsUpdated'));
      }
    } catch (error) {
      toast.error(t('timezone.failedToUpdateTimezone'));
    } finally {
      setSaving(false);
    }
  };

  const addHoliday = () => {
    if (newHoliday.trim() && !holidays.includes(newHoliday.trim())) {
      const updatedHolidays = [...holidays, newHoliday.trim()];
      setHolidays(updatedHolidays);
      form.setValue('businessHours.holidays', updatedHolidays);
      setNewHoliday('');
      setSelectedDate(undefined);
    }
  };

  const removeHoliday = (index: number) => {
    const updatedHolidays = holidays.filter((_, i) => i !== index);
    setHolidays(updatedHolidays);
    form.setValue('businessHours.holidays', updatedHolidays);
  };

  const toggleWorkingDay = (day: number) => {
    const currentDays = form.getValues('businessHours.workingDays');
    const newDays = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day].sort();
    
    form.setValue('businessHours.workingDays', newDays);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <Form {...form}>
      <div className="space-y-6">
        {debugMode && (
          <Card className="bg-yellow-50 border-yellow-200">
            <CardHeader>
              <CardTitle className="text-yellow-800">Debug Form State</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div>
                  <strong>Form Values:</strong>
                  <pre className="text-xs text-yellow-700 overflow-auto">
                    {JSON.stringify(formValues, null, 2)}
                  </pre>
                </div>
                <div>
                  <strong>Form Errors:</strong>
                  <pre className="text-xs text-red-700 overflow-auto">
                    {JSON.stringify(formErrors, null, 2)}
                  </pre>
                </div>
                <div>
                  <strong>Available Timezones:</strong>
                  <pre className="text-xs text-blue-700 overflow-auto">
                    {JSON.stringify(timezones, null, 2)}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Timezone Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                {t('timezone.timezoneLocation')}
              </CardTitle>
              <CardDescription>
                {t('timezone.timezoneLocationDescription')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="timezone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('timezone.timezone')}</FormLabel>
                      <FormControl>
                        <TimezoneCombobox
                          value={field.value}
                          onValueChange={field.onChange}
                          timezones={timezones}
                          placeholder={t('timezone.selectTimezone')}
                          searchPlaceholder={t('timezone.searchTimezones')}
                          disabled={!canEdit}
                          error={!!form.formState.errors.timezone}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="countryCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('timezone.country')}</FormLabel>
                      <div className="flex h-10 w-full rounded-md border border-input bg-muted px-3 py-2 text-sm ring-offset-background">
                        <span className="text-muted-foreground">
                          {field.value ? 
                            COUNTRIES.find(country => country.code === field.value)?.name || field.value 
                            : t('timezone.notSet')
                          }
                          {field.value && ` (${field.value})`}
                        </span>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Business Hours */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                {t('timezone.businessHours')}
              </CardTitle>
              <CardDescription>
                {t('timezone.businessHoursDescription')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="businessHours.startHour"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('timezone.startHour')}</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(parseInt(value))} 
                        value={field.value?.toString()}
                        disabled={!canEdit}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('timezone.selectStartHour')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {HOURS.map((hour) => (
                            <SelectItem key={hour.value} value={hour.value.toString()}>
                              {hour.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="businessHours.endHour"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('timezone.endHour')}</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(parseInt(value))} 
                        value={field.value?.toString()}
                        disabled={!canEdit}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('timezone.selectEndHour')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {HOURS.map((hour) => (
                            <SelectItem key={hour.value} value={hour.value.toString()}>
                              {hour.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Controller
                name="businessHours.workingDays"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('timezone.workingDays')}</FormLabel>
                    <FormControl>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {DAYS_OF_WEEK.map((day) => (
                          <Badge
                            key={day.value}
                            variant={field.value.includes(day.value) ? 'default' : 'outline'}
                            className={`cursor-pointer ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                            onClick={() => canEdit && toggleWorkingDay(day.value)}
                          >
                            {day.label}
                          </Badge>
                        ))}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Holidays */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5" />
                {t('timezone.holidays')}
              </CardTitle>
              <CardDescription>
                {t('timezone.holidaysDescription')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {canEdit && (
                <div className="flex gap-2">
                  <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-[280px] justify-start text-left font-normal"
                        type="button"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {selectedDate ? format(selectedDate, "PPP") : t('timezone.pickHolidayDate')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <CalendarComponent
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) => {
                          if (date) {
                            setSelectedDate(date);
                            setNewHoliday(format(date, "yyyy-MM-dd"));
                            setCalendarOpen(false);
                          }
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <Button type="button" onClick={addHoliday} variant="outline">
                    <Plus className="h-4 w-4 mr-1" />
                    {t('timezone.addHoliday')}
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                {holidays.map((holiday, index) => (
                  <div key={index} className="flex items-center justify-between p-2 border rounded">
                    <span>{holiday}</span>
                    {canEdit && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeHoliday(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                {holidays.length === 0 && (
                  <p className="text-muted-foreground text-sm">{t('timezone.noHolidaysConfigured')}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {saving ? t('timezone.saving') : t('timezone.saveChanges')}
              </Button>
            </div>
          )}
        </form>
      </div>
    </Form>
  );
}