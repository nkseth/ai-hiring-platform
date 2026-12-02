'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';
import {
  fetchJobCategories,
  fetchJobIndustries,
  fetchJobTitles,
  fetchJobTypes,
  fetchMaxEducations,
  fetchCurrencyRates
} from '@/lib/actions/metadata';
import { getCountries, getStates, getCities } from '@/lib/actions/location';
import { LocationCombobox } from '@/components/ui/combobox/location-combobox';
import { JobTitleCombobox } from '@/components/ui/combobox/job-title-combobox';
import { useTranslation } from '@/components/providers/i18n-provider';
import { DraftFormProps } from '../types';

interface LocationOption {
  id: number;
  name: string;
  iso2?: string;
}

export const BasicInfoStep: React.FC<DraftFormProps> = ({ form }) => {
  const { t } = useTranslation();
  const [selectedCountry, setSelectedCountry] = useState<LocationOption | null>(null);
  const [selectedState, setSelectedState] = useState<LocationOption | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);

  // Initialize location selections from form values by fetching proper country/state objects
  useEffect(() => {
    const initializeLocations = async () => {
      if (isInitializing || selectedCountry) return;
      
      const countryValue = form.getValues('country');
      const stateValue = form.getValues('state');
      
      if (!countryValue) return;
      
      setIsInitializing(true);
      
      try {
        // Fetch all countries to find the matching one with iso2
        const countriesResponse = await getCountries();
        const countries = countriesResponse.data || [];
        const matchedCountry = countries.find(
          (c: LocationOption) => c.name.toLowerCase() === countryValue.toLowerCase()
        );
        
        if (matchedCountry) {
          setSelectedCountry(matchedCountry);
          
          // If we also have a state value, fetch states and find the matching one
          if (stateValue && matchedCountry.iso2) {
            try {
              const statesResponse = await getStates(matchedCountry.iso2);
              const states = statesResponse.data || [];
              const matchedState = states.find(
                (s: LocationOption) => s.name.toLowerCase() === stateValue.toLowerCase()
              );
              
              if (matchedState) {
                setSelectedState(matchedState);
              }
            } catch (error) {
              toast.error(error instanceof Error ? error.message : 'Failed to load state for this job');
            }
          }
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to load country for this job');
      } finally {
        setIsInitializing(false);
      }
    };
    
    initializeLocations();
  }, [form, selectedCountry, isInitializing]);

  const handleCountryChange = (country: LocationOption | null) => {
    setSelectedCountry(country);
    setSelectedState(null);
    form.setValue('country', country?.name || '');
    form.setValue('state', '');
    form.setValue('city', '');
    
    if (country?.name) {
      form.clearErrors('country');
    }
    form.clearErrors('state');
    form.clearErrors('city');
  };

  const handleStateChange = (state: LocationOption | null) => {
    setSelectedState(state);
    form.setValue('state', state?.name || '');
    form.setValue('city', '');
    
    if (state?.name) {
      form.clearErrors('state');
    }
    form.clearErrors('city');
  };

  const handleCityChange = (cityName: string) => {
    form.setValue('city', cityName);
    if (cityName) {
      form.clearErrors('city');
    }
  };

  const fetchStatesForCountry = async () => {
    if (!selectedCountry) return { data: [] };
    return getStates(selectedCountry.iso2 || '');
  };

  const fetchCitiesForState = async () => {
    if (!selectedCountry?.iso2 || !selectedState?.iso2) return { data: [] };
    return getCities(selectedCountry.iso2, selectedState.iso2);
  };

  return (
    <div className='space-y-6'>
      {/* Job Title - Full Width */}
      <FormField
        control={form.control}
        name='title'
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('jobs.jobTitleLabel')}</FormLabel>
            <FormControl>
              <JobTitleCombobox
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  if (value) form.clearErrors('title');
                }}
                placeholder={t('jobs.jobTitlePlaceholder')}
                searchPlaceholder={t('jobs.searchJobTitles')}
                fetchOptions={fetchJobTitles}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Job Type & Industry */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
        <FormField
          control={form.control}
          name='jobType'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.jobTypeLabel')}</FormLabel>
              <FormControl>
                <MetadataCombobox
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value) form.clearErrors('jobType');
                  }}
                  placeholder={t('jobs.jobTypePlaceholder')}
                  searchPlaceholder={t('jobs.searchJobTypes')}
                  fetchOptions={fetchJobTypes}
                  error={!!form.formState.errors.jobType}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='jobIndustry'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.industryLabel')}</FormLabel>
              <FormControl>
                <MetadataCombobox
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value) form.clearErrors('jobIndustry');
                  }}
                  placeholder={t('jobs.industryPlaceholder')}
                  searchPlaceholder={t('jobs.searchIndustries')}
                  fetchOptions={fetchJobIndustries}
                  error={!!form.formState.errors.jobIndustry}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Category & Education */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
        <FormField
          control={form.control}
          name='jobCategory'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.categoryLabel')}</FormLabel>
              <FormControl>
                <MetadataCombobox
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value) form.clearErrors('jobCategory');
                  }}
                  placeholder={t('jobs.categoryPlaceholder')}
                  searchPlaceholder={t('jobs.searchCategories')}
                  fetchOptions={fetchJobCategories}
                  error={!!form.formState.errors.jobCategory}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='maxEducation'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.maxEducationLabel')}</FormLabel>
              <FormControl>
                <MetadataCombobox
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value) form.clearErrors('maxEducation');
                  }}
                  placeholder={t('jobs.maxEducationPlaceholder')}
                  searchPlaceholder={t('jobs.searchEducation')}
                  fetchOptions={fetchMaxEducations}
                  error={!!form.formState.errors.maxEducation}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Total Openings */}
      <FormField
        control={form.control}
        name='totalOpening'
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('jobs.totalOpeningsLabel')}</FormLabel>
            <FormControl>
              <Input
                type='text'
                value={field.value || ''}
                onChange={(e) => {
                  const rawValue = e.target.value;
                  
                  // Allow empty or only digits
                  if (rawValue === '' || /^\d+$/.test(rawValue)) {
                    field.onChange(rawValue);
                    
                    // Validate if there's a value
                    if (rawValue !== '') {
                      const numValue = Number(rawValue);
                      if (numValue < 1) {
                        form.setError('totalOpening', {
                          type: 'manual',
                          message: 'Total openings must be at least 1.'
                        });
                      } else if (numValue > 100000) {
                        form.setError('totalOpening', {
                          type: 'manual',
                          message: 'Total openings cannot exceed 100,000.'
                        });
                      } else {
                        form.clearErrors('totalOpening');
                      }
                    } else {
                      form.clearErrors('totalOpening');
                    }
                  }
                }}
                placeholder={t('jobs.totalOpeningsPlaceholder')}
              />
            </FormControl>
            <p className='text-xs text-muted-foreground mt-1.5'>
              {t('jobs.editDates.totalOpeningsHelpText')}
            </p>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Currency and Salary Range */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
        <FormField
          control={form.control}
          name='jobCurrency'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.draftEditor.basicInfo.currencyLabel')}</FormLabel>
              <FormControl>
                <MetadataCombobox
                  value={field.value || ''}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value) form.clearErrors('jobCurrency');
                  }}
                  placeholder={t('jobs.jobLanguagePlaceholder')}
                  searchPlaceholder={t('jobs.searchJobLanguages')}
                  fetchOptions={fetchCurrencyRates}
                  error={!!form.formState.errors.jobCurrency}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='salaryMin'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.minimumSalaryLabel')}</FormLabel>
              <FormControl>
                <Input
                  type='number'
                  min='0'
                  max='10000000'
                  value={field.value || ''}
                  onChange={(e) => {
                    const rawValue = e.target.value;
                    const value = rawValue === '' ? undefined : Number(rawValue);
                    
                    if (value !== undefined) {
                      if (value < 0) {
                        form.setError('salaryMin', {
                          type: 'manual',
                          message: 'Minimum salary must be a positive number.'
                        });
                        return;
                      }
                      if (value > 10000000) {
                        form.setError('salaryMin', {
                          type: 'manual',
                          message: 'Minimum salary cannot exceed 10,000,000.'
                        });
                        return;
                      }
                      
                      const maxSalary = form.getValues('salaryMax');
                      if (maxSalary && value >= maxSalary) {
                        form.setError('salaryMin', {
                          type: 'manual',
                          message: 'Minimum salary must be less than maximum salary.'
                        });
                      } else {
                        form.clearErrors('salaryMin');
                        if (form.formState.errors.salaryMax?.message?.includes('greater than minimum')) {
                          form.clearErrors('salaryMax');
                        }
                      }
                    }
                    field.onChange(value);
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  placeholder={t('jobs.minimumSalaryPlaceholder')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='salaryMax'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.maximumSalaryLabel')}</FormLabel>
              <FormControl>
                <Input
                  type='number'
                  min='0'
                  max='10000000'
                  value={field.value || ''}
                  onChange={(e) => {
                    const rawValue = e.target.value;
                    const value = rawValue === '' ? undefined : Number(rawValue);
                    
                    if (value !== undefined) {
                      if (value < 0) {
                        form.setError('salaryMax', {
                          type: 'manual',
                          message: 'Maximum salary must be a positive number.'
                        });
                        return;
                      }
                      if (value > 10000000) {
                        form.setError('salaryMax', {
                          type: 'manual',
                          message: 'Maximum salary cannot exceed 10,000,000.'
                        });
                        return;
                      }
                      
                      const minSalary = form.getValues('salaryMin');
                      if (minSalary && value <= minSalary) {
                        form.setError('salaryMax', {
                          type: 'manual',
                          message: 'Maximum salary must be greater than minimum salary.'
                        });
                      } else {
                        form.clearErrors('salaryMax');
                        if (form.formState.errors.salaryMin?.message?.includes('less than maximum')) {
                          form.clearErrors('salaryMin');
                        }
                      }
                    }
                    field.onChange(value);
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  placeholder={t('jobs.maximumSalaryPlaceholder')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Location */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
        <FormField
          control={form.control}
          name='country'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.countryLabel')}</FormLabel>
              <FormControl>
                <LocationCombobox
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value) form.clearErrors('country');
                  }}
                  onSelectionChange={handleCountryChange}
                  placeholder={t('jobs.countryPlaceholder')}
                  searchPlaceholder={t('jobs.searchCountries')}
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
          name='state'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.stateLabel')}</FormLabel>
              <FormControl>
                <LocationCombobox
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value) form.clearErrors('state');
                  }}
                  onSelectionChange={handleStateChange}
                  placeholder={t('jobs.statePlaceholder')}
                  searchPlaceholder={t('jobs.searchStates')}
                  fetchOptions={fetchStatesForCountry}
                  disabled={!selectedCountry}
                  error={!!form.formState.errors.state}
                  key={selectedCountry?.id || 'no-country'}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='city'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('jobs.cityLabel')}</FormLabel>
              <FormControl>
                <LocationCombobox
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    handleCityChange(value);
                  }}
                  placeholder={t('jobs.cityPlaceholder')}
                  searchPlaceholder={t('jobs.searchCities')}
                  fetchOptions={fetchCitiesForState}
                  disabled={!selectedState}
                  error={!!form.formState.errors.city}
                  key={selectedState?.id || 'no-state'}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
};
