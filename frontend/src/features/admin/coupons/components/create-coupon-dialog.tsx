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
import { Textarea } from '@/components/ui/textarea';
import { createCoupon, getOrganizationsList } from '@/lib/actions/admin/coupon';
import { useState, useEffect } from 'react';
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
import { MultiSelect } from '@/components/ui/multi-select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';

// Define the form schema with Zod
const formSchema = z.object({
  uniqueId: z.string().min(1, 'Coupon code is required').toUpperCase(),
  redeemLimit: z.union([z.number().int().positive(), z.null()]).optional(),
  amount: z.coerce.number().min(1, 'Amount must be at least 1'),
  creationReason: z.string().min(1, 'Creation reason is required'),
  description: z.string().optional().nullable(),
  expiryDate: z.date({
    required_error: 'Expiry date is required'
  }),
  forSpecificOrganizations: z.boolean().default(false),
  oneTime: z.boolean().default(false),
  forOrganizationIds: z.array(z.number()).optional()
});

type FormValues = z.infer<typeof formSchema>;

export function CreateCouponDialog() {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const router = useRouter();

  // Fetch organizations for the dropdown
  useEffect(() => {
    const fetchOrganizations = async () => {
      try {
        const data = await getOrganizationsList();
        setOrganizations(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error fetching organizations:', error);
      }
    };

    if (open) {
      fetchOrganizations();
    }
  }, [open]);

  // Initialize the form with react-hook-form and zod validation
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      uniqueId: '',
      redeemLimit: null,
      amount: 0,
      creationReason: '',
      description: '',
      expiryDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
      forSpecificOrganizations: false,
      oneTime: false,
      forOrganizationIds: []
    }
  });

  const watchForSpecificOrganizations = form.watch('forSpecificOrganizations');

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);

    try {
      // Format the date to ISO string
      const formattedData = {
        ...data,
        expiryDate: data.expiryDate.toISOString()
      };

      await createCoupon(formattedData);
      toast.success('Coupon created successfully');
      setOpen(false);
      form.reset();
      router.refresh();
    } catch (error) {
      console.error('Error creating coupon:', error);
      toast.error('Failed to create coupon');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCouponCodeChange = (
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
          Create Coupon
        </Button>
      </DialogTrigger>
      <DialogContent className='sm:max-w-[600px]'>
        <DialogHeader>
          <DialogTitle>Create Coupon</DialogTitle>
          <DialogDescription>
            Enter the details for the new coupon. Click create when you&apos;re
            done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <FormField
                control={form.control}
                name='uniqueId'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Coupon Code</FormLabel>
                    <FormControl>
                      <Input
                        placeholder='SUMMER2025'
                        {...field}
                        onChange={(e) =>
                          handleCouponCodeChange(e, field.onChange)
                        }
                      />
                    </FormControl>
                    <FormDescription>
                      Unique code for the coupon
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='amount'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input type='number' min='1' step='1' {...field} />
                    </FormControl>
                    <FormDescription>Discount amount</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <FormField
                control={form.control}
                name='redeemLimit'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Redeem Limit</FormLabel>
                    <FormControl>
                      <Input
                        type='number'
                        min='1'
                        step='1'
                        placeholder='Optional'
                        value={field.value === null ? '' : field.value}
                        onChange={(e) => {
                          const value =
                            e.target.value === ''
                              ? null
                              : Number.parseInt(e.target.value);
                          field.onChange(value);
                        }}
                      />
                    </FormControl>
                    <FormDescription>
                      Maximum number of redemptions (optional)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='expiryDate'
                render={({ field }) => (
                  <FormItem className='flex flex-col'>
                    <FormLabel>Expiry Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={'outline'}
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
                          disabled={(date) => date < new Date()}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormDescription>When the coupon expires</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='creationReason'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Creation Reason</FormLabel>
                  <FormControl>
                    <Input
                      placeholder='Reason for creating this coupon'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='description'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder='Optional description for this coupon'
                      className='resize-none'
                      {...field}
                      value={field.value || ''}
                    />
                  </FormControl>
                  <FormDescription>
                    Additional details about the coupon (optional)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <FormField
                control={form.control}
                name='oneTime'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                    <div className='space-y-0.5'>
                      <FormLabel className='text-base'>One Time Use</FormLabel>
                      <FormDescription>
                        Coupon can only be used once per user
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
                name='forSpecificOrganizations'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                    <div className='space-y-0.5'>
                      <FormLabel className='text-base'>
                        Specific Organizations
                      </FormLabel>
                      <FormDescription>
                        Limit coupon to specific organizations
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

            {watchForSpecificOrganizations && (
              <FormField
                control={form.control}
                name='forOrganizationIds'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Organizations</FormLabel>
                    <FormControl>
                      <MultiSelect
                        options={organizations.map((org) => ({
                          label: org.name,
                          value: org.id.toString()
                        }))}
                        selected={field.value?.map((id) => id.toString()) || []}
                        onSelectionChange={(selected: string[]) => {
                          field.onChange(
                            selected.map((id) => Number.parseInt(id))
                          );
                        }}
                        placeholder='Select organizations...'
                      />
                    </FormControl>
                    <FormDescription>
                      Choose which organizations can use this coupon
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <DialogFooter>
              <Button type='submit' disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    Creating...
                  </>
                ) : (
                  'Create Coupon'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
