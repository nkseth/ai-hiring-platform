import { getCreditHistory, getCreditAnalytics } from '@/lib/actions/billing';
import { CreditAnalyticsCards } from '@/features/billing/components/credit-analytics-cards';
import { CreditTransactionTable } from '@/features/billing/components/credit-transaction-table';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Suspense } from 'react';

export default async function CreditTransactionListingPage() {
  // Default parameters for the initial load
  const historyParams = {
    limit: 50,
    offset: 0
  };

  const analyticsParams = {
    period: 'last_30_days' as const,
    groupBy: 'day' as const,
    includeComparisons: true,
    includeProjections: true
  };

  try {
    // Fetch both analytics and transaction history in parallel
    const [analyticsResponse, historyResponse] = await Promise.all([
      getCreditAnalytics(analyticsParams),
      getCreditHistory(historyParams)
    ]);


  
    const historyData = historyResponse && !historyResponse.error ? historyResponse : null;
    const totalTransactions = historyData?.data.total || 0;
    const transactions = historyData?.data.transactions || [];
    console.log('Credit Analytics Data:', historyData);
    return (
          <Suspense fallback={<DataTableSkeleton columnCount={6} rowCount={10} />}>
            <CreditTransactionTable 
              data={transactions} 
              totalItems={totalTransactions} 
            />
          </Suspense>
  
    );
  } catch (error) {
    // Handle error case
    return (
      <div className="space-y-6">
        {/* Error state for analytics */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Credit Analytics</h3>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">
                  Failed to load analytics data. Please try again later.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Error state for transaction history */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Transaction History</h3>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">
                  Failed to load transaction history. Please try again later.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }
}
