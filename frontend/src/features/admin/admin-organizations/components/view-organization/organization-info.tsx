'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import { Building, Mail, Globe, Calendar, Check, X, CreditCard, BarChart3, Plus } from 'lucide-react';

import { createPromotionalSubscription } from '@/lib/actions/admin/admin-organization';
import { toast } from 'sonner';
import { Organization } from '../admin-organizations-table/columns';

interface OrganizationInfoProps {
  organization: Organization;
  analyticsData: any;
  loadingAnalytics: boolean;
  onRefresh: () => Promise<void>;
}

const SERVICE_ORDER = ['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW'];

export function OrganizationInfo({
  organization,
  analyticsData,
  loadingAnalytics,
  onRefresh
}: OrganizationInfoProps) {
  const [activatingPromotion, setActivatingPromotion] = useState(false);

  const handleActivatePromotionalSubscription = async () => {
    setActivatingPromotion(true);
    try {
      const result = await createPromotionalSubscription(organization.id, {});
      
      if (result.success) {
        await onRefresh();
        
        toast.success('Promotional subscription activated', {
          description: 'The organization now has access to promotional subscription benefits.'
        });
      } else {
        toast.error('Failed to activate promotional subscription', {
          description: result.message || 'Please try again.'
        });
      }
    } catch (error) {
      toast.error('Failed to activate promotional subscription', {
        description: 'An unexpected error occurred. Please try again.'
      });
    } finally {
      setActivatingPromotion(false);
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

  if (loadingAnalytics) {
    return (
      <div className='flex items-center justify-center py-12'>
        <div className='text-sm text-muted-foreground'>Loading details...</div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className='flex items-center justify-center py-12'>
        <div className='text-sm text-muted-foreground'>No details available</div>
      </div>
    );
  }

  return (
    <div className='space-y-8'>
      {/* Organization Information Section */}
      <div>
        <h3 className='text-lg font-semibold mb-4 flex items-center gap-2'>
          <Building className='h-5 w-5' />
          Organization Information
        </h3>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
          <div className='space-y-3'>
            <div>
              <span className='text-sm font-medium text-muted-foreground'>Organization ID</span>
              <p className='font-mono text-sm mt-1'>{analyticsData.organization.orgId}</p>
            </div>
            <div>
              <span className='text-sm font-medium text-muted-foreground'>Email</span>
              <div className='flex items-center gap-2 mt-1'>
                <Mail className='h-4 w-4 text-muted-foreground' />
                <span className='text-sm'>{organization.email}</span>
              </div>
            </div>
            <div>
              <span className='text-sm font-medium text-muted-foreground'>Domain</span>
              <div className='flex items-center gap-2 mt-1'>
                <Globe className='h-4 w-4 text-muted-foreground' />
                <span className='font-mono text-sm'>{organization.domain}</span>
              </div>
            </div>
          </div>
          
          <div className='space-y-3'>
            <div>
              <span className='text-sm font-medium text-muted-foreground'>Verification Status</span>
              <div className='mt-1'>
                <Badge variant={analyticsData.organization.verified ? 'default' : 'secondary'}>
                  {analyticsData.organization.verified ? (
                    <>
                      <Check className='mr-1 h-3 w-3' />
                      Verified
                    </>
                  ) : (
                    <>
                      <X className='mr-1 h-3 w-3' />
                      Unverified
                    </>
                  )}
                </Badge>
              </div>
            </div>
            <div>
              <span className='text-sm font-medium text-muted-foreground'>Payment Status</span>
              <div className='flex items-center gap-2 mt-1'>
                <Badge variant={analyticsData.organization.isPaid ? 'default' : 'secondary'}>
                  {analyticsData.organization.isPaid ? 'Paid Account' : 'Free Account'}
                </Badge>
                <Badge variant='outline'>{analyticsData.organization.paymentGateway}</Badge>
              </div>
            </div>
            <div>
              <span className='text-sm font-medium text-muted-foreground'>Subscription Status</span>
              <div className='mt-1'>
                <Badge variant={analyticsData.organization.subscriptionStatus === 'ACTIVE' ? 'default' : 'secondary'}>
                  {analyticsData.organization.subscriptionStatus || 'No Subscription'}
                </Badge>
              </div>
            </div>
          </div>
          
          <div className='space-y-3'>
            <div>
              <span className='text-sm font-medium text-muted-foreground'>Created</span>
              <div className='flex items-center gap-2 mt-1'>
                <Calendar className='h-4 w-4 text-muted-foreground' />
                <span className='text-sm'>
                  {formatDistanceToNow(new Date(analyticsData.organization.createdAt), { addSuffix: true })}
                </span>
              </div>
            </div>
            <div>
              <span className='text-sm font-medium text-muted-foreground'>Last Payment</span>
              <p className='text-sm mt-1'>
                {analyticsData.organization.lastPaymentDate 
                  ? formatDistanceToNow(new Date(analyticsData.organization.lastPaymentDate), { addSuffix: true })
                  : 'No payments yet'
                }
              </p>
            </div>
            <div>
              <span className='text-sm font-medium text-muted-foreground'>Customer ID</span>
              <p className='font-mono text-sm mt-1'>
                {analyticsData.organization.paymentGatewayCustomerID || 'Not set'}
              </p>
            </div>
          </div>
        </div>

        {/* Promotional Subscription Button */}
        {!analyticsData.billing?.subscription && (
          <div className='mt-6 p-4 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20'>
            <div className='flex items-center justify-between'>
              <div>
                <h4 className='font-medium text-amber-800 dark:text-amber-200'>No Active Subscription</h4>
                <p className='text-sm text-amber-700 dark:text-amber-300 mt-1'>
                  This organization doesn&apos;t have an active subscription. Activate a promotional subscription to enable features.
                </p>
              </div>
              <Button 
                variant='outline' 
                size='sm'
                onClick={handleActivatePromotionalSubscription}
                disabled={activatingPromotion}
                className='ml-4 border-amber-300 text-amber-700 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/20'
              >
                {activatingPromotion ? (
                  'Activating...'
                ) : (
                  <>
                    <Plus className='mr-2 h-4 w-4' />
                    Activate Promotional
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className='border-t pt-8'>
        <h3 className='text-lg font-semibold mb-4 flex items-center gap-2'>
          <CreditCard className='h-5 w-5' />
          Billing & Subscription
        </h3>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6'>
          <div className='text-center p-4 rounded-lg bg-muted/50'>
            <div className='text-2xl font-bold text-primary'>
              ${analyticsData.billing.paymentSummary.totalPaid}
            </div>
            <p className='text-sm text-muted-foreground mt-1'>Total Paid</p>
          </div>
          <div className='text-center p-4 rounded-lg bg-muted/50'>
            <div className='text-2xl font-bold text-blue-600'>
              {analyticsData.billing.paymentSummary.totalTransactions}
            </div>
            <p className='text-sm text-muted-foreground mt-1'>Transactions</p>
          </div>
          <div className='text-center p-4 rounded-lg bg-muted/50'>
            <div className='text-2xl font-bold text-green-600'>
              {analyticsData.billing.paymentSummary.successRate}%
            </div>
            <p className='text-sm text-muted-foreground mt-1'>Success Rate</p>
          </div>
          <div className='text-center p-4 rounded-lg bg-muted/50'>
            <div className='text-2xl font-bold text-purple-600'>
              {analyticsData.billing.totalTransactions}
            </div>
            <p className='text-sm text-muted-foreground mt-1'>All Transactions</p>
          </div>
        </div>
        
        {analyticsData.billing.subscription && (
          <div className='space-y-3'>
            <h4 className='font-medium'>Current Subscription</h4>
            <div className='grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-lg border bg-card'>
              <div>
                <span className='text-sm font-medium text-muted-foreground'>Subscription ID</span>
                <p className='font-mono text-sm mt-1'>{analyticsData.billing.subscription.gatewaySubscriptionId}</p>
              </div>
              <div>
                <span className='text-sm font-medium text-muted-foreground'>Status</span>
                <div className='mt-1'>
                  <Badge variant={analyticsData.billing.subscription.status === 'ACTIVE' ? 'default' : 'secondary'}>
                    {analyticsData.billing.subscription.status}
                  </Badge>
                </div>
              </div>
              <div>
                <span className='text-sm font-medium text-muted-foreground'>Current Period</span>
                <p className='text-sm mt-1'>
                  {new Date(analyticsData.billing.subscription.currentPeriodStart).toLocaleDateString()} - {new Date(analyticsData.billing.subscription.currentPeriodEnd).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className='border-t pt-8'>
        <h3 className='text-lg font-semibold mb-4 flex items-center gap-2'>
          <BarChart3 className='h-5 w-5' />
          Credits Overview
        </h3>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6'>
          <div className='text-center p-4 rounded-lg bg-green-50 dark:bg-green-950/20'>
            <div className='text-2xl font-bold text-green-600'>
              {analyticsData.credits.summary.totalAvailable}
            </div>
            <p className='text-sm text-muted-foreground mt-1'>Available</p>
          </div>
          <div className='text-center p-4 rounded-lg bg-red-50 dark:bg-red-950/20'>
            <div className='text-2xl font-bold text-red-600'>
              {analyticsData.credits.summary.totalConsumed}
            </div>
            <p className='text-sm text-muted-foreground mt-1'>Consumed</p>
          </div>
          <div className='text-center p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20'>
            <div className='text-2xl font-bold text-blue-600'>
              {analyticsData.credits.summary.totalSubscription}
            </div>
            <p className='text-sm text-muted-foreground mt-1'>Subscription</p>
          </div>
          <div className='text-center p-4 rounded-lg bg-purple-50 dark:bg-purple-950/20'>
            <div className='text-2xl font-bold text-purple-600'>
              {analyticsData.credits.summary.totalBooster}
            </div>
            <p className='text-sm text-muted-foreground mt-1'>Booster</p>
          </div>
        </div>

        {sortedServices.length > 0 && (
          <div className='space-y-3'>
            <h4 className='font-medium'>Credits by Service</h4>
            <div className='space-y-2'>
              {sortedServices.map((service: any, index: number) => (
                <div key={index} className='flex items-center justify-between p-3 rounded-lg border bg-card'>
                  <div className='flex items-center gap-3'>
                    <Badge variant='outline'>{service.serviceType || service.serviceName}</Badge>
                    <span className='text-sm text-muted-foreground'>{service.creditType}</span>
                  </div>
                  <div className='text-right'>
                    <div className='text-sm font-medium'>Available: {service.availableCredits}</div>
                    <div className='text-xs text-muted-foreground'>Total: {service.subscriptionCredits ?? service.totalCredits}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}