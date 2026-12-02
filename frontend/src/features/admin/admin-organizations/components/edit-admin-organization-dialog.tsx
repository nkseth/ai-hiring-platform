'use client';


import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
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
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';
import { Organization } from './admin-organizations-table/columns';
import { updateOrganization } from '@/lib/actions/admin/admin-organization';
import { fetchOrganizationIndustries } from '@/lib/actions/metadata';

const editOrganizationSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters'),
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

type EditOrganizationFormData = z.infer<typeof editOrganizationSchema>;

const CATEGORY_OPTIONS = [
  { value: 'STARTUP', label: 'Startup' },
  { value: 'ENTERPRISE', label: 'Enterprise' },
  { value: 'NONPROFIT', label: 'Non-profit' },
  { value: 'GOVERNMENT', label: 'Government' },
  { value: 'EDUCATIONAL', label: 'Educational' },
  { value: 'OTHER', label: 'Other' }
];

interface EditOrganizationDialogProps {
  organization: Organization;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditOrganizationDialog({
  organization,
  open,
  onOpenChange
}: EditOrganizationDialogProps) {
  const form = useForm<EditOrganizationFormData>({
    resolver: zodResolver(editOrganizationSchema),
    defaultValues: {
      name: organization.name || '',
      domain: organization.domain || '',
      category: organization.category || '',
      industry: organization.industry || ''
    }
  });

  const onSubmit = async (data: EditOrganizationFormData) => {
    try {
      const result = await updateOrganization(organization.id, data);
      
      if (result.success) {
        toast.success(result.message || 'Organization updated successfully');
        onOpenChange(false);
      } else {
        toast.error(result.error || 'Failed to update organization');
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    onOpenChange(newOpen);
    if (!newOpen) {
      form.reset();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="">
        <DialogHeader>
          <DialogTitle>Edit Organization</DialogTitle>
          <DialogDescription>
            Update organization information
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organization Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter organization name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="domain"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Domain</FormLabel>
                  <FormControl>
                    <Input placeholder="organization.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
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
              name="industry"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Industry</FormLabel>
                  <FormControl>
                    <MetadataCombobox
                      value={field.value}
                      onValueChange={field.onChange}
                      placeholder="Select industry"
                      searchPlaceholder="Search industries..."
                      fetchOptions={fetchOrganizationIndustries}
                      error={form.formState.errors.industry !== undefined}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={form.handleSubmit(onSubmit)}
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              'Update Organization'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
