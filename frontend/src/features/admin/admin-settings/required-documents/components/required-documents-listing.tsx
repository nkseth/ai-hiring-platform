import { RequiredDocumentsCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { getCountryDocuments } from '@/lib/actions/admin/required-document';
import { DocumentTable } from './required-documents-table';

export default async function DocumentListingPage() {
  try {
    // Get search params from cache with error handling
    const page = RequiredDocumentsCache.get('page') || 1;
    const search = RequiredDocumentsCache.get('search') || undefined;
    const pageLimit = RequiredDocumentsCache.get('pageSize') || 50;
    const country = RequiredDocumentsCache.get('country') || undefined;
    const isActive = RequiredDocumentsCache.get('isActive') || undefined;
    const sortBy = RequiredDocumentsCache.get('sortBy') || undefined;
    const sortOrder = RequiredDocumentsCache.get('sortOrder') || undefined;

    const filters = {
      page: Math.max(1, page),
      pageSize: Math.min(100, Math.max(1, pageLimit)),
      search: search?.trim(),
      country,
      isActive,
      sortBy,
      sortOrder
    };

    console.log('Filters being sent:', filters);

    const data = await getCountryDocuments(filters);

    // Handle API errors
    if (data.error) {
      throw new Error(data.error);
    }

    // Flatten documents for table display
    const documents = data.data.flatMap((country: any) =>
      country.documents.map((doc: any) => ({
        ...doc,
        countryName: country.countryCode // You might want to map this to actual country names
      }))
    );

    const totalDocuments = data.totalDocuments || 0;

    const pagination = data.pagination || {
      total: totalDocuments,
      page: filters.page,
      pageSize: filters.pageSize,
      totalPages: Math.ceil(totalDocuments / filters.pageSize)
    };

    return (
      <Suspense fallback={<DataTableSkeleton columnCount={8} rowCount={10} />}>
        <DocumentTable
          data={documents}
          totalItems={totalDocuments}
          pagination={pagination}
        />
      </Suspense>
    );
  } catch (error) {
    console.error('Error in DocumentListingPage:', error);
    return (
      <Alert variant='destructive'>
        <AlertTriangle className='h-4 w-4' />
        <AlertDescription>
          Failed to load documents. Please try refreshing the page.
        </AlertDescription>
      </Alert>
    );
  }
}
