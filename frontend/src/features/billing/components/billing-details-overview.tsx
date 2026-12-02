'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { IconCalendar, IconCreditCard, IconTrendingUp, IconUser, IconCoins, IconActivity, IconCheck, IconX } from '@tabler/icons-react';
import { format } from 'date-fns';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import UpgradeToPremiumModal from '@/components/upgrade-to-premium-modal';
import { cancelSubscription } from '@/lib/actions/billing';
import { useTranslation } from '@/components/providers/i18n-provider';

interface ConsumptionData {
  period?: {
    type?: string;
    startDate?: string;
    endDate?: string;
    daysInPeriod?: number;
  };
  currentCredits?: {
    [key: string]: {
      subscriptionCredits?: number;
      boosterCredits?: number;
      consumedCredits?: number;
      availableCredits?: number;
      subscriptionId?: string;
      lastUpdated?: string;
    };
  };
  consumptionStats?: any;
  rates?: any;
  recentTransactions?: any[];
  projections?: any;
}

interface BillingDetailsData {
  organization?: {
    id?: number;
    name?: string;
    email?: string;
    paymentGatewayCustomerID?: string;
    paymentStatus?: string;
    isPaid?: boolean;
    lastPaymentDate?: string;
  };
  subscription?: {
    isActive?: boolean;
    current?: {
      id?: number;
      billingPlanId?: string;
      status?: string;
      currentPeriodStart?: string;
      currentPeriodEnd?: string;
      cancelAtPeriodEnd?: boolean;
    };
  };
  credits?: {
    totalAvailable?: number;
    totalConsumed?: number;
    totalSubscription?: number;
    totalBooster?: number;
  };
  usage?: {
    currentMonth?: {
      period?: {
        start?: string;
        end?: string;
      };
      consumed?: number;
      transactionCount?: number;
      averagePerTransaction?: number;
    };
  };
  recentTransactions?: Array<{
    id?: number;
    amount?: string;
    currency?: string;
    status?: string;
    gatewayType?: string;
    createdAt?: string;
  }>;
  status?: {
    hasActiveSubscription?: boolean;
    hasAvailableCredits?: boolean;
    paymentStatus?: string;
    isPaid?: boolean;
    lastPaymentDate?: string;
  };
  predictions?: any;
}

interface BillingDetailsOverviewProps {
  data?: BillingDetailsData | null;
  consumptionData?: ConsumptionData | null;
  isLoading?: boolean;
  error?: string | null;
}

