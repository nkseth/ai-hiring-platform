import {
  Shield,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import type { VerificationStatusType, StatusConfig } from '../types';

// Translation function type
type TranslationFunction = (key: string) => string;

// Base status configuration without text
const baseStatusConfig: Record<VerificationStatusType, Omit<StatusConfig, 'title' | 'description'>> = {
  NOT_STARTED: {
    icon: AlertTriangle,
    color: 'text-slate-500',
    bgColor: 'bg-slate-50',
    borderColor: 'border-slate-200',
    badge: 'secondary'
  },
  PENDING: {
    icon: Shield,
    color: 'text-blue-500',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    badge: 'default'
  },
  UNDER_REVIEW: {
    icon: Clock,
    color: 'text-amber-500',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    badge: 'secondary'
  },
  APPROVED: {
    icon: CheckCircle,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    badge: 'default'
  },
  REJECTED: {
    icon: XCircle,
    color: 'text-red-500',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    badge: 'destructive'
  },
  RESUBMITTED: {
    icon: RefreshCw,
    color: 'text-orange-500',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    badge: 'secondary'
  }
};

// Fallback status config for backward compatibility
export const statusConfig: Record<VerificationStatusType, StatusConfig> = {
  NOT_STARTED: {
    ...baseStatusConfig.NOT_STARTED,
    title: 'Verification Not Started',
    description: 'Begin the verification process to secure your account.'
  },
  PENDING: {
    ...baseStatusConfig.PENDING,
    title: 'Verification Required',
    description: 'Please submit the required documents for verification.'
  },
  UNDER_REVIEW: {
    ...baseStatusConfig.UNDER_REVIEW,
    title: 'Verification Under Review',
    description: 'Your documents are being reviewed by our team.'
  },
  APPROVED: {
    ...baseStatusConfig.APPROVED,
    title: 'Organization Verified',
    description: 'Your organization has been successfully verified.'
  },
  REJECTED: {
    ...baseStatusConfig.REJECTED,
    title: 'Verification Rejected',
    description: 'Some documents were rejected. Please resubmit.'
  },
  RESUBMITTED: {
    ...baseStatusConfig.RESUBMITTED,
    title: 'Resubmission Under Review',
    description: 'Your resubmitted documents are under review.'
  }
};

// Get status info with translations
export const getStatusInfo = (status: VerificationStatusType, t?: TranslationFunction): StatusConfig => {
  const base = baseStatusConfig[status] || baseStatusConfig.NOT_STARTED;
  
  if (!t) {
    // Fallback to hardcoded strings if no translation function provided
    return statusConfig[status] || statusConfig.NOT_STARTED;
  }

  // Use translation keys
  const translationKey = status.toLowerCase().replace('_', '');
  
  return {
    ...base,
    title: t(`verification.status.${translationKey}.title`),
    description: t(`verification.status.${translationKey}.description`)
  };
};
