'use client'

import React from "react"
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent,
  CardAction,
  CardFooter 
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { IconCreditCard, IconCurrency, IconTrendingUp, IconClock } from "@tabler/icons-react"
import { getCurrentSubscription, getConsumptionStatus, getCreditBalance, getBillingOverview } from "@/lib/actions/billing"
import { useEffect, useState } from "react"
import { NoSubscriptionCard } from "./no-subscription-card"

interface SubscriptionData {
  id: string
  status: 'active' | 'inactive' | 'past_due' | 'canceled'
  plan: {
    name: string
    amount: number
    currency: string
    interval: string
  }
  current_period_end: string
  trial_end?: string
}

interface ConsumptionData {
  current_usage: {
    api_calls: number
    credits_used: number
    assessments_created: number
  }
  limits: {
    api_calls: number
    credits: number
    assessments: number
  }
  usage_percentage: {
    api_calls: number
    credits: number
    assessments: number
  }
}

interface CreditData {
  balance: number
  currency: string
  last_updated: string
}

interface OverviewData {
  total_spent: number
  currency: string
  subscription_cost: number
  credits_purchased: number
  period: {
    start_date: string
    end_date: string
  }
}

export function BillingOverview() {
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null)
  const [consumption, setConsumption] = useState<ConsumptionData | null>(null)
  const [credits, setCredits] = useState<CreditData | null>(null)
  const [overview, setOverview] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchBillingData() {
      try {
        setLoading(true)
        
        const [subscriptionRes, consumptionRes, creditsRes, overviewRes] = await Promise.all([
          getCurrentSubscription(),
          getConsumptionStatus(),
          getCreditBalance(),
          getBillingOverview()
        ])

        if (subscriptionRes?.error) {
          // Silent handling - subscription may not exist
        } else {
          setSubscription(subscriptionRes)
        }

        if (consumptionRes?.error) {
          // Silent handling - consumption data may not be available
        } else {
          setConsumption(consumptionRes)
        }

        if (creditsRes?.error) {
          // Silent handling - credits may not be available
        } else {
          setCredits(creditsRes)
        }

        if (overviewRes?.error) {
          // Silent handling - overview may not be available
        } else {
          setOverview(overviewRes)
        }

      } catch (err) {
        setError('Failed to load billing data')
      } finally {
        setLoading(false)
      }
    }

    fetchBillingData()
  }, [])

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-4 bg-muted rounded w-24" />
              <div className="h-8 bg-muted rounded w-16" />
            </CardHeader>
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">{error}</p>
        </CardContent>
      </Card>
    )
  }

  // If no active subscription, show upgrade card
  if (!subscription || subscription.status !== 'active') {
    return <NoSubscriptionCard />
  }

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase()
    }).format(amount / 100) // Assuming amounts are in cents
  }

  const getUsageTrend = (percentage: number) => {
    if (percentage > 80) return { icon: IconTrendingUp, color: 'text-red-500', variant: 'destructive' as const }
    if (percentage > 60) return { icon: IconTrendingUp, color: 'text-yellow-500', variant: 'outline' as const }
    return { icon: IconTrendingUp, color: 'text-green-500', variant: 'outline' as const }
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Subscription Status Card */}
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Current Plan</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {subscription.plan.name}
          </CardTitle>
          <CardAction>
            <Badge variant={subscription.status === 'active' ? 'default' : 'secondary'}>
              {subscription.status.replace('_', ' ')}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {formatCurrency(subscription.plan.amount, subscription.plan.currency)} / {subscription.plan.interval}
            <IconCreditCard className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Renews {new Date(subscription.current_period_end).toLocaleDateString()}
          </div>
        </CardFooter>
      </Card>

      {/* Total Spent Card */}
      {overview && (
        <Card className="@container/card">
          <CardHeader>
            <CardDescription>Total Spent This Period</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {formatCurrency(overview.total_spent, overview.currency)}
            </CardTitle>
            <CardAction>
              <Badge variant="outline">
                <IconCurrency />
                Current billing cycle
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1.5 text-sm">
            <div className="line-clamp-1 flex gap-2 font-medium">
              Subscription + Credits
            </div>
            <div className="text-muted-foreground">
              Period: {new Date(overview.period.start_date).toLocaleDateString()} - {new Date(overview.period.end_date).toLocaleDateString()}
            </div>
          </CardFooter>
        </Card>
      )}

      {/* Credit Balance Card */}
      {credits && (
        <Card className="@container/card">
          <CardHeader>
            <CardDescription>Credit Balance</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {credits.balance.toLocaleString()}
            </CardTitle>
            <CardAction>
              <Badge variant="outline">
                <IconClock />
                Available
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1.5 text-sm">
            <div className="line-clamp-1 flex gap-2 font-medium">
              Credits remaining
            </div>
            <div className="text-muted-foreground">
              Last updated {new Date(credits.last_updated).toLocaleDateString()}
            </div>
          </CardFooter>
        </Card>
      )}

      {/* Usage Summary Card */}
      {consumption && (
        <Card className="@container/card">
          <CardHeader>
            <CardDescription>API Usage</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {consumption.usage_percentage.api_calls.toFixed(1)}%
            </CardTitle>
            <CardAction>
              <Badge variant={getUsageTrend(consumption.usage_percentage.api_calls).variant}>
                {React.createElement(getUsageTrend(consumption.usage_percentage.api_calls).icon, { className: "size-4" })}
                {consumption.usage_percentage.api_calls > 50 ? 'High' : 'Normal'}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1.5 text-sm">
            <div className="line-clamp-1 flex gap-2 font-medium">
              {consumption.current_usage.api_calls.toLocaleString()} / {consumption.limits.api_calls.toLocaleString()} calls
            </div>
            <div className="text-muted-foreground">
              Current billing period usage
            </div>
          </CardFooter>
        </Card>
      )}
    </div>
  )
}