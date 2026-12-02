'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { createLanguage } from '@/lib/actions/admin/languages';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Loader2, Plus } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { LocationCombobox } from '@/components/ui/combobox/location-combobox';
import { getCountries } from '@/lib/actions/location';

// Define the form schema with Zod
const formSchema = z.object({
  languageName: z.string().min(1, 'Language name is required'),
  countryCode: z.string().min(1, 'Country is required'),
  country: z.string().min(1, 'Country is required'),
  isNative: z.boolean(),
  isPrimary: z.boolean(),
  isActive: z.boolean(),
  priority: z.number().min(1, 'Priority must be at least 1').optional(),
  metadata: z.record(z.any()).optional()
});

type FormValues = z.infer<typeof formSchema>;

export function CreateLanguageDialog() {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [, setSelectedCountry] = useState<{id: number; name: string; iso2?: string} | null>(null);
  const router = useRouter();

  // Initialize the form with react-hook-form and zod validation
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      languageName: '',
      countryCode: '',
      country: '',
      isNative: false,
      isPrimary: false,
      isActive: true,
      priority: 1,
      metadata: {}
    }
  });

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);

    try {
      await createLanguage(data);
      toast.success('Language created successfully');
      setOpen(false);
      form.reset();
      setSelectedCountry(null);
      router.refresh();
    } catch (error) {
      toast.error('Failed to create language');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className='mr-2 h-4 w-4' />
          Create Language
        </Button>
      </DialogTrigger>
      <DialogContent className='sm:max-w-[500px]'>
        <DialogHeader>
          <DialogTitle>Create Language</DialogTitle>
          <DialogDescription>
            Add a new language to the system. Fill in all the required details.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
            <div className='grid grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='languageName'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Language Name</FormLabel>
                    <FormControl>
                      <Input placeholder='Enter language name' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='priority'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <FormControl>
                      <Input 
                        type='number' 
                        placeholder='e.g., 1, 2, 3' 
                        {...field}
                        onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='countryCode'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country</FormLabel>
                  <FormControl>
                    <LocationCombobox
                      value={field.value}
                      onValueChange={field.onChange}
                      onSelectionChange={(option) => {
                        setSelectedCountry(option);
                        if (option && option.iso2) {
                          form.setValue('countryCode', option.iso2);
                          form.setValue('country', option.name);
                        }
                      }}
                      placeholder='Select country...'
                      searchPlaceholder='Search countries...'
                      fetchOptions={getCountries}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='grid grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='isNative'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                    <div className='space-y-0.5'>
                      <FormLabel className='text-base'>Native Language</FormLabel>
                      <FormDescription>
                        {field.value ? 'Native language' : 'Non-native language'}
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

              <FormField
                control={form.control}
                name='isPrimary'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                    <div className='space-y-0.5'>
                      <FormLabel className='text-base'>Primary Language</FormLabel>
                      <FormDescription>
                        {field.value ? 'Primary language' : 'Secondary language'}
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

            <FormField
              control={form.control}
              name='isActive'
              render={({ field }) => (
                <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                  <div className='space-y-0.5'>
                    <FormLabel className='text-base'>Status</FormLabel>
                    <FormDescription>
                      {field.value
                        ? 'Active - Click to deactivate'
                        : 'Inactive - Click to activate'}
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

            <DialogFooter>
              <Button type='submit' disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Creating...
                  </>
                ) : (
                  'Create Language'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}