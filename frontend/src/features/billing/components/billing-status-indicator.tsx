"use client"

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Info
} from 'lucide-react'

interface BillingStatus {
  type: 'healthy' | 'warning' | 'critical' | 'expired'
  title: string
  description: string
  action?: string
}

interface BillingStatusIndicatorProps {
  subscription?: any
  credits?: any
  className?: string
}

export function BillingStatusIndicator({ subscription, credits, className }: BillingStatusIndicatorProps) {
  const availableCredits = credits?.data?.available || credits?.available || 0
  const subscriptionStatus = subscription?.data?.status || subscription?.status
  const nextBillingDate = subscription?.data?.nextBillingDate || subscription?.nextBillingDate
  
  // Determine billing status
  const getBillingStatus = (): BillingStatus => {
    // Check if subscription is expired or inactive
    if (subscriptionStatus === 'EXPIRED' || subscriptionStatus === 'CANCELED') {
      return {
        type: 'expired',
        title: 'Subscription Inactive',
        description: 'Your subscription has ended. Reactivate to continue using services.',
        action: 'Reactivate Plan'
      }
    }
    
    // Check critical credit levels
    if (availableCredits <= 10) {
      return {
        type: 'critical',
        title: 'Critical Credit Level',
        description: 'You have very low credits remaining. Add credits to avoid service interruption.',
        action: 'Add Credits'
      }
    }
    
    // Check billing date approaching
    if (nextBillingDate) {
      const daysUntilBilling = Math.ceil((new Date(nextBillingDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      if (daysUntilBilling <= 3) {
        return {
          type: 'warning',
          title: 'Billing Due Soon',
          description: `Your next billing cycle starts in ${daysUntilBilling} day${daysUntilBilling === 1 ? '' : 's'}.`,
          action: 'View Details'
        }
      }
    }
    
    // Check low credit warning
    if (availableCredits <= 100) {
      return {
        type: 'warning',
        title: 'Low Credit Balance',
        description: 'Consider adding more credits to ensure uninterrupted service.',
        action: 'Add Credits'
      }
    }
    
    // All good
    return {
      type: 'healthy',
      title: 'Everything Looks Good',
      description: 'Your billing and credits are in good standing.',
    }
  }

  const status = getBillingStatus()
  
  const getStatusIcon = (type: string) => {
    switch (type) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      case 'critical':
        return <AlertTriangle className="h-5 w-5 text-red-500" />
      case 'expired':
        return <Clock className="h-5 w-5 text-red-500" />
      default:
        return <Info className="h-5 w-5 text-blue-500" />
    }
  }

  const getStatusColor = (type: string) => {
    switch (type) {
      case 'healthy':
        return 'border-green-200 bg-green-50'
      case 'warning':
        return 'border-yellow-200 bg-yellow-50'
      case 'critical':
      case 'expired':
        return 'border-red-200 bg-red-50'
      default:
        return 'border-blue-200 bg-blue-50'
    }
  }

  if (status.type === 'healthy') {
    return null // Don't show anything when everything is fine
  }

  return (
    <Card className={`${getStatusColor(status.type)} ${className}`}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3">
            {getStatusIcon(status.type)}
            <div>
              <h3 className="font-semibold text-sm">{status.title}</h3>
              <p className="text-sm text-muted-foreground mt-1">{status.description}</p>
            </div>
          </div>
          {status.action && (
            <Button size="sm" variant={status.type === 'critical' || status.type === 'expired' ? 'default' : 'outline'}>
              {status.action}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
