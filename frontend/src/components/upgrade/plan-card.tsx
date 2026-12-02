import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  Check,
  Crown,
  Star,
  Zap,
  Sparkles,
  Loader2
} from 'lucide-react';
import { PlanCardProps } from './types';
import { useTranslation } from '@/components/providers/i18n-provider';

export function PlanCard({ plan, onSelect, variant, isLoading = false }: PlanCardProps) {
  const { t } = useTranslation();
  const isSubscription = variant === 'subscription';
  const isBooster = variant === 'booster';
  
  const cardColors = isSubscription 
    ? {
        border: plan.isPopular ? 'border-blue-500' : 'border-border hover:border-blue-400/50',
        badge: 'bg-blue-500 text-white',
        icon: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400',
        button: 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700'
      }
    : {
        border: plan.isPopular ? 'border-amber-500' : 'border-border hover:border-amber-400/50',
        badge: 'bg-amber-500 text-white',
        icon: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400',
        button: 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700'
      };

  return (
    <Card 
      className={cn(
        'relative border-2 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 flex flex-col h-full w-full group',
        cardColors.border,
        plan.isPopular && 'scale-105 shadow-lg'
      )}
    >
      {plan.isPopular && (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-10">
          <Badge className={cn('px-4 py-1.5 text-sm font-medium shadow-lg', cardColors.badge)}>
            {isSubscription ? (
              <>
                <Star className="h-3.5 w-3.5 mr-1.5 fill-current" />
                {t('billing.plans.upgrade.mostPopular')}
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 mr-1.5 fill-current" />
                {t('billing.plans.upgrade.bestValue')}
              </>
            )}
          </Badge>
        </div>
      )}

      <CardHeader className="text-center pb-4 pt-8">
        <div className="flex items-center justify-center mb-4">
          <div className={cn(
            'p-4 rounded-full transition-transform group-hover:scale-110',
            plan.isPopular ? cardColors.icon : 'bg-muted text-muted-foreground'
          )}>
            {isSubscription ? (
              <Crown className="h-8 w-8" />
            ) : (
              <Zap className="h-8 w-8" />
            )}
          </div>
        </div>
        <CardTitle className="text-xl lg:text-2xl font-bold mb-2">{plan.name}</CardTitle>
        <p className="text-muted-foreground text-sm leading-relaxed px-2">{plan.description}</p>
      </CardHeader>

      <CardContent className="space-y-6 flex-1 flex flex-col">
        <div className="text-center">
          <div className="flex items-baseline justify-center gap-1 mb-2">
            <span className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent">
              ${plan.price}
            </span>
            <span className="text-muted-foreground text-lg">
              {isBooster ? '' : `/${plan.interval}`}
            </span>
          </div>
          {isBooster && (
            <p className="text-sm text-muted-foreground font-medium">{t('billing.plans.upgrade.oneTimePayment')}</p>
          )}
        </div>

        <div className="space-y-3 flex-1">
          {plan.features?.map((feature: string, index: number) => (
            <div key={index} className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <Check className="h-4 w-4 text-green-500" />
              </div>
              <span className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">{feature}</span>
            </div>
          ))}
        </div>

        <div className="pt-6 mt-auto">
          <Button
            onClick={() => onSelect(plan)}
            disabled={isLoading}
            className={cn(
              'w-full text-white border-0 shadow-lg hover:shadow-xl transition-all duration-200 h-12 text-base font-semibold',
              cardColors.button,
              isLoading && 'opacity-75 cursor-not-allowed'
            )}
            size="lg"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {t('billing.plans.upgrade.processing')}
              </>
            ) : (
              isSubscription ? t('billing.plans.upgrade.choosePlan') : t('billing.plans.upgrade.buyBooster')
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}