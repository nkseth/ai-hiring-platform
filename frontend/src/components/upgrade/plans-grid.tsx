import { Crown, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PlanCard } from './plan-card';
import type { PlansGridProps } from './types';
import { useTranslation } from '@/components/providers/i18n-provider';

export function PlansGrid({ plans, variant, onSelectPlan, checkoutLoading }: PlansGridProps) {
  const { t } = useTranslation();
  
  if (plans.length === 0) {
    return (
      <div className="text-center py-12">
        <div className={cn(
          "mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4",
          variant === 'subscription'
            ? "bg-blue-100 dark:bg-blue-900"
            : "bg-amber-100 dark:bg-amber-900"
        )}>
          {variant === 'subscription' ? (
            <Crown className={cn(
              "h-8 w-8",
              "text-blue-600 dark:text-blue-400"
            )} />
          ) : (
            <Zap className={cn(
              "h-8 w-8", 
              "text-amber-600 dark:text-amber-400"
            )} />
          )}
        </div>
        <h3 className="text-lg font-semibold mb-2">
          {variant === 'subscription' 
            ? t('billing.plans.upgrade.noSubscriptionPlans')
            : t('billing.plans.upgrade.noBoosterPlans')
          }
        </h3>
        <p className="text-muted-foreground">
          {variant === 'subscription' 
            ? t('billing.plans.upgrade.subscriptionPlansDescription')
            : t('billing.plans.upgrade.boosterPlansDescription')
          }
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          onSelect={onSelectPlan}
          variant={variant}
          isLoading={checkoutLoading === plan.id}
        />
      ))}
    </div>
  );
}