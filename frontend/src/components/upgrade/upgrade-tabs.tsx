import { Crown, Loader2 } from 'lucide-react';
import { PlansGrid } from './plans-grid';
import type { UpgradeTabsProps } from './types';
import { useTranslation } from '@/components/providers/i18n-provider';

export function UpgradeTabs({ 
  subscriptionPlans, 
  loading, 
  checkoutLoading,
  onSelectPlan 
}: UpgradeTabsProps) {
  const { t } = useTranslation();
  
  return (
    <div className="w-full">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-4" />
          <p className="text-lg font-medium mb-2">{t('billing.plans.upgrade.loadingPlans')}</p>
          <p className="text-muted-foreground">{t('billing.plans.upgrade.gettingBestOptions')}</p>
        </div>
      ) : (
        <div className="mt-0">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800">
                <Crown className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold">{t('billing.plans.upgrade.subscriptionPlans')}</h3>
                <p className="text-muted-foreground">
                  {t('billing.plans.upgrade.subscriptionDescription')}
                </p>
              </div>
            </div>
          </div>
          
          <PlansGrid 
            plans={subscriptionPlans}
            variant="subscription"
            checkoutLoading={checkoutLoading}
            onSelectPlan={onSelectPlan}
          />
        </div>
      )}
    </div>
  );
}