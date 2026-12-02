# Responsive Job Listing System

A modern, responsive job listing interface that replaces the traditional DataTable approach with a more user-friendly design.

## Features

### 🎨 **Responsive Design**
- **Grid View**: Card-based layout optimized for browsing
- **List View**: Detailed list format for information-dense viewing
- **Mobile First**: Fully responsive across all device sizes
- **Smooth Transitions**: Elegant animations and hover effects

### 🔍 **Advanced Search & Filtering**
- **Real-time Search**: Debounced search across job titles, companies, and keywords
- **Multiple Filters**: Location, job type, category, and status filtering
- **Filter Sheet**: Slide-out panel for advanced filtering options
- **Active Filter Display**: Visual badges showing applied filters with easy removal
- **Clear All**: One-click filter reset functionality

### 📄 **Server-side Features**
- **Server-side Pagination**: Efficient data loading with configurable page sizes
- **URL State Management**: All filters and pagination state reflected in URL for sharing
- **Optimistic Loading**: Smooth transitions with loading states
- **Error Handling**: Graceful error handling with user feedback

### 🎯 **Enhanced User Experience**
- **View Toggle**: Seamless switching between grid and list views
- **Loading Skeletons**: Custom loading states that match the actual content
- **Keyboard Navigation**: Accessible keyboard navigation support
- **Touch Friendly**: Optimized for touch interactions on mobile devices

## Components

### Core Components

#### `ResponsiveJobListing`
Main container component that orchestrates the entire job listing experience.

```tsx
<ResponsiveJobListing 
  data={jobs} 
  totalItems={totalCount} 
  onRefresh={() => refreshData()} 
/>
```

#### `JobCard`
Individual job card for grid view with rich visual hierarchy.

#### `JobListItem`
Detailed job item for list view with comprehensive information display.

#### `FilterSheet`
Advanced filtering interface with categorized filter options.

#### `ResponsiveJobsSkeleton`
Loading skeleton that adapts to the current view mode.

### Integration Components

#### `NewPublicJobsListing`
Server component that fetches data and renders the responsive listing.

```tsx
// Usage in page components
<NewPublicJobsListing searchParams={searchParams} />
```

## Usage

### Basic Implementation

```tsx
import { NewPublicJobsListing } from "@/features/(public)/jobs/components/new-public-job-listing"

export default function JobsPage({ searchParams }) {
  return (
    <div>
      <h1>Available Jobs</h1>
      <NewPublicJobsListing searchParams={searchParams} />
    </div>
  )
}
```

### With Custom Loading State

```tsx
import { ResponsiveJobsSkeleton } from "@/features/(public)/jobs/components/responsive-job-listing/skeleton"
import { Suspense } from "react"

export default function JobsPage({ searchParams }) {
  return (
    <Suspense fallback={<ResponsiveJobsSkeleton viewMode="grid" itemCount={12} />}>
      <NewPublicJobsListing searchParams={searchParams} />
    </Suspense>
  )
}
```

## URL Parameters

The system supports the following URL parameters for state management:

- `page` - Current page number (default: 1)
- `pageSize` - Items per page (default: 12, options: 6, 12, 24, 48)
- `search` - Search query string
- `location` - Location filter
- `jobType` - Job type filter (Full-time, Part-time, Contract, etc.)
- `jobCategory` - Job category filter (Technology, Marketing, etc.)
- `status` - Job status filter (active, draft, closed, paused)

### Example URLs

```
/public/jobs/demo?page=2&pageSize=24&search=developer&location=Remote&jobType=Full-time
```

## File Structure

```
src/features/(public)/jobs/components/
├── responsive-job-listing/
│   ├── index.tsx              # Main ResponsiveJobListing component
│   ├── job-card.tsx           # Grid view job card
│   ├── job-list-item.tsx      # List view job item
│   ├── filter-sheet.tsx       # Advanced filtering interface
│   └── skeleton.tsx           # Loading skeleton component
├── new-public-job-listing.tsx # Server component wrapper
└── public-job-listing.tsx     # Original DataTable implementation
```

## Comparison with DataTable

| Feature | DataTable | Responsive System |
|---------|-----------|-------------------|
| **Mobile Experience** | Poor | Excellent |
| **Visual Appeal** | Basic | Rich & Modern |
| **Filtering** | Limited | Advanced |
| **Loading States** | Generic | Custom |
| **View Options** | Table only | Grid & List |
| **Touch Interaction** | Limited | Optimized |
| **Accessibility** | Basic | Enhanced |
| **Performance** | Good | Excellent |

## Customization

### Styling
The system uses Tailwind CSS with shadcn/ui components. Customize by:

1. Modifying the component classes
2. Updating the theme configuration
3. Adding custom CSS variables

### Filtering Options
Update filter options in `filter-sheet.tsx`:

```tsx
const JOB_TYPES = [
  "Full-time",
  "Part-time", 
  "Contract",
  // Add more types
]
```

### Page Size Options
Modify in the main component:

```tsx
const ITEMS_PER_PAGE_OPTIONS = [6, 12, 24, 48]
```

## Demo

Visit `/public/jobs/demo` to see the responsive job listing in action with all features enabled.

To compare with the original DataTable implementation, visit `/public/jobs` or `/public/jobs?view=new` to toggle between implementations.

## Performance Considerations

- **Server-side Rendering**: All data fetching happens server-side
- **Optimized Bundle**: Components are tree-shakeable and lazy-loaded where possible
- **Efficient Re-renders**: Optimized state management prevents unnecessary re-renders
- **Image Optimization**: Uses Next.js Image component for optimal loading

## Browser Support

- Chrome/Edge 88+
- Firefox 85+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Accessibility

- WCAG 2.1 AA compliant
- Screen reader optimized
- Keyboard navigation support
- High contrast mode compatible
- Focus management
