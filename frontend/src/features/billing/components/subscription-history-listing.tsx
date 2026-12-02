import { getSubscriptionHistory } from '@/lib/actions/billing';
import { SubscriptionHistoryTable } from '@/features/billing/components/subscription-history-table';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Suspense } from 'react';

export default async function SubscriptionHistoryListingPage() {
  // Default parameters for the initial load
  const historyParams = {
    limit: 50,
    offset: 0,
    includeTransactions: false
  };

  try {
    // Fetch subscription history
    const historyResponse = await getSubscriptionHistory(historyParams);

    // Handle potential API errors or null responses
    const historyData = historyResponse && !historyResponse.error ? historyResponse : null;
    const totalSubscriptions = historyData?.data.pagination?.total || 0;
    const subscriptions = historyData?.data.subscriptions || [];

    return (
          <Suspense fallback={<DataTableSkeleton columnCount={7} rowCount={10} />}>
     
              <SubscriptionHistoryTable 
                data={subscriptions} 
                totalItems={totalSubscriptions} 
              />
         
          </Suspense>
   
    );
  } catch (error) {
    // Handle error case
    return (
      <div className="space-y-6">
        {/* Error state for subscription history */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Subscription History</h3>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">
                  Failed to load subscription history. Please try again later.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }
}
