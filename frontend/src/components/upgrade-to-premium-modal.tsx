'use client';

import React, { useEffect, useState } from 'react';
import { getStripePlans, createCheckoutSession } from '@/lib/actions/billing';
import { toast } from 'sonner';
import { UpgradeModalHeader } from './upgrade/upgrade-modal-header';
import { UpgradeTabs } from './upgrade/upgrade-tabs';
import type { Plan, UpgradeToPremiumModalProps } from './upgrade/types';
import { useTranslation } from '@/components/providers/i18n-provider';

export default function UpgradeToPremiumModal({ open, onOpenChange }: UpgradeToPremiumModalProps) {
  const [subscriptionPlans, setSubscriptionPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    if (open) {
      fetchPlans();
    }
  }, [open]);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const response = await getStripePlans();
      
      if (!response?.error && response?.data?.plans) {
        const transformedPlans = response.data.plans.map((product: any) => {
          const defaultPrice = product.default_price;
          const features = product.marketing_features?.map((feature: any) => feature.name) || [];
          const productType = product.metadata?.type || 'subscription';
          
          return {
            id: product.id,
            name: product.name || 'Unnamed Plan',
            description: product.description || '',
            price: defaultPrice?.unit_amount ? defaultPrice.unit_amount / 100 : 0,
            currency: defaultPrice?.currency || 'usd',
            interval: defaultPrice?.recurring?.interval || (defaultPrice?.type === 'one_time' ? 'one-time' : 'month'),
            features: features,
            isPopular: false, // You can add logic to determine popular plans
            type: productType as 'subscription' | 'booster',
            priceId: defaultPrice?.id || '',
            statementDescriptor: product.statement_descriptor || '',
            productId: product.id
          };
        });

        const subscriptions = transformedPlans.filter((plan: Plan) =>
          plan.statementDescriptor === 'hireflow-subscription'
        );

        setSubscriptionPlans(subscriptions);
      } else {
        toast.error(t('billing.plans.messages.failedToLoadPlans'));
      }
    } catch (error) {
      toast.error(t('billing.plans.messages.failedToLoadPlans'));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = async (plan: Plan) => {
    if (!plan.priceId) {
      toast.error(t('billing.plans.messages.invalidPlanSelection'));
      return;
    }

    try {
      setCheckoutLoading(plan.id);
      
      // Get current URL for success/cancel redirects
      const baseUrl = window.location.origin;
      const successUrl = `${baseUrl}/payment/success?planId=${plan.id}&session_id={CHECKOUT_SESSION_ID}`;
      const cancelUrl = `${baseUrl}/payment/cancelled`;
      
      // Determine checkout mode based on plan type
      const mode = 'subscription' as 'payment' | 'subscription';
      
      const sessionData = {
        priceId: plan.priceId,
        successUrl,
        cancelUrl,
        mode,
        quantity: 1,
        metadata: {
          planName: plan.name,
          planType: plan.type,
          productId: plan.productId || ''
        }
      };

      const checkoutSession = await createCheckoutSession(sessionData);
      
      if (checkoutSession?.data?.url) {
        // Redirect to Stripe Checkout
        window.location.href = checkoutSession.data.url;
      } else {
        toast.error(t('billing.plans.messages.failedToCreateCheckout'));
      }
    } catch (error: any) {
      toast.error(error.message || t('billing.plans.messages.checkoutProcessFailed'));
    } finally {
      setCheckoutLoading(null);
    }
  };

  return (
    <UpgradeModalHeader open={open} onOpenChange={onOpenChange}>
      <UpgradeTabs
        subscriptionPlans={subscriptionPlans}
        loading={loading}
        checkoutLoading={checkoutLoading}
        onSelectPlan={handleSelectPlan}
      />
    </UpgradeModalHeader>
  );
}