"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { 
  CreditCard,
  DollarSign,
  TrendingUp,
  Calendar,
  Clock,
  Zap,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react'

interface BillingSummaryProps {
  subscription?: any
  credits?: any
  className?: string
}

export function BillingSummary({ subscription, credits, className }: BillingSummaryProps) {
  const subscriptionData = subscription?.data || subscription
  const creditsData = credits?.data || credits

  // Calculate subscription status
  const isSubscriptionActive = subscriptionData?.status === 'ACTIVE'
  const subscriptionPlan = subscriptionData?.planName || subscriptionData?.plan?.name || 'Free'
  const subscriptionPrice = subscriptionData?.price || subscriptionData?.plan?.price || 0
  const billingCycle = subscriptionData?.billingCycle || subscriptionData?.plan?.billingCycle || 'monthly'
  const nextBillingDate = subscriptionData?.nextBillingDate || subscriptionData?.currentPeriodEnd
  
  // Calculate credits info
  const availableCredits = creditsData?.available || creditsData?.balance || 0
  const totalCredits = creditsData?.total || creditsData?.limit || 1000
  const usedCredits = totalCredits - availableCredits
  const creditsUsagePercentage = (usedCredits / totalCredits) * 100

  // Calculate days until next billing
  const daysUntilBilling = nextBillingDate 
    ? Math.ceil((new Date(nextBillingDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : 0

  return (
    <div className={`grid gap-6 md:grid-cols-2 lg:grid-cols-3 ${className}`}>
      {/* Subscription Status Card */}
      <Card className="relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-full -translate-y-16 translate-x-16" />
        <CardHeader className="relative">
          <CardTitle className="flex items-center justify-between text-lg">
            <span>Current Plan</span>
            <CreditCard className="h-5 w-5 text-muted-foreground" />
          </CardTitle>
          <CardDescription>Your subscription details</CardDescription>
        </CardHeader>
        <CardContent className="relative space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">{subscriptionPlan}</span>
              <Badge variant={isSubscriptionActive ? "default" : "secondary"}>
                {isSubscriptionActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="flex items-center text-sm text-muted-foreground">
              <DollarSign className="h-4 w-4 mr-1" />
              ${subscriptionPrice}/{billingCycle}
            </div>
          </div>
          
          {nextBillingDate && (
            <div className="pt-3 border-t">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Next billing</span>
                <div className="flex items-center">
                  <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                  <span>{daysUntilBilling} days</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Credits Usage Card */}
      <Card className="relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-full -translate-y-16 translate-x-16" />
        <CardHeader className="relative">
          <CardTitle className="flex items-center justify-between text-lg">
            <span>Credits</span>
            <Zap className="h-5 w-5 text-muted-foreground" />
          </CardTitle>
          <CardDescription>Your available credits</CardDescription>
        </CardHeader>
        <CardContent className="relative space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">{availableCredits.toLocaleString()}</span>
              <Badge variant="outline">
                {creditsUsagePercentage.toFixed(0)}% used
              </Badge>
            </div>
            <Progress value={creditsUsagePercentage} className="h-2" />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{usedCredits.toLocaleString()} used</span>
              <span>{totalCredits.toLocaleString()} total</span>
            </div>
          </div>
          
          <div className="pt-3 border-t">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Status</span>
              <div className="flex items-center">
                {availableCredits > 100 ? (
                  <>
                    <CheckCircle className="h-4 w-4 mr-1 text-green-500" />
                    <span className="text-green-600">Healthy</span>
                  </>
                ) : availableCredits > 20 ? (
                  <>
                    <AlertTriangle className="h-4 w-4 mr-1 text-yellow-500" />
                    <span className="text-yellow-600">Low</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4 mr-1 text-red-500" />
                    <span className="text-red-600">Critical</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions Card */}
      <Card className="relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-500/10 to-red-500/10 rounded-full -translate-y-16 translate-x-16" />
        <CardHeader className="relative">
          <CardTitle className="flex items-center justify-between text-lg">
            <span>Quick Actions</span>
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
          </CardTitle>
          <CardDescription>Manage your billing</CardDescription>
        </CardHeader>
        <CardContent className="relative space-y-3">
          <Button className="w-full" size="sm">
            <DollarSign className="h-4 w-4 mr-2" />
            Buy Credits
          </Button>
          <Button variant="outline" className="w-full" size="sm">
            <CreditCard className="h-4 w-4 mr-2" />
            Upgrade Plan
          </Button>
          <Button variant="outline" className="w-full" size="sm">
            <Clock className="h-4 w-4 mr-2" />
            View Usage
          </Button>
          
          <div className="pt-3 border-t">
            <div className="flex items-center text-xs text-muted-foreground">
              <Info className="h-3 w-3 mr-1" />
              <span>Need help? Contact support</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
