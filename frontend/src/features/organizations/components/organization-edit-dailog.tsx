'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Pencil, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { updateCurrentOrganization } from '@/lib/actions/organization';
import { fetchOrganizationIndustries } from '@/lib/actions/metadata';
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';
import { useTranslation } from '@/components/providers/i18n-provider';

const organizationEditSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  domain: z
    .string()
    .min(1, 'Domain is required')
    .refine(
      (value) => {
        // Remove protocol if present for validation
        const cleanDomain = value.replace(/^https?:\/\//, '');
        // Check if the clean domain is valid
        const domainRegex =
          /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
        return domainRegex.test(cleanDomain) && cleanDomain.length >= 3;
      },
      {
        message:
          'Please enter a valid domain (example.com) or URL (https://example.com)'
      }
    ),
  category: z.string().min(1, 'Please select a category'),
  industry: z.string().min(1, 'Please select an industry')
});

type OrganizationEditFormData = z.infer<typeof organizationEditSchema>;

const CATEGORY_OPTIONS = [
  { value: 'STARTUP', label: 'Startup' },
  { value: 'ENTERPRISE', label: 'Enterprise' },
  { value: 'NONPROFIT', label: 'Non-profit' },
  { value: 'GOVERNMENT', label: 'Government' },
  { value: 'EDUCATIONAL', label: 'Educational' },
  { value: 'OTHER', label: 'Other' }
];

interface OrganizationEditDialogProps {
  organization: any;
}

export function OrganizationEditDialog({
  organization
}: OrganizationEditDialogProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { t } = useTranslation();

  const form = useForm<OrganizationEditFormData>({
    resolver: zodResolver(organizationEditSchema),
    defaultValues: {
      name: organization?.name || '',
      email: organization?.email || '',
      domain: organization?.domain || '',
      category: organization?.category || '',
      industry: organization?.industry || ''
    }
  });

  // Reset form when organization changes or dialog opens
  useEffect(() => {
    if (organization && open) {
      form.reset({
        name: organization.name || '',
        email: organization.email || '',
        domain: organization.domain || '',
        category: organization.category || '',
        industry: organization.industry || ''
      });
    }
  }, [organization, open, form]);

  const onSubmit = async (data: OrganizationEditFormData) => {
    try {
      const result = await updateCurrentOrganization(data);
      
      if (result?.error) {
        toast.error(result.message || t('organization.failedToUpdateOrganization'));
        return;
      }
      
      toast.success(t('organization.organizationUpdatedSuccessfully'));
      setOpen(false);
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || t('organization.failedToUpdateOrganization'));
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant='default' size='sm'>
          <Pencil className='mr-2 h-4 w-4' />
          {t('organization.editOrganization')}
        </Button>
      </DialogTrigger>
      <DialogContent className='max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('organization.editOrganization')}</DialogTitle>
          <DialogDescription>
            {t('organization.makeChanges')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('organization.organizationName')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('organization.organizationNamePlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('auth.email')}</FormLabel>
                  <FormControl>
                    <Input
                      type='email'
                      placeholder={t('organization.emailPlaceholder')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='domain'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('onboarding.website')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('organization.domainPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='category'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('onboarding.category')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl className='w-full'>
                      <SelectTrigger>
                        <SelectValue placeholder={t('organization.selectCategory')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CATEGORY_OPTIONS.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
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
              name='industry'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('onboarding.industry')}</FormLabel>
                  <FormControl>
                    <MetadataCombobox
                      value={field.value}
                      onValueChange={field.onChange}
                      placeholder={t('organization.selectIndustry')}
                      searchPlaceholder={t('organization.searchIndustries')}
                      fetchOptions={fetchOrganizationIndustries}
                      error={form.formState.errors.industry !== undefined}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='flex justify-end space-x-2 pt-4'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setOpen(false)}
                disabled={form.formState.isSubmitting}
              >
                {t('common.cancel')}
              </Button>
              <Button type='submit' disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    {t('organization.saving')}
                  </>
                ) : (
                  t('organization.saveChanges')
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
