export interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  interval: string;
  features: string[];
  isPopular?: boolean;
  type: 'subscription' | 'booster';
  priceId?: string;
  productId?: string;
  statementDescriptor?: string;
}

export interface PlanCardProps {
  plan: Plan;
  onSelect: (plan: Plan) => void;
  variant: 'subscription' | 'booster';
  isLoading?: boolean;
}

export interface PlansGridProps {
  plans: Plan[];
  variant: 'subscription' | 'booster';
  onSelectPlan: (plan: Plan) => void;
  checkoutLoading?: string | null;
}

export interface UpgradeTabsProps {
  subscriptionPlans: Plan[];
  boosterPlans?: Plan[];
  loading: boolean;
  checkoutLoading?: string | null;
  onSelectPlan: (plan: Plan) => void;
}

export interface UpgradeToPremiumModalProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
}