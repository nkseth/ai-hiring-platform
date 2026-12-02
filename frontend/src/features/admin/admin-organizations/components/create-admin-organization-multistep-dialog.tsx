'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { Plus, Loader2, ArrowLeft, ArrowRight } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { LocationCombobox } from '@/components/ui/combobox/location-combobox';
import { TimezoneCombobox } from '@/components/ui/combobox/timezone-combobox';
import { UserCombobox } from '@/components/ui/combobox/user-combobox';
import { createOrganization } from '@/lib/actions/admin/admin-organization';
import { fetchOrganizationIndustries, fetchAdminUsers } from '@/lib/actions/metadata';
import { getCurrencyRates } from '@/lib/actions/admin/admin';
import { getCountries } from '@/lib/actions/location';
import { getTimezones, type Timezone } from '@/lib/actions/timezone';
import { LocationOption } from '@/features/jobs/components/create-job/types';
import useMultistepForm from '@/hooks/use-multistep-form';

const organizationSchema = z.object({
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
  industry: z.string().min(1, 'Please select an industry'),
  country: z.string().min(1, 'Please select country'),
  countryCode: z.string(),
  timezone: z.string().min(1, 'Please select timezone'),
  currencyId: z.number().optional(),
  creatorId: z.number().min(1, 'Please select an organization creator')
});

type OrganizationFormData = z.infer<typeof organizationSchema>;

const CATEGORY_OPTIONS = [
  { value: 'STARTUP', label: 'Startup' },
  { value: 'ENTERPRISE', label: 'Enterprise' },
  { value: 'NONPROFIT', label: 'Non-profit' },
  { value: 'GOVERNMENT', label: 'Government' },
  { value: 'EDUCATIONAL', label: 'Educational' },
  { value: 'OTHER', label: 'Other' }
];

interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string | null;
  // Optional fields that might be present in API responses
  joid?: string;
  phone?: string;
  title?: string;
  role?: string;
  accountStatus?: boolean;
  emailVerified?: boolean;
  mobileVerified?: boolean;
  claimed?: boolean;
  createdAt?: string;
}

