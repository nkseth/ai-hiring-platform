'use client';

import type React from 'react';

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
import { createCurrencyRate } from '@/lib/actions/admin/admin';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Loader2, Plus } from 'lucide-react';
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

// Define the form schema with Zod
const formSchema = z.object({
  currency: z.string().min(1, 'Currency is required').toUpperCase()
});

type FormValues = z.infer<typeof formSchema>;

export function CreateCurrencyRateDialog() {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  // Initialize the form with react-hook-form and zod validation
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      currency: ''
    }
  });

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);

    try {
      await createCurrencyRate(data);
      toast.success('Currency rate created successfully');
      setOpen(false);
      form.reset();
      router.refresh();
    } catch (error) {
      console.error('Error creating currency rate:', error);
      toast.error('Failed to create currency rate');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCurrencyChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    onChange: (value: string) => void
  ) => {
    const uppercaseValue = e.target.value.toUpperCase();
    onChange(uppercaseValue);

    // Update the input field value to show uppercase as user types
    e.target.value = uppercaseValue;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className='mr-2 h-4 w-4' />
          Create Currency Rate
        </Button>
      </DialogTrigger>
      <DialogContent className='sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>Create Currency Rate</DialogTitle>
          <DialogDescription>
            Enter the details for the new currency rate. Click create when
            you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
            <FormField
              control={form.control}
              name='currency'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  <FormControl>
                    <Input
                      placeholder='USD'
                      {...field}
                      onChange={(e) => handleCurrencyChange(e, field.onChange)}
                      value={field.value.toUpperCase()}
                    />
                  </FormControl>
                  <FormDescription>
                    Enter the currency code (e.g., USD, EUR, GBP)
                  </FormDescription>
                  <FormMessage />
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
                  'Create Currency Rate'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