export function BillingDetailsOverview({ data, consumptionData, isLoading = false, error }: BillingDetailsOverviewProps) {
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const { t } = useTranslation();
  const router = useRouter();

  const handleCancelSubscription = async () => {
    setIsCancelling(true);
    try {
      const result = await cancelSubscription({ cancelAtPeriodEnd: true });
      if (result?.error) {
        toast.error(result.message || 'Failed to cancel subscription');
      } else {
        toast.success('Subscription will be cancelled at the end of the current billing period');
        router.refresh();
      }
    } catch {
      toast.error('Failed to cancel subscription');
    } finally {
      setIsCancelling(false);
    }
  };
  
  const formatNumber = (num: number | undefined | null) => {
    if (num === undefined || num === null || isNaN(num)) return '0';
    return new Intl.NumberFormat().format(num);
  };

  const formatDate = (dateString: string | undefined | null) => {
    if (!dateString) return t('billing.errors.noBillingData');
    try {
      return format(new Date(dateString), 'MMM dd, yyyy h:mm a');
    } catch (error) {
      return t('common.error');
    }
  };

  const getStatusBadge = (status: string | undefined | null) => {
    if (!status) return <Badge variant="secondary">{t('billing.subscription.inactive')}</Badge>;
    
    const statusConfig = {
      'ACTIVE': { variant: 'default' as const, label: t('billing.subscription.active') },
      'COMPLETED': { variant: 'default' as const, label: t('billing.payment.paid') },
      'PENDING': { variant: 'secondary' as const, label: t('billing.payment.pending') },
      'FAILED': { variant: 'destructive' as const, label: t('billing.payment.failed') },
      'CANCELLED': { variant: 'destructive' as const, label: t('billing.subscription.cancelled') },
      'INACTIVE': { variant: 'destructive' as const, label: t('billing.subscription.inactive') },
      'EXPIRED': { variant: 'destructive' as const, label: t('billing.subscription.expired') }
    };
    
    const config = statusConfig[status.toUpperCase() as keyof typeof statusConfig] || { variant: 'secondary' as const, label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  // Helper function to check if user has an active subscription
  const hasActiveSubscription = data?.subscription?.isActive && data?.subscription?.current?.status === 'ACTIVE';

  // Helper function to safely get organization data
  const getOrganizationData = () => ({
    name: data?.organization?.name || t('billing.organization.name'),
    email: data?.organization?.email || t('billing.organization.email'),
    paymentGatewayCustomerID: data?.organization?.paymentGatewayCustomerID || t('billing.errors.noBillingData'),
    paymentStatus: data?.organization?.paymentStatus || 'INACTIVE',
    isPaid: data?.organization?.isPaid || false,
    lastPaymentDate: data?.organization?.lastPaymentDate
  });

  // Helper function to safely get subscription data
  const getSubscriptionData = () => ({
    isActive: data?.subscription?.isActive || false,
    id: data?.subscription?.current?.id,
    billingPlanId: data?.subscription?.current?.billingPlanId || t('billing.subscription.free'),
    status: data?.subscription?.current?.status || 'INACTIVE',
    currentPeriodStart: data?.subscription?.current?.currentPeriodStart,
    currentPeriodEnd: data?.subscription?.current?.currentPeriodEnd,
    cancelAtPeriodEnd: data?.subscription?.current?.cancelAtPeriodEnd || false
  });

  // Helper function to check if subscription is expiring soon (within 7 days)
  const isSubscriptionExpiringSoon = () => {
    if (!data?.subscription?.current?.currentPeriodEnd) return false;
    const endDate = new Date(data.subscription.current.currentPeriodEnd);
    const now = new Date();
    const daysUntilExpiry = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 7 && daysUntilExpiry > 0;
  };

  // Helper function to check if credits are low (less than 10% of total)
  const areCreditsLow = () => {
    if (!consumptionData?.currentCredits) return false;
    
    return Object.values(consumptionData.currentCredits).some(credits => {
      const total = (credits?.subscriptionCredits || 0) + (credits?.boosterCredits || 0);
      const available = credits?.availableCredits || 0;
      return total > 0 && (available / total) < 0.1;
    });
  };

  const getCreditTypeIcon = (type: string) => {
    const iconConfig = {
      'ASSESSMENT': IconActivity,
      'INTERVIEW': IconUser,
      'SCREENING': IconCheck,
      'SOURCING': IconTrendingUp
    };
    return iconConfig[type as keyof typeof iconConfig] || IconCoins;
  };

  const getCreditTypeColor = (type: string) => {
    const colorConfig = {
      'ASSESSMENT': 'bg-blue-100 dark:bg-blue-900/30 text-blue-600',
      'INTERVIEW': 'bg-green-100 dark:bg-green-900/30 text-green-600',
      'SCREENING': 'bg-purple-100 dark:bg-purple-900/30 text-purple-600',
      'SOURCING': 'bg-orange-100 dark:bg-orange-900/30 text-orange-600'
    };
    return colorConfig[type as keyof typeof colorConfig] || 'bg-gray-100 dark:bg-gray-900/30 text-gray-600';
  };

  return (
    <div className="space-y-8 mb-8">
      {/* Loading State */}
      {isLoading && (
        <div className="bg-gray-50 dark:bg-gray-900/20 border border-gray-200 dark:border-gray-700/50 rounded-lg p-8">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="text-sm text-gray-600 dark:text-gray-400">{t('common.loading')}</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700/50 rounded-lg p-6">
          <div className="flex items-center space-x-2">
            <IconX className="h-5 w-5 text-red-600 dark:text-red-400" />
            <h3 className="text-lg font-semibold text-red-900 dark:text-red-100">{t('billing.errors.loadingBillingData')}</h3>
          </div>
          <p className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p>
          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
            {t('billing.actions.contactSupport')}
          </p>
        </div>
      )}

      {/* Only render content if not loading and no error */}
      {!isLoading && !error && (
        <>
          {/* No Data Warning */}
          {!data && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700/50 rounded-lg p-6">
              <div className="flex items-center space-x-2">
                <IconX className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                <h3 className="text-lg font-semibold text-yellow-900 dark:text-yellow-100">{t('billing.errors.noBillingData')}</h3>
              </div>
              <p className="mt-2 text-sm text-yellow-700 dark:text-yellow-300">
                {t('billing.actions.contactSupport')}
              </p>
            </div>
          )}

      {/* Subscription Expiring Soon Warning */}
      {data && isSubscriptionExpiringSoon() && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-700/50 rounded-lg p-6">
          <div className="flex items-center space-x-2">
            <IconCalendar className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            <h3 className="text-lg font-semibold text-orange-900 dark:text-orange-100">{t('billing.warnings.subscriptionExpiring')}</h3>
          </div>
          <p className="mt-2 text-sm text-orange-700 dark:text-orange-300">
            {t('billing.messages.subscriptionExpiringMessage').replace('{date}', formatDate(data.subscription?.current?.currentPeriodEnd))}
          </p>
        </div>
      )}

      {/* Low Credits Warning */}
      {data && areCreditsLow() && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700/50 rounded-lg p-6">
          <div className="flex items-center space-x-2">
            <IconCoins className="h-5 w-5 text-red-600 dark:text-red-400" />
            <h3 className="text-lg font-semibold text-red-900 dark:text-red-100">{t('billing.warnings.creditsLow')}</h3>
          </div>
          <p className="mt-2 text-sm text-red-700 dark:text-red-300">
            {t('billing.messages.creditsLowMessage')}
          </p>
        </div>
      )}

      {/* No Active Subscription Warning */}
      {data && !hasActiveSubscription && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700/50 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <IconTrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100">{t('billing.warnings.noActiveSubscription')}</h3>
            </div>
            <Button 
              onClick={() => setUpgradeModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {t('billing.actions.upgradeNow')}
            </Button>
          </div>
          <p className="mt-2 text-sm text-blue-700 dark:text-blue-300">
            {t('billing.messages.noActiveSubscriptionMessage')}
          </p>
        </div>
      )}

      {/* Current Credits by Type */}
      <div className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-900/20 dark:to-gray-900/20 rounded-lg p-6 border border-slate-200 dark:border-slate-700">
        <div className="space-y-6">
          <div className="flex items-center space-x-2">
            <div className="flex items-center justify-center w-8 h-8 bg-slate-100 dark:bg-slate-800 rounded-full">
              <IconCoins className="h-4 w-4 text-slate-600 dark:text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('billing.credits.title')} </h3>
          </div>
          
          {consumptionData?.currentCredits && Object.keys(consumptionData.currentCredits).length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW'].filter(type => 
                consumptionData.currentCredits?.[type]
              ).map((type) => {
                const credits = consumptionData.currentCredits?.[type];
                if (!credits) return null;
                const IconComponent = getCreditTypeIcon(type);
                const colorClass = getCreditTypeColor(type);
                
                return (
                  <div key={type} className="bg-white dark:bg-slate-800/50 rounded-lg p-4 border border-slate-200 dark:border-slate-700 transition-all hover:shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <div className={`flex items-center justify-center w-8 h-8 rounded-full ${colorClass}`}>
                          <IconComponent className="h-4 w-4" />
                        </div>
                      </div>
                      {(credits?.availableCredits || 0) > 0 && (
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 capitalize">
                        {type.toLowerCase() === 'assessment' ? 'assessments' : type.toLowerCase() === 'interview' ? 'interviews' : type.toLowerCase()}
                      </p>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500 dark:text-gray-400">{t('billing.credits.available')}:</span>
                          <span className="font-medium text-green-600 dark:text-green-400">
                            {formatNumber(credits?.availableCredits)}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500 dark:text-gray-400">{t('billing.credits.consumed')}:</span>
                          <span className="font-medium text-red-600 dark:text-red-400">
                            {formatNumber(credits?.consumedCredits)}
                          </span>
                        </div>
                        {(credits?.boosterCredits || 0) > 0 && (
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-500 dark:text-gray-400">{t('billing.credits.booster')}:</span>
                            <span className="font-medium text-purple-600 dark:text-purple-400">
                              {formatNumber(credits.boosterCredits)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="flex flex-col items-center space-y-3">
                <div className="flex items-center justify-center w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-full">
                  <IconCoins className="h-6 w-6 text-gray-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('billing.credits.available')}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {!hasActiveSubscription 
                      ? t('billing.messages.noActiveSubscriptionMessage')
                      : t('billing.errors.noBillingData')
                    }
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subscription Details */}
      {data && (
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/40 dark:to-indigo-950/40 rounded-lg p-6 border border-purple-100 dark:border-purple-700/50">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <IconCalendar className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('billing.subscription.title')}</h3>
              </div>
              <div className="flex items-center space-x-2">
                {getStatusBadge(getSubscriptionData().status)}
                {getSubscriptionData().cancelAtPeriodEnd && (
                  <Badge variant="outline" className="text-xs">
                    {t('billing.subscription.cancelAtEndOfPeriod')}
                  </Badge>
                )}
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500 dark:text-gray-300">{t('billing.currentPlan')}:</span>
                <span className="font-mono text-sm bg-white dark:bg-gray-700 px-2 py-1 rounded border border-gray-200 dark:border-gray-600">
                  {getSubscriptionData().billingPlanId}
                </span>
              </div>
              {!hasActiveSubscription && (
                <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-700/50 rounded px-3 py-2">
                  <p className="text-xs text-yellow-700 dark:text-yellow-300">
                    {t('billing.warnings.noActiveSubscription')}
                  </p>
                </div>
              )}
              {hasActiveSubscription && (
                <p className="text-xs text-muted-foreground">
                  To upgrade or downgrade your plan, please reach out to your admin.
                </p>
              )}
              {hasActiveSubscription && !getSubscriptionData().cancelAtPeriodEnd && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                      Cancel Subscription
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Cancel your subscription?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Your subscription will remain active until the end of the current billing period
                        ({formatDate(getSubscriptionData().currentPeriodEnd)}), after which it will not renew.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep Subscription</AlertDialogCancel>
                      <AlertDialogAction onClick={handleCancelSubscription} disabled={isCancelling}>
                        {isCancelling ? 'Cancelling...' : 'Cancel Subscription'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <IconCreditCard className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('billing.period.billingPeriod')}</h3>
              </div>
              {getSubscriptionData().currentPeriodStart && getSubscriptionData().currentPeriodEnd ? (
                <>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-300">{t('billing.subscription.startDate')}</p>
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      {formatDate(getSubscriptionData().currentPeriodStart)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-300">{t('billing.subscription.endDate')}</p>
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      {formatDate(getSubscriptionData().currentPeriodEnd)}
                    </p>
                  </div>
                </>
              ) : (
                <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded px-3 py-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                    {t('billing.errors.noBillingData')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
     
      {/* Header Section - Organization & Payment Status */}
      {data && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 rounded-lg p-6 border border-blue-100 dark:border-blue-700/50">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <IconUser className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('billing.organization.title')}</h3>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{getOrganizationData().name}</p>
                <p className="text-gray-600 dark:text-gray-400">{getOrganizationData().email}</p>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500 dark:text-gray-300">{t('billing.payment.customerId')}:</span>
                <span className="font-mono text-sm bg-white dark:bg-gray-700 px-2 py-1 rounded border border-gray-200 dark:border-gray-600">
                  {getOrganizationData().paymentGatewayCustomerID}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <IconCreditCard className="h-5 w-5 text-green-600 dark:text-green-400" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('billing.payment.paymentStatus')}</h3>
              </div>
              <div className="flex items-center space-x-3">
                {getOrganizationData().isPaid ? (
                  <div className="flex items-center space-x-2 bg-green-50 dark:bg-green-900/30 px-3 py-2 rounded-lg border border-green-200 dark:border-green-700/50">
                    <IconCheck className="h-5 w-5 text-green-600 dark:text-green-400" />
                    {getStatusBadge(getOrganizationData().paymentStatus)}
                  </div>
                ) : (
                  <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-900/30 px-3 py-2 rounded-lg border border-red-200 dark:border-red-700/50">
                    <IconX className="h-5 w-5 text-red-600 dark:text-red-400" />
                    {getStatusBadge(getOrganizationData().paymentStatus)}
                  </div>
                )}
              </div>
              {getOrganizationData().lastPaymentDate ? (
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-300">{t('billing.payment.lastPayment')}</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {formatDate(getOrganizationData().lastPaymentDate)}
                  </p>
                </div>
              ) : (
                <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded px-3 py-2">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t('billing.payment.paymentHistory')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

        </>
      )}
      
      {/* Upgrade Modal */}
      <UpgradeToPremiumModal 
        open={upgradeModalOpen} 
        onOpenChange={setUpgradeModalOpen} 
      />
    </div>
  );
}
