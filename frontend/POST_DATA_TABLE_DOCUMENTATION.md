# POST Data Table - Documentation

## Overview

A new data table system optimized for POST-based API requests with global search and filter dialog functionality. Unlike the traditional URL parameter-based filtering, this system stores all filter state in localStorage and cookies, sending filters via POST request body.

## Key Features

- ✅ **POST-based filtering** - All filters sent in request body, no URL parameter limits
- ✅ **Global search** - Unified search box that syncs with filter dialog
- ✅ **Filter dialog** - All active filters visible and manageable in one place
- ✅ **Persistent state** - Filters saved to localStorage and cookies
- ✅ **SSR-compatible** - Server components read filters from cookies
- ✅ **Reusable** - Generic implementation works with any data type
- ✅ **No URL pollution** - Clean URLs without filter parameters

## Architecture

### Components

1. **`usePostDataTable` Hook** (`/src/hooks/use-post-data-table.ts`)
   - Manages table state (pagination, sorting, filters, search)
   - Debounces filter changes
   - Provides callbacks for state updates

2. **`PostDataTable` Component** (`/src/components/ui/table/post-data-table.tsx`)
   - Main table component
   - Handles data rendering
   - Accepts custom toolbar

3. **`PostTableToolbar` Component** (`/src/components/ui/table/post-table-toolbar.tsx`)
   - Global search input
   - Filter dialog trigger
   - Reset filters button
   - View options

4. **`PostTableFilterDialog` Component** (`/src/components/ui/table/post-table-filter-dialog.tsx`)
   - Modal dialog for filter management
   - Displays active filters
   - Supports multiple filter types (text, select, date, date-range, number)

## File Structure

```
src/
├── hooks/
│   └── use-post-data-table.ts         # Main hook for table state
├── components/ui/table/
│   ├── post-data-table.tsx            # Main table component
│   ├── post-table-toolbar.tsx         # Toolbar with search & filters
│   └── post-table-filter-dialog.tsx   # Filter dialog component
└── features/candidates/components/candidates-table/
    ├── index.tsx                       # Candidates table (NEW)
    └── index-old.tsx                   # Original table (backup)
```

## Usage Example

### Basic Implementation

```tsx
import { PostDataTable } from '@/components/ui/table/post-data-table';
import { PostTableToolbar } from '@/components/ui/table/post-table-toolbar';
import type { PostDataTableFilters } from '@/hooks/use-post-data-table';

// Define filter configuration
const FILTER_CONFIGS = [
  {
    id: 'status',
    label: 'Status',
    type: 'select' as const,
    options: [
      { label: 'Active', value: 'ACTIVE' },
      { label: 'Inactive', value: 'INACTIVE' }
    ]
  },
  {
    id: 'dateRange',
    label: 'Date Range',
    type: 'date-range' as const
  }
];

function MyTable({ data, totalItems, columns }) {
  const handleFiltersChange = (filters: PostDataTableFilters) => {
    // Save to localStorage/cookies
    localStorage.setItem('my-filters', JSON.stringify(filters));
    
    // Trigger data fetch
    router.refresh();
  };

  return (
    <PostDataTable
      columns={columns}
      data={data}
      totalItems={totalItems}
      defaultFilters={{ page: 1, pageSize: 10 }}
      onFiltersChange={handleFiltersChange}
      filterConfigs={FILTER_CONFIGS}
      toolbar={(props) => (
        <PostTableToolbar
          {...props}
          searchPlaceholder="Search..."
        />
      )}
    />
  );
}
```

### Server-Side Integration

```tsx
// Server Component
async function MyPage() {
  // Read filters from cookies
  const cookieStore = await cookies();
  const filtersCookie = cookieStore.get('my-filters');
  const filters = filtersCookie ? JSON.parse(filtersCookie.value) : {};
  
  // Call API with POST body
  const response = await fetch('/api/data/filter', {
    method: 'POST',
    body: JSON.stringify(filters)
  });
  
  const { data, total } = await response.json();
  
  return <MyTableClient data={data} totalItems={total} />;
}
```

## Filter Types

### Text Filter
```tsx
{
  id: 'name',
  label: 'Name',
  type: 'text',
  placeholder: 'Enter name...'
}
```

### Select Filter
```tsx
{
  id: 'status',
  label: 'Status',
  type: 'select',
  options: [
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' }
  ]
}
```

### Number Filter
```tsx
{
  id: 'age',
  label: 'Age',
  type: 'number',
  placeholder: 'Enter age...'
}
```

### Date Filter
```tsx
{
  id: 'createdAt',
  label: 'Created Date',
  type: 'date'
}
```

### Date Range Filter
```tsx
{
  id: 'dateRange',
  label: 'Date Range',
  type: 'date-range'
  // Creates two fields: dateRangeFrom and dateRangeTo
}
```

## PostDataTableFilters Type

```typescript
interface PostDataTableFilters {
  page: number;           // Current page (1-indexed)
  pageSize: number;       // Items per page
  search?: string;        // Global search query
  sortBy?: string;        // Column to sort by
  sortOrder?: 'asc' | 'desc';  // Sort direction
  [key: string]: any;     // Custom filter fields
}
```

