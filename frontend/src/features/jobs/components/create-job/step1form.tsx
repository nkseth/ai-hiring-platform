'use client';

import React, { useState, useEffect } from 'react';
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
  fetchMaxEducations
} from '@/lib/actions/metadata';
import { getCountries, getStates, getCities } from '@/lib/actions/location';
import { LocationCombobox } from '@/components/ui/combobox/location-combobox';
import { LocationOption } from './types';
import { JobTitleCombobox } from '@/components/ui/combobox/job-title-combobox';
import { useTranslation } from '@/components/providers/i18n-provider';

interface Step1FormProps {
  form: any;
}

export const Step1Form: React.FC<Step1FormProps> = ({ form }) => {
  const { t } = useTranslation();
  const [selectedCountry, setSelectedCountry] = useState<LocationOption | null>(
    null
  );
  const [selectedState, setSelectedState] = useState<LocationOption | null>(
    null
  );

  // Initialize location selections if form already has values
  useEffect(() => {
    const countryValue = form.getValues('country');
    const stateValue = form.getValues('state');
    
    if (countryValue && !selectedCountry) {
      // Initialize country selection from form value
      setSelectedCountry({ id: 0, name: countryValue, iso2: '' });
    }
    
    if (stateValue && !selectedState && selectedCountry) {
      // Initialize state selection from form value
      setSelectedState({ id: 0, name: stateValue, iso2: '' });
    }
  }, [form, selectedCountry, selectedState]);

  const handleCountryChange = (country: LocationOption | null) => {
    setSelectedCountry(country);
    setSelectedState(null);
    form.setValue('country', country?.name || '');
    form.setValue('state', '');
    form.setValue('city', '');
    
    // Clear validation errors for all location fields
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
    
    // Clear validation errors for state and city
    if (state?.name) {
      form.clearErrors('state');
    }
    form.clearErrors('city');
  };

  const handleCityChange = (cityName: string) => {
    form.setValue('city', cityName);
    
    // Clear validation error for city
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
    <>
      {/* Job Title - Full Width */}
      <div className="col-span-1 md:col-span-2">
        <FormField
          control={form.control}
          name='title'
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium">{t('jobs.jobTitleLabel')}</FormLabel>
              <FormControl>
                <JobTitleCombobox
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    // Clear validation error when a value is selected
                    if (value) {
                      form.clearErrors('title');
                    }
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
      </div>

      {/* Job Type */}
      <FormField
        control={form.control}
        name='jobType'
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-base font-medium">{t('jobs.jobTypeLabel')}</FormLabel>
            <FormControl>
              <MetadataCombobox
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  // Clear validation error when a value is selected
                  if (value) {
                    form.clearErrors('jobType');
                  }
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

      {/* Industry */}
      <FormField
        control={form.control}
        name='jobIndustry'
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-base font-medium">{t('jobs.industryLabel')}</FormLabel>
            <FormControl>
              <MetadataCombobox
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  // Clear validation error when a value is selected
                  if (value) {
                    form.clearErrors('jobIndustry');
                  }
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

      {/* Category */}
      <FormField
        control={form.control}
        name='jobCategory'
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-base font-medium">{t('jobs.categoryLabel')}</FormLabel>
            <FormControl>
              <MetadataCombobox
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  // Clear validation error when a value is selected
                  if (value) {
                    form.clearErrors('jobCategory');
                  }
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

      {/* Max Education */}
      <FormField
        control={form.control}
        name='maxEducation'
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-base font-medium">{t('jobs.maxEducationLabel')}</FormLabel>
            <FormControl>
              <MetadataCombobox
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  // Clear validation error when a value is selected
                  if (value) {
                    form.clearErrors('maxEducation');
                  }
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

      {/* Total Openings */}
      <FormField
        control={form.control}
        name='totalOpening'
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-base font-medium">{t('jobs.totalOpeningsLabel')}</FormLabel>
            <FormControl>
              <Input
                type='number'
                min='1'
                max='100000'
                value={field.value || ''}
                onChange={(e) => {
                  const rawValue = e.target.value;
                  // Allow empty string or convert to number
                  const value = rawValue === '' ? undefined : Number(rawValue);
                  
                  // Validate the value
                  if (value !== undefined) {
                    if (value < 1) {
                      form.setError('totalOpening', {
                        type: 'manual',
                        message: 'Total openings must be at least 1.'
                      });
                      field.onChange(value);
                      return;
                    }
                    if (value > 100000) {
                      form.setError('totalOpening', {
                        type: 'manual',
                        message: 'Total openings cannot exceed 100,000.'
                      });
                      field.onChange(value);
                      return;
                    }
                    
                    // Clear validation error when a valid value is entered
                    form.clearErrors('totalOpening');
                  }
                  
                  field.onChange(value);
                }}
                onWheel={(e) => e.currentTarget.blur()}
                className="h-11"
                placeholder={t('jobs.totalOpeningsPlaceholder')}
              />
            </FormControl>
            <p className="text-xs text-muted-foreground">
              Number of positions available for this job (1 - 100,000)
            </p>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Salary Range Section */}
      <div className="col-span-1 md:col-span-2">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name='salaryMin'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">{t('jobs.minimumSalaryLabel')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min='0'
                      max='10000000'
                      value={field.value || ''}
                      onChange={(e) => {
                        const rawValue = e.target.value;
                        // Allow empty string or convert to number
                        const value = rawValue === '' ? undefined : Number(rawValue);
                        
                        // Validate the value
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
                          
                          // Check against max salary
                          const maxSalary = form.getValues('salaryMax');
                          if (maxSalary && value >= maxSalary) {
                            form.setError('salaryMin', {
                              type: 'manual',
                              message: 'Minimum salary must be less than maximum salary.'
                            });
                          } else {
                            form.clearErrors('salaryMin');
                            // Also clear max salary error if it was due to comparison
                            if (form.formState.errors.salaryMax?.message?.includes('greater than minimum')) {
                              form.clearErrors('salaryMax');
                            }
                          }
                        }
                        
                        field.onChange(value);
                      }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className="h-11"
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
                  <FormLabel className="text-sm">{t('jobs.maximumSalaryLabel')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min='0'
                      max='10000000'
                      value={field.value || ''}
                      onChange={(e) => {
                        const rawValue = e.target.value;
                        // Allow empty string or convert to number
                        const value = rawValue === '' ? undefined : Number(rawValue);
                        
                        // Validate the value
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
                          
                          // Check against min salary
                          const minSalary = form.getValues('salaryMin');
                          if (minSalary && value <= minSalary) {
                            form.setError('salaryMax', {
                              type: 'manual',
                              message: 'Maximum salary must be greater than minimum salary.'
                            });
                          } else {
                            form.clearErrors('salaryMax');
                            // Also clear min salary error if it was due to comparison
                            if (form.formState.errors.salaryMin?.message?.includes('less than maximum')) {
                              form.clearErrors('salaryMin');
                            }
                          }
                        }
                        
                        field.onChange(value);
                      }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className="h-11"
                      placeholder={t('jobs.maximumSalaryPlaceholder')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>
      </div>

      {/* Location Section */}
      <div className="col-span-1 md:col-span-2">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name='country'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">{t('jobs.countryLabel')}</FormLabel>
                  <FormControl>
                    <LocationCombobox
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        // Clear validation error when a value is selected
                        if (value) {
                          form.clearErrors('country');
                        }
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
                  <FormLabel className="text-sm">{t('jobs.stateLabel')}</FormLabel>
                  <FormControl>
                    <LocationCombobox
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        // Clear validation error when a value is selected
                        if (value) {
                          form.clearErrors('state');
                        }
                      }}
                      onSelectionChange={handleStateChange}
                      placeholder={t('jobs.statePlaceholder')}
                      searchPlaceholder={t('jobs.searchStates')}
                      fetchOptions={fetchStatesForCountry}
                      disabled={!selectedCountry}
                      error={!!form.formState.errors.state}
                      key={selectedCountry?.id || 'no-country'} // Force re-render when country changes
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
                  <FormLabel className="text-sm">{t('jobs.cityLabel')}</FormLabel>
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
                      key={selectedState?.id || 'no-state'} // Force re-render when state changes
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>
      </div>
    </>
  );
};
