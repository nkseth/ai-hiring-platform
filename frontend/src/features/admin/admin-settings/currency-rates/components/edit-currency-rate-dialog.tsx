'use client';

import type React from 'react';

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
import { updateCurrencyRate } from '@/lib/actions/admin/admin';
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

// Define the form schema with Zod
const formSchema = z.object({
  currency: z.string().min(1, 'Currency is required').toUpperCase(),
  isActive: z.boolean()
});

type FormValues = z.infer<typeof formSchema>;

interface EditCurrencyRateDialogProps {
  currencyRate: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditCurrencyRateDialog({
  currencyRate,
  open,
  onOpenChange
}: EditCurrencyRateDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  // Initialize the form with react-hook-form and zod validation
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      currency: currencyRate.currency,
      isActive: currencyRate.isActive
    }
  });

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);

    try {
      await updateCurrencyRate(currencyRate.Id, data);
      toast.success('Currency rate updated successfully');
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      toast.error('Failed to update currency rate');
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>Edit Currency Rate</DialogTitle>
          <DialogDescription>
            Update the currency rate details. Click save when you&apos;re done.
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