## API Integration

### Request Format
```typescript
POST /api/candidates/filter
Content-Type: application/json

{
  "page": 1,
  "pageSize": 10,
  "search": "john",
  "sortBy": "createdAt",
  "sortOrder": "desc",
  "hiringStage": "SCREENING",
  "stageStatus": "IN_PROGRESS",
  "appliedDateFrom": "2024-01-01",
  "appliedDateTo": "2024-12-31"
}
```

### Response Format
```typescript
{
  "candidates": [...],  // Array of items
  "total": 150,         // Total count for pagination
  "page": 1,
  "pageSize": 10
}
```

## Candidates Table Example

The candidates table demonstrates full implementation:

```tsx
const CANDIDATE_FILTER_CONFIGS = [
  {
    id: 'hiringStage',
    label: 'Hiring Stage',
    type: 'select',
    options: [
      { label: 'Sourcing', value: 'SOURCING' },
      { label: 'Screening', value: 'SCREENING' },
      // ... more stages
    ]
  },
  {
    id: 'appliedDate',
    label: 'Applied Date',
    type: 'date-range'
  }
];
```

## State Flow

1. **User modifies filter** → Updates local state
2. **Filter change debounced** → After 300ms delay
3. **Saved to localStorage** → `candidates_filters:job_{jobId}`
4. **Saved to cookies** → `candidates_filters_{jobId}`
5. **Router refresh** → Triggers server component re-render
6. **Server reads cookies** → Gets latest filter state
7. **API called with POST** → All filters in request body
8. **Data returned** → Table updates with new data

## Differences from Original DataTable

| Feature | Original DataTable | POST DataTable |
|---------|-------------------|----------------|
| Filter storage | URL parameters | localStorage + cookies |
| API method | GET with query params | POST with body |
| Filter complexity | Limited by URL length | No limit |
| URL cleanliness | Polluted with params | Clean URLs |
| Global search | Separate from filters | Integrated in dialog |
| Filter visibility | Hidden in toolbar | All visible in dialog |
| State persistence | URL only | localStorage + cookies |

## Migration Guide

### From Original DataTable

1. Replace `useDataTable` with `usePostDataTable`
2. Replace `DataTable` with `PostDataTable`
3. Replace `DataTableToolbar` with `PostTableToolbar`
4. Define `filterConfigs` array
5. Implement `onFiltersChange` handler
6. Update server component to read from cookies
7. Update API to accept POST with body

### Example Migration

**Before:**
```tsx
const { table } = useDataTable({
  data,
  columns,
  pageCount
});

return (
  <DataTable table={table}>
    <DataTableToolbar table={table} />
  </DataTable>
);
```

**After:**
```tsx
const handleFiltersChange = (filters) => {
  localStorage.setItem('filters', JSON.stringify(filters));
  router.refresh();
};

return (
  <PostDataTable
    columns={columns}
    data={data}
    totalItems={total}
    onFiltersChange={handleFiltersChange}
    filterConfigs={FILTER_CONFIGS}
    toolbar={(props) => <PostTableToolbar {...props} />}
  />
);
```

## Benefits

1. **No URL Length Limits** - Complex filters won't break
2. **Better UX** - All filters visible in one dialog
3. **Cleaner URLs** - No filter parameters in URL
4. **Persistent State** - Filters saved across sessions
5. **SSR Compatible** - Works with Next.js server components
6. **Reusable** - One implementation for all tables
7. **Type Safe** - Full TypeScript support

## Performance

- **Debouncing**: 300ms delay prevents excessive API calls
- **localStorage**: < 1ms read/write
- **Cookie sync**: Automatic, no performance impact
- **POST body**: No URL parsing overhead

## Browser Compatibility

- ✅ Chrome, Firefox, Safari, Edge (all modern versions)
- ✅ Requires localStorage and cookie support
- ✅ JavaScript must be enabled

## Future Enhancements

- [ ] Add filter presets/saved filters
- [ ] Add bulk filter operations
- [ ] Add filter export/import
- [ ] Add filter history
- [ ] Add advanced query builder
- [ ] Add filter templates

## Troubleshooting

### Filters not persisting
- Check localStorage is enabled
- Verify cookies are allowed
- Check cookie expiry (default 1 day)

### Search not working
- Verify `onSearchChange` is provided
- Check debounce delay (default 300ms)
- Ensure API supports search parameter

### Type errors
- Ensure `@tanstack/react-table` is installed
- Check TypeScript version compatibility
- Verify column definitions match data type

## Related Files

- Original table: `src/hooks/use-data-table.ts` (unchanged)
- Candidates API: `src/lib/actions/candidate.ts`
- Filter sync: `src/features/candidates/components/candidate-filter-sync.tsx`
- Filter cache: `src/lib/filter-cache.ts` (for advanced caching)

## Summary

The POST data table system provides a modern, scalable solution for complex filtering requirements. It maintains backward compatibility with the original system while offering significant improvements in usability and functionality.
