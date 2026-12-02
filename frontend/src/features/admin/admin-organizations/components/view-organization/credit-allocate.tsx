'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CreditCard } from 'lucide-react';

import { allocateOrganizationCredits } from '@/lib/actions/admin/admin-organization';
import { toast } from 'sonner';
import { Organization } from '../admin-organizations-table/columns';

interface CreditAllocationProps {
  organization: Organization;
  analyticsData: any;
  onRefresh: () => Promise<void>;
}

const SERVICE_ORDER = ['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW'];

export function CreditAllocation({
  organization,
  analyticsData,
  onRefresh
}: CreditAllocationProps) {
  // State for credits allocation form
  const [creditsForm, setCreditsForm] = useState({
    SOURCING: '',
    SCREENING: '',
    ASSESSMENT: '',
    INTERVIEW: ''
  });
  const [allocatingCredits, setAllocatingCredits] = useState(false);

  const handleCreditsInputChange = (category: string, value: string) => {
    setCreditsForm(prev => ({
      ...prev,
      [category]: value
    }));
  };

  const handleAllocateCredits = async () => {
    setAllocatingCredits(true);
    try {
      const formattedData: any = {};
      
      Object.entries(creditsForm).forEach(([category, value]) => {
        if (value && value.trim() !== '') {
          const numValue = parseInt(value.trim(), 10);
          if (!isNaN(numValue) && numValue > 0) {
            formattedData[category] = numValue;
          }
        }
      });

      if (Object.keys(formattedData).length === 0) {
        toast.error('No credits to allocate', {
          description: 'Please enter at least one valid credit amount.'
        });
        return;
      }
      
      const result = await allocateOrganizationCredits(organization.id, formattedData);
      
      if (result.success) {
        setCreditsForm({
          SOURCING: '',
          SCREENING: '',
          ASSESSMENT: '',
          INTERVIEW: ''
        });
        
        await onRefresh();
        
        const summary = result.data?.summary;
        const results = result.data?.results || [];
        
        let description = 'The subscription credits have been updated for the organization.';
        if (summary) {
          description = `Updated ${summary.totalUpdated} service(s). Total available credits: ${summary.totalAvailableCredits}`;
          
          if (results.length > 0) {
            const updateDetails = results.map((r: any) => 
              `${r.serviceType}: +${r.addedCredits} (now ${r.availableCredits} available)`
            ).join(', ');
            description += `. Details: ${updateDetails}`;
          }
        }
        
        toast.success('Credits allocated successfully', {
          description
        });
      } else {
        toast.error('Failed to allocate credits', {
          description: result.message || 'Please check the values and try again.'
        });
      }
    } catch (error) {
      toast.error('Failed to allocate credits', {
        description: 'An unexpected error occurred. Please try again.'
      });
    } finally {
      setAllocatingCredits(false);
    }
  };

  // Sort services by defined order
  const sortedServices = analyticsData?.credits?.byService
    ? [...analyticsData.credits.byService].sort((a, b) => {
        const indexA = SERVICE_ORDER.indexOf(a.serviceType);
        const indexB = SERVICE_ORDER.indexOf(b.serviceType);
        return indexA - indexB;
      })
    : [];

  return (
    <div className='space-y-6'>
      <div>
        <h3 className='text-lg font-semibold mb-2 flex items-center gap-2'>
          <CreditCard className='h-5 w-5' />
          Credit Allotment
        </h3>
        <p className='text-sm text-muted-foreground'>
          Allocate subscription credits for each service. Enter the amount of credits to add to each service.
        </p>
      </div>

      {analyticsData && sortedServices.length > 0 && (
        <div className='mb-6'>
          <h4 className='font-medium mb-3'>Current Credits by Service</h4>
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
            {sortedServices.map((svc: any) => (
              <div key={svc.serviceType} className='p-4 rounded-lg border bg-card'>
                <div className='flex items-center justify-between mb-2'>
                  <Badge variant='outline'>{svc.serviceType}</Badge>
                </div>
                <div className='space-y-1 text-sm'>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Available:</span>
                    <span className='font-medium text-green-600'>
                      {svc.availableCredits}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Total:</span>
                    <span className='font-medium'>{svc.subscriptionCredits}</span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Consumed:</span>
                    <span className='font-medium text-red-600'>{svc.consumedCredits}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className='space-y-6'>
        <h4 className='font-medium'>Allocate New Credits</h4>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
          {/* SOURCING */}
          <div className='space-y-3 p-4 rounded-lg border bg-card'>
            <div className='flex items-center gap-2'>
              <Badge variant='default'>Sourcing</Badge>
              <span className='text-xs text-muted-foreground'>Subscription Credits</span>
            </div>
            <div>
              <Label htmlFor="sourcing-subscription">Add Credits</Label>
              <Input
                id="sourcing-subscription"
                type="number"
                placeholder="Enter amount to add"
                value={creditsForm.SOURCING}
                onChange={(e) => handleCreditsInputChange('SOURCING', e.target.value)}
                className='mt-1'
              />
            </div>
          </div>

          {/* SCREENING */}
          <div className='space-y-3 p-4 rounded-lg border bg-card'>
            <div className='flex items-center gap-2'>
              <Badge variant='default'>Screening</Badge>
              <span className='text-xs text-muted-foreground'>Subscription Credits</span>
            </div>
            <div>
              <Label htmlFor="screening-subscription">Add Credits</Label>
              <Input
                id="screening-subscription"
                type="number"
                placeholder="Enter amount to add"
                value={creditsForm.SCREENING}
                onChange={(e) => handleCreditsInputChange('SCREENING', e.target.value)}
                className='mt-1'
              />
            </div>
          </div>

          {/* ASSESSMENT */}
          <div className='space-y-3 p-4 rounded-lg border bg-card'>
            <div className='flex items-center gap-2'>
              <Badge variant='default'>Assessment</Badge>
              <span className='text-xs text-muted-foreground'>Subscription Credits</span>
            </div>
            <div>
              <Label htmlFor="assessment-subscription">Add Credits</Label>
              <Input
                id="assessment-subscription"
                type="number"
                placeholder="Enter amount to add"
                value={creditsForm.ASSESSMENT}
                onChange={(e) => handleCreditsInputChange('ASSESSMENT', e.target.value)}
                className='mt-1'
              />
            </div>
          </div>

          {/* INTERVIEW */}
          <div className='space-y-3 p-4 rounded-lg border bg-card'>
            <div className='flex items-center gap-2'>
              <Badge variant='default'>Interview</Badge>
              <span className='text-xs text-muted-foreground'>Subscription Credits</span>
            </div>
            <div>
              <Label htmlFor="interview-subscription">Add Credits</Label>
              <Input
                id="interview-subscription"
                type="number"
                placeholder="Enter amount to add"
                value={creditsForm.INTERVIEW}
                onChange={(e) => handleCreditsInputChange('INTERVIEW', e.target.value)}
                className='mt-1'
              />
            </div>
          </div>
        </div>

        <div className='flex justify-end pt-4 border-t'>
          <Button 
            onClick={handleAllocateCredits}
            disabled={allocatingCredits}
            className='min-w-[140px]'
          >
            {allocatingCredits ? 'Allocating...' : 'Allocate Credits'}
          </Button>
        </div>
      </div>
    </div>
  );
}