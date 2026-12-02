import PageContainer from "@/components/layout/page-container"
import { Heading } from "@/components/ui/heading"
import { Separator } from "@/components/ui/separator"
import { DataTableSkeleton } from "@/components/ui/table/data-table-skeleton"
import { Card, CardHeader } from "@/components/ui/card"
import { BillingOverview } from "@/features/billing/components/billing-overview"
import { TransactionHistory } from "@/features/billing/components/transaction-history"
import { Suspense } from "react"

export const metadata = {
  title: "Dashboard: Billing",
  description: "Manage your subscription and billing",
}

export default async function BillingPage() {
  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-4">
        <div className="flex items-start justify-between">
          <Heading title="Billing & Subscription" description="Manage your subscription, usage, and billing details" />
        </div>
        <Separator />
        
        <Suspense fallback={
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
        }>
          <BillingOverview />
        </Suspense>

        <Suspense fallback={<DataTableSkeleton columnCount={6} rowCount={8} filterCount={3} />}>
          <TransactionHistory />
        </Suspense>
      </div>
    </PageContainer>
  )
}