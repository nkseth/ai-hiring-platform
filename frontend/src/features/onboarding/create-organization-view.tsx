'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { LocationCombobox } from '@/components/ui/combobox/location-combobox';
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';
import { TimezoneCombobox } from '@/components/ui/combobox/timezone-combobox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { getCountries } from '@/lib/actions/location';
import { fetchOrganizationIndustries } from '@/lib/actions/metadata';
import { getTimezones } from '@/lib/actions/timezone';
import { createUserOrganization } from '@/lib/actions/organization';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, LogOut } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import * as z from 'zod';
import { AuthLayoutLeft } from '../auth/components/auth-layout-left';
import { LocationOption } from '../jobs/components/create-job/types';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import type { Timezone } from '@/components/ui/combobox/timezone-combobox';
import { useTranslation } from '@/components/providers/i18n-provider';


// Note: The schema will be created dynamically with translations
const createOrganizationSchema = (t: (key: string) => string) => z.object({
  name: z.string().min(2, t('onboarding.organizationNameRequired')),
  domain: z
    .string()
    .min(1, t('onboarding.domainRequired'))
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
        message: t('onboarding.domainInvalid')
      }
    ),
  category: z.string().min(1, t('onboarding.categoryRequired')),
  industry: z.string().min(1, t('onboarding.industryRequired')),
  country: z.string().min(1, t('onboarding.countryRequired')),
  countryCode: z.string(),
  timezone: z.string().min(1, t('onboarding.timezoneRequired'))
});

type OrganizationFormData = z.infer<ReturnType<typeof createOrganizationSchema>>;

export default function CreateOrganizationView() {
  const { data: session, update } = useSession();
  const router = useRouter();
  const [timezones, setTimezones] = useState<Timezone[]>([]);
  const { t } = useTranslation();
  
  const form = useForm<OrganizationFormData>({
    resolver: zodResolver(createOrganizationSchema(t)),
    defaultValues: {
      name: '',
      domain: '',
      category: 'STARTUP',
      industry: '',
      country: '',
      countryCode: '',
      timezone: ''
    }
  });

  // Load timezones on component mount
  useEffect(() => {
    const loadTimezones = async () => {
      try {
        const response = await getTimezones();
        if (response.data?.data?.timezones) {
          setTimezones(response.data.data.timezones);
        }
      } catch (error) {
        // Handle error silently for UX
      }
    };

    loadTimezones();
  }, []);

  const onSubmit = async (data: OrganizationFormData) => {
    try {
      const response = await createUserOrganization(data);
      
      if (response?.error) {
        toast.error(response.message || t('onboarding.failedToCreateOrganization'));
        return;
      }

      if (session && response?.user) {
        await update({
          user: { ...session.user, ...response.user },
          accessToken: (session as any).accessToken || (session.user as any)?.accessToken,
          tokenType: (session as any).tokenType || (session.user as any)?.tokenType 
        });
      }
      toast.success(t('onboarding.organizationCreatedSuccessfully'));
      router.push('/dashboard');
    } catch (error: any) {
      toast.error(error.message || t('errors.somethingWentWrong'));
    }
  };

  const handleLogout = async () => {
    await signOut({ callbackUrl: '/auth/sign-in' });
  };

  const handleCountryChange = (country: LocationOption | null) => {
    form.setValue('country', country?.name || '');
    form.setValue('countryCode', country?.iso2 || '');
  };

  return (
    <div className='relative bg-background min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      <AuthLayoutLeft />
      <div className='flex min-h-dvh items-center justify-center p-4 lg:p-8 overflow-y-auto'>
        <div className='mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[450px] my-8'>
          <Card className='w-full'>
            <CardHeader className='space-y-1'>
              <CardTitle className='text-2xl font-semibold text-center'>
                {t('onboarding.createYourOrganization')}
              </CardTitle>
              <CardDescription className='text-center'>
                {t('onboarding.setupOrganizationProfile')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className='space-y-6'
                >
                  {/* Organization Identity Section */}
                  <div className='space-y-4'>
                   
                    <div className='space-y-4'>
                      <FormField
                        control={form.control}
                        name='name'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('onboarding.organizationName')} *</FormLabel>
                            <FormControl>
                              <Input placeholder={t('onboarding.organizationNamePlaceholder')} {...field} />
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
                            <FormLabel>{t('onboarding.website')} *</FormLabel>
                            <FormControl>
                              <Input placeholder={t('onboarding.websitePlaceholder')} {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Organization Details Section */}
                  <div className='space-y-4'>
                   
                    <div className='grid grid-cols-1 gap-4'>
                      <FormField
                        control={form.control}
                        name='category'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('onboarding.category')} *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl className='w-full'>
                                <SelectTrigger>
                                  <SelectValue placeholder={t('onboarding.selectCategory')} />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value='ENTERPRISE'>
                                  {t('onboarding.enterprise')}
                                </SelectItem>
                                <SelectItem value='STARTUP'>{t('onboarding.startup')}</SelectItem>
                                <SelectItem value='GOVERNMENT'>
                                  {t('onboarding.government')}
                                </SelectItem>
                                <SelectItem value='NONPROFIT'>
                                  {t('onboarding.nonprofit')}
                                </SelectItem>
                                <SelectItem value='EDUCATIONAL'>
                                  {t('onboarding.educational')}
                                </SelectItem>
                                <SelectItem value='OTHER'>{t('onboarding.other')}</SelectItem>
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
                            <FormLabel>{t('onboarding.industry')} *</FormLabel>
                            <FormControl>
                              <MetadataCombobox
                                value={field.value}
                                onValueChange={field.onChange}
                                placeholder={t('onboarding.selectIndustry')}
                                searchPlaceholder={t('onboarding.searchIndustries')}
                                fetchOptions={fetchOrganizationIndustries}
                                error={form.formState.errors.industry !== undefined}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Location & Settings Section */}
                  <div className='space-y-4'>
                   
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <FormField
                        control={form.control}
                        name='country'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('onboarding.country')} *</FormLabel>
                            <FormControl>
                              <LocationCombobox
                                value={field.value}
                                onValueChange={field.onChange}
                                onSelectionChange={handleCountryChange}
                                placeholder={t('onboarding.selectCountry')}
                                searchPlaceholder={t('onboarding.searchCountries')}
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
                        name='timezone'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('onboarding.timezone')} *</FormLabel>
                            <FormControl>
                              <TimezoneCombobox
                                value={field.value}
                                onValueChange={field.onChange}
                                timezones={timezones}
                                placeholder={t('onboarding.selectTimezone')}
                                searchPlaceholder={t('onboarding.searchTimezones')}
                                error={!!form.formState.errors.timezone}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <Button
                    type='submit'
                    className='w-full'
                    disabled={form.formState.isSubmitting}
                  >
                    {form.formState.isSubmitting ? (
                      <>
                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                        {t('onboarding.creatingOrganization')}
                      </>
                    ) : (
                      t('onboarding.createOrganization')
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
            <div className='relative'>
              <div className='absolute inset-0 flex items-center'>
                <Separator className='w-full' />
              </div>
              <div className='relative flex justify-center text-xs uppercase'>
                <span className='bg-background text-muted-foreground rounded-2xl px-2'>
                  {t('onboarding.or')}
                </span>
              </div>
            </div>

            <CardFooter className='flex justify-center'>
              <Button
                variant='ghost'
                size='sm'
                onClick={handleLogout}
                className='text-muted-foreground'
              >
                <LogOut className='mr-2 h-4 w-4' />
                {t('onboarding.signOut')}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