export function CreateOrganizationMultiStepDialog() {
  const [open, setOpen] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<User | null>(null);
  const [timezones, setTimezones] = useState<Timezone[]>([]);
  const [availableCurrencies, setAvailableCurrencies] = useState<Array<{ currencyId: number; currency: string; defaultRate: number }>>([]);
  const [selectedCurrencyName, setSelectedCurrencyName] = useState('');

  const form = useForm<OrganizationFormData>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: '',
      domain: '',
      category: '',
      industry: '',
      country: '',
      countryCode: '',
      timezone: '',
      currencyId: undefined,
      creatorId: 0
    }
  });

  // Load timezones and currencies when dialog opens
  useEffect(() => {
    const loadData = async () => {
      try {
        const [timezonesResponse, currenciesResponse] = await Promise.all([
          getTimezones(),
          getCurrencyRates(undefined, undefined, true)
        ]);
        if (!timezonesResponse.error && timezonesResponse.data?.data?.timezones) {
          setTimezones(timezonesResponse.data.data.timezones);
        }
        if (currenciesResponse?.data) {
          setAvailableCurrencies(currenciesResponse.data);
        }
      } catch (error) {
        // Error loading data - could show toast notification if needed
      }
    };

    if (open) {
      loadData();
    }
  }, [open]);

  // Fetch function for admin users search
  const fetchAdminUsersSearch = async (search: string) => {
    try {
      // For now, we'll use the existing fetchAdminUsers function
      // In a real implementation, you'd want a search-enabled endpoint
      const response = await fetchAdminUsers();
      const userData = response.data || [];
      
      // Filter users based on search term
      const filteredUsers = userData
        .filter((user: any) => {
          const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
          const email = user.email.toLowerCase();
          const searchLower = search.toLowerCase();
          return fullName.includes(searchLower) || email.includes(searchLower);
        })
        .map((user: any) => ({
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          avatar: user.avatar || null,
          joid: user.joid,
          phone: user.phone,
          title: user.title,
          role: user.role,
          accountStatus: user.accountStatus,
          emailVerified: user.emailVerified,
          mobileVerified: user.mobileVerified,
          claimed: user.claimed,
          createdAt: user.createdAt
        }));
      
      return { data: filteredUsers };
    } catch (error) {
      throw new Error('Failed to fetch users');
    }
  };

  const onSubmit = async (data: OrganizationFormData) => {
    try {
      const result = await createOrganization({
        ...data,
        creatorId: data.creatorId,
        ...(data.currencyId ? { currencyId: data.currencyId } : {})
      });
      
      if (result.success) {
        // Clear form and close dialog on success
        form.reset();
        setSelectedCreator(null);
        setSelectedCurrencyName('');
        goTo(0); // Reset to first step
        setOpen(false);
        
        toast.success(result.message || 'Organization created successfully');
      } else {
        // Error message is handled by server action response
        toast.error(result.error || 'Failed to create organization');
      }
    } catch (error) {
      // Handle any unexpected errors
      toast.error('An unexpected error occurred');
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset();
      setSelectedCreator(null);
      setSelectedCurrencyName('');
      goTo(0); // Reset to first step when dialog is closed
    }
  };

  const handleCountryChange = (country: LocationOption | null) => {
    form.setValue('country', country?.name || '');
    form.setValue('countryCode', country?.iso2 || '');
  };

  const handleCreatorSelectionChange = (users: User[]) => {
    const creator = users.length > 0 ? users[0] : null;
    setSelectedCreator(creator);
    form.setValue('creatorId', creator ? creator.id : 0);
  };

  const fetchCurrencyOptions = async () => ({
    data: availableCurrencies.map((c) => ({
      id: c.currencyId,
      name: c.currency,
      isActive: true
    }))
  });

  const handleCurrencyChange = (name: string) => {
    setSelectedCurrencyName(name);
    const match = availableCurrencies.find((c) => c.currency === name);
    form.setValue('currencyId', match ? match.currencyId : undefined);
  };

  // Step 1: Organization Details
  const Step1 = (
    <div className="space-y-4 min-h-[400px]">
      <div className="text-center space-y-2 pb-4">
        <h3 className="text-lg font-semibold">Organization Details</h3>
        <p className="text-sm text-muted-foreground">
          Enter the basic information for the new organization
        </p>
      </div>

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
          <FormItem className="w-full">
            <FormLabel>Category</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl className="w-full">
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

      <FormField
        control={form.control}
        name="country"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Country</FormLabel>
            <FormControl>
              <LocationCombobox
                value={field.value}
                onValueChange={field.onChange}
                onSelectionChange={handleCountryChange}
                placeholder="Select country"
                searchPlaceholder="Search countries..."
                fetchOptions={getCountries}
                error={!!form.formState.errors.country}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="timezone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Timezone</FormLabel>
            <FormControl>
              <TimezoneCombobox
                value={field.value}
                onValueChange={field.onChange}
                timezones={timezones}
                placeholder="Select timezone"
                searchPlaceholder="Search timezones..."
                error={!!form.formState.errors.timezone}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="currencyId"
        render={() => (
          <FormItem>
            <FormLabel>
              Default Currency{' '}
            </FormLabel>
            <FormControl>
              <MetadataCombobox
                value={selectedCurrencyName}
                onValueChange={handleCurrencyChange}
                placeholder="Select default currency"
                searchPlaceholder="Search currencies..."
                fetchOptions={fetchCurrencyOptions}
                allowDeselect
                error={!!form.formState.errors.currencyId}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  // Step 2: Select Organization Creator
  const Step2 = (
    <div className="space-y-4 min-h-[400px]">
      <div className="text-center space-y-2 pb-4">
        <h3 className="text-lg font-semibold">Select Organization Creator</h3>
        <p className="text-sm text-muted-foreground">
          Choose the user who will become the creator and admin of this organization
        </p>
      </div>


        <>
          <FormField
            control={form.control}
            name="creatorId"
            render={() => (
              <FormItem>
                <FormLabel>Organization Creator *</FormLabel>
                <FormControl>
                  <UserCombobox
                    selectedUsers={selectedCreator ? [selectedCreator] : []}
                    onSelectionChange={handleCreatorSelectionChange}
                    placeholder="Select organization creator..."
                    searchPlaceholder="Search users..."
                    emptyText="No users found."
                    maxSelections={1}
                    error={!!form.formState.errors.creatorId}
                    fetchOptions={fetchAdminUsersSearch}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {selectedCreator && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-medium text-primary">
                    {selectedCreator.firstName?.[0]}{selectedCreator.lastName?.[0]}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium">
                    {selectedCreator.firstName} {selectedCreator.lastName}
                  </h4>
                  <p className="text-xs text-muted-foreground truncate">
                    {selectedCreator.email}
                  </p>
                  {selectedCreator.title && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {selectedCreator.title}
                    </p>
                  )}
                  <div className="mt-2 text-xs text-green-600 font-medium">
                    ✓ This user will become the organization creator and admin
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
    </div>
  );

  const steps = [Step1, Step2];
  
  const {
    currentStepIndex,
    step,
    isLastStep,
    back,
    next,
    goTo
  } = useMultistepForm(steps);

  const canGoNext = async () => {
    if (currentStepIndex === 0) {
      // Validate step 1 fields
      const step1Fields = ['name', 'domain', 'category', 'industry', 'country', 'timezone'] as const;
      const isValid = await form.trigger(step1Fields);
      return isValid;
    }
    if (currentStepIndex === 1) {
      // Validate step 2 fields
      const step2Fields = ['creatorId'] as const;
      const isValid = await form.trigger(step2Fields);
      return isValid;
    }
    return true;
  };

  const handleNext = async () => {
    const isValid = await canGoNext();
    if (isValid) {
      next();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Organization
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Organization</DialogTitle>
          <DialogDescription>
            Step {currentStepIndex + 1} of {steps.length}
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {step}
          </form>
        </Form>

        <DialogFooter className="flex justify-between">
          {isLastStep ? (
            // Step 2: Show Previous and Create buttons only
            <>
              <Button
                type="button"
                variant="outline"
                onClick={back}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Previous
              </Button>
              
              <Button
                type="button"
                onClick={form.handleSubmit(onSubmit)}
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Organization'
                )}
              </Button>
            </>
          ) : (
            // Step 1: Show Cancel and Next buttons only
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
              
              <Button
                type="button"
                onClick={handleNext}
              >
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
