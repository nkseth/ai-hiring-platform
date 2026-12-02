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
import { updateLanguage } from '@/lib/actions/admin/languages';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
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
});

type FormValues = z.infer<typeof formSchema>;

interface EditLanguageDialogProps {
  language: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditLanguageDialog({
  language,
  open,
  onOpenChange
}: EditLanguageDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [, setSelectedCountry] = useState<{id: number; name: string; iso2?: string} | null>(null);
  const router = useRouter();

  // Initialize the form with react-hook-form and zod validation
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      languageName: language.languageName || '',
      
    }
  });

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);

    try {
      await updateLanguage(language.id, data);
      toast.success('Language updated successfully');
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      toast.error('Failed to update language');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[500px]'>
        <DialogHeader>
          <DialogTitle>Edit Language</DialogTitle>
          <DialogDescription>
            Update the language details. Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
            <div className=''>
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
                </div>

            <DialogFooter>
              <Button type='submit' disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}