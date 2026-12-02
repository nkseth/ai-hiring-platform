'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { createPhoneAgent, updatePhoneAgent } from '@/lib/actions/admin/agent-phone';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { LocationCombobox } from '@/components/ui/combobox/location-combobox';
import { TimezoneCombobox, type Timezone } from '@/components/ui/combobox/timezone-combobox';
import { getCountries } from '@/lib/actions/location';
import { getTimezones } from '@/lib/actions/timezone';

const formSchema = z.object({
  agentId: z.string().min(1, 'Agent ID is required'),
  phoneNoId: z.string().min(1, 'Phone number ID is required'),
  countryCode: z.string().min(1, 'Country is required'),
  country: z.string().min(1, 'Country is required'),
  phoneNumber: z.string().min(1, 'Phone number is required'),
  timezone: z.string().min(1, 'Timezone is required')
});

type FormValues = z.infer<typeof formSchema>;

interface PhoneAgentDialogProps {
  phoneAgent?: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
}

export function PhoneAgentDialog({
  phoneAgent,
  open,
  onOpenChange,
  mode
}: PhoneAgentDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [timezones, setTimezones] = useState<Timezone[]>([]);
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      agentId: phoneAgent?.agentId || '',
      phoneNoId: phoneAgent?.phoneNoId || '',
      countryCode: phoneAgent?.countryCode || '',
      country: phoneAgent?.country || '',
      phoneNumber: phoneAgent?.phoneNumber || '',
      timezone: phoneAgent?.timezone || ''
    }
  });

  useEffect(() => {
    const loadTimezones = async () => {
      try {
        const timezonesResponse = await getTimezones();
        if (!timezonesResponse.error && timezonesResponse.data?.data?.timezones) {
          setTimezones(timezonesResponse.data.data.timezones);
        }
      } catch {
        // Failed to load timezones
      }
    };

    if (open) {
      loadTimezones();
      form.reset({
        agentId: phoneAgent?.agentId || '',
        phoneNoId: phoneAgent?.phoneNoId || '',
        countryCode: phoneAgent?.countryCode || '',
        country: phoneAgent?.country || '',
        phoneNumber: phoneAgent?.phoneNumber || '',
        timezone: phoneAgent?.timezone || ''
      });
    }
  }, [open, phoneAgent, form]);

  const handleCountryChange = (country: { id: number; name: string; iso2?: string } | null) => {
    if (country) {
      form.setValue('country', country.name);
      form.setValue('countryCode', country.iso2 || '');
    }
  };

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);
    try {
      const payload = {
        ...data,
        isActive: true,
        priority: 1,
        maxConcurrentCalls: 5
      };
      const mappingId = phoneAgent?.mappingId || phoneAgent?.id;
      if (mode === 'edit' && mappingId) {
        await updatePhoneAgent(mappingId, payload);
        toast.success('Phone connection updated');
      } else {
        await createPhoneAgent(payload);
        toast.success('Agent connected to phone');
      }
      onOpenChange(false);
      form.reset();
      router.refresh();
    } catch {
      toast.error('Failed to save phone connection');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] max-w-lg overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>{mode === 'edit' ? 'Edit phone connection' : 'Connect agent to phone'}</DialogTitle>
          <DialogDescription>
            Link this ElevenLabs agent to a country, timezone, phone number, and phone number ID.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <FormField
              control={form.control}
              name='countryCode'
              render={({ field }) => <input type='hidden' {...field} />}
            />

            <FormField
              control={form.control}
              name='agentId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Agent ID</FormLabel>
                  <FormControl>
                    <Input placeholder='agent_...' {...field} readOnly={Boolean(phoneAgent?.agentId)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='country'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country</FormLabel>
                  <FormControl>
                    <LocationCombobox
                      value={field.value}
                      onValueChange={field.onChange}
                      onSelectionChange={handleCountryChange}
                      placeholder='Select country'
                      searchPlaceholder='Search countries...'
                      fetchOptions={async () => {
                        const result = await getCountries();
                        if (Array.isArray(result)) return { data: result };
                        if (Array.isArray(result?.data)) return { data: result.data };
                        return { data: [] };
                      }}
                      error={!!form.formState.errors.country}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='timezone'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Timezone</FormLabel>
                  <FormControl>
                    <TimezoneCombobox
                      value={field.value}
                      onValueChange={field.onChange}
                      timezones={timezones}
                      placeholder='Select timezone'
                      searchPlaceholder='Search timezones...'
                      error={!!form.formState.errors.timezone}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='phoneNumber'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone number</FormLabel>
                  <FormControl>
                    <Input placeholder='+1...' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='phoneNoId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone number ID</FormLabel>
                  <FormControl>
                    <Input placeholder='ElevenLabs phone number ID' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type='button' variant='outline' onClick={() => onOpenChange(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button type='submit' disabled={isLoading}>
                {isLoading && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
                {mode === 'edit' ? 'Save connection' : 'Connect'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
