'use client';

import type React from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Edit, X, FileText, CheckCircle } from 'lucide-react';
import { updateDocument } from '@/lib/actions/admin/required-document';
import { LocationCombobox } from '@/components/ui/combobox/location-combobox';
import { getCountries } from '@/lib/actions/location';

interface Document {
  id: number;
  name: string;
  description: string | null;
  allowedFormats: string[];
  isRequired: boolean;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  countryCode: string;
}

interface LocationOption {
  id: number;
  name: string;
  iso2?: string;
}

interface EditDocumentDialogProps {
  document: Document;
  children?: React.ReactNode;
}

const ALLOWED_FORMATS = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'];

const formSchema = z.object({
  countryName: z.string().min(1, 'Please select a country'),
  name: z
    .string()
    .min(1, 'Document name is required')
    .max(100, 'Name too long'),
  description: z.string().optional(),
  allowedFormats: z.array(z.string()).min(1, 'At least one format is required'),
  isRequired: z.boolean(),
  displayOrder: z.number().min(0, 'Display order must be 0 or greater'),
  isActive: z.boolean()
});

export function EditDocumentDialog({
  document,
  children
}: EditDocumentDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<LocationOption | null>(
    null
  );
  const [countries, setCountries] = useState<LocationOption[]>([]);
  const [initialCountryName, setInitialCountryName] = useState('');

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      countryName: '',
      name: document.name,
      description: document.description || '',
      allowedFormats: [...document.allowedFormats],
      isRequired: document.isRequired,
      displayOrder: document.displayOrder,
      isActive: document.isActive
    }
  });

  // Load countries and find the current country name
  useEffect(() => {
    const loadCountries = async () => {
      try {
        const result = await getCountries();
        const countriesData = result.data || [];
        setCountries(countriesData);

        // Find the country that matches the document's country code
        const currentCountry = countriesData.find(
          (country: any) => country.iso2 === document.countryCode
        );

        if (currentCountry) {
          setSelectedCountry(currentCountry);
          setInitialCountryName(currentCountry.name);
          form.setValue('countryName', currentCountry.name);
        }
      } catch (error) {
        console.error('Error loading countries:', error);
      }
    };

    if (open) {
      loadCountries();
    }
  }, [open, document.countryCode, form]);

  useEffect(() => {
    if (open) {
      form.reset({
        countryName: initialCountryName,
        name: document.name,
        description: document.description || '',
        allowedFormats: [...document.allowedFormats],
        isRequired: document.isRequired,
        displayOrder: document.displayOrder,
        isActive: document.isActive
      });
    }
  }, [open, document, form, initialCountryName]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      setLoading(true);

      // Get the country code from the selected country
      const countryCode = selectedCountry?.iso2;
      if (!countryCode) {
        throw new Error('Country code is required');
      }

      const updatePayload = {
        country: values.countryName,
        countryCode,
        name: values.name,
        description: values.description || null,
        allowedFormats: values.allowedFormats,
        isRequired: values.isRequired,
        displayOrder: values.displayOrder,
        isActive: values.isActive
      };

      console.log('Updating document with country code:', countryCode);
      console.log('Update payload:', updatePayload);

      await updateDocument(document.id, updatePayload);
      toast.success('Document updated successfully');
      setOpen(false);
      router.refresh();
    } catch (error: any) {
      console.error('Error updating document:', error);
      toast.error(error.message || 'Failed to update document');
    } finally {
      setLoading(false);
    }
  }

  const toggleFormat = (format: string) => {
    const currentFormats = form.getValues('allowedFormats');
    if (currentFormats.includes(format)) {
      form.setValue(
        'allowedFormats',
        currentFormats.filter((f) => f !== format)
      );
    } else {
      form.setValue('allowedFormats', [...currentFormats, format]);
    }
  };

  const handleCountryChange = (option: LocationOption | null) => {
    setSelectedCountry(option);
    form.setValue('countryName', option?.name || '');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button variant='outline' size='sm'>
            <Edit className='mr-2 h-4 w-4' />
            Edit
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-[600px]'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <FileText className='h-5 w-5' />
            Edit Document
          </DialogTitle>
          <DialogDescription>
            Update document requirements and settings
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
            {/* Country Selection */}
            <FormField
              control={form.control}
              name='countryName'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country *</FormLabel>
                  <FormControl>
                    <LocationCombobox
                      value={field.value}
                      onValueChange={field.onChange}
                      onSelectionChange={handleCountryChange}
                      placeholder='Select country'
                      searchPlaceholder='Search countries...'
                      fetchOptions={getCountries}
                    />
                  </FormControl>
                  <FormMessage />
                  {selectedCountry && (
                    <p className='text-muted-foreground mt-1 text-sm'>
                      Selected: {selectedCountry.name} ({selectedCountry.iso2})
                    </p>
                  )}
                </FormItem>
              )}
            />

            {/* Basic Information */}
            <div className='grid grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Document Name *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Passport, Driver's License"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='displayOrder'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display Order</FormLabel>
                    <FormControl>
                      <Input
                        type='number'
                        min='0'
                        {...field}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='description'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder='Optional description of the document requirements'
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* File Formats */}
            <FormField
              control={form.control}
              name='allowedFormats'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allowed File Formats *</FormLabel>
                  <FormDescription>
                    Select the file formats that will be accepted for this
                    document
                  </FormDescription>
                  <div className='space-y-4 rounded-lg border p-4'>
                    <div className='grid grid-cols-2 gap-3'>
                      {ALLOWED_FORMATS.map((format) => {
                        const isSelected = field.value.includes(format);
                        return (
                          <div
                            key={format}
                            className={`hover:bg-muted/50 flex cursor-pointer items-center space-x-3 rounded-lg border p-3 transition-colors ${
                              isSelected
                                ? 'bg-primary/5 border-primary'
                                : 'border-border'
                            }`}
                            onClick={() => toggleFormat(format)}
                          >
                            <div
                              className={`flex h-4 w-4 items-center justify-center rounded border-2 ${
                                isSelected
                                  ? 'bg-primary border-primary'
                                  : 'border-muted-foreground'
                              }`}
                            >
                              {isSelected && (
                                <CheckCircle className='text-primary-foreground h-3 w-3' />
                              )}
                            </div>
                            <div className='flex-1'>
                              <p className='text-sm font-medium'>
                                {format.toUpperCase()}
                              </p>
                              <p className='text-muted-foreground text-xs'>
                                {format === 'pdf' && 'Portable Document Format'}
                                {format === 'jpg' && 'JPEG Image'}
                                {format === 'jpeg' && 'JPEG Image'}
                                {format === 'png' && 'PNG Image'}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {field.value.length > 0 && (
                      <div className='border-t pt-3'>
                        <p className='text-muted-foreground mb-2 text-sm'>
                          Selected formats:
                        </p>
                        <div className='flex flex-wrap gap-2'>
                          {field.value.map((format) => (
                            <Badge
                              key={format}
                              variant='secondary'
                              className='flex items-center gap-1'
                            >
                              {format.toUpperCase()}
                              <X
                                className='hover:text-destructive h-3 w-3 cursor-pointer'
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleFormat(format);
                                }}
                              />
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Settings */}
            <div className='grid grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='isRequired'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                    <div className='space-y-0.5'>
                      <FormLabel>Required Document</FormLabel>
                      <FormDescription>
                        Mark as mandatory for verification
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
                name='isActive'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                    <div className='space-y-0.5'>
                      <FormLabel>Active Status</FormLabel>
                      <FormDescription>
                        Enable or disable this document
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

            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={loading}>
                {loading ? 'Updating...' : 'Update Document'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
