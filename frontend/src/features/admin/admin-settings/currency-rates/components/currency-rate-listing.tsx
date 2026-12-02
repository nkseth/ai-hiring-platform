import { getCurrencyRates } from '@/lib/actions/admin/admin';
import { currencyRatesCache } from '@/lib/searchparams';
import { columns } from './currency-rates-table/columns';
import { CurrencyRatesTable } from './currency-rates-table';

export default async function CurrencyRatesListing() {
  // Get search params from cache
  const search = currencyRatesCache.get('search') ?? undefined;
  const currency = currencyRatesCache.get('currency') ?? undefined;
  const isActive = currencyRatesCache.get('isActive') ?? undefined;

  // Fetch data with filters
  const resp = await getCurrencyRates(search, currency, isActive);

  // For APIs without pagination, we'll just use the array length

  return (
    <CurrencyRatesTable
      data={resp.data || []}
      totalItems={resp.totalItems || 0}
      columns={columns}
    />
  );
}
