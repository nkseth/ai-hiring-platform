'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getBillingAccounts } from "@/lib/actions/billing"
import { columns } from "./billing-table/columns"
import { BillingAccountsTable } from "./billing-table"
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function BillingAccountsListing() {
  const searchParams = useSearchParams();
  const [data, setData] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);

  // Get search params directly from URL
  const page = Number(searchParams.get("page")) || 1;
  const search = searchParams.get("search") || "";
  const pageLimit = Number(searchParams.get("perPage")) || 10;
  const isActive = searchParams.get("isActive");
  const orderBy = searchParams.get("sortBy");
  const orderDirection = searchParams.get("sortOrder");

  useEffect(() => {
    const loadBillingAccounts = async () => {
      try {
        setLoading(true);
        
        const filters = {
          ...(search && { search }),
          ...(isActive && { isActive: isActive === 'true' }),
          ...(orderBy && { orderBy }),
          ...(orderDirection && { orderDirection }),
          limit: pageLimit,
          skip: page ? (page - 1) * pageLimit : 0,
        };

        const result = await getBillingAccounts(filters);
        setData(result.data || []);
        setTotalItems(result.pagination.total);
      } catch (error) {
        toast.error('Failed to load billing accounts');
      } finally {
        setLoading(false);
      }
    };

    loadBillingAccounts();
  }, [page, search, pageLimit, isActive, orderBy, orderDirection]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading billing accounts...</span>
      </div>
    );
  }

  return <BillingAccountsTable data={data} totalItems={totalItems} columns={columns} />
}
