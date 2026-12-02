import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

export function AssessmentCreationSkeleton() {
  return (
    <div className="flex flex-1 flex-col h-[calc(100vh-4rem)]">
      {/* Fixed Header Section - compact */}
      <div className="flex-shrink-0 max-h-[40vh]">
        {/* Header section skeleton */}
        <div className="flex items-start justify-between py-2">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-24" /> {/* Back button */}
            </div>
            <div className="space-y-1">
              <Skeleton className="h-6 w-48" /> {/* Title */}
              <Skeleton className="h-4 w-80" /> {/* Description */}
            </div>
          </div>
        </div>
        
        <Separator className="my-2" />
        
        {/* Step indicator skeleton */}
        <div className="py-2">
          <div className="hidden md:flex items-center justify-center space-x-8">
            <Skeleton className="h-8 w-32" /> {/* Step 1 */}
            <Skeleton className="h-4 w-4" /> {/* Arrow */}
            <Skeleton className="h-8 w-32" /> {/* Step 2 */}
          </div>
          <div className="md:hidden">
            <Skeleton className="h-5 w-full mb-2" /> {/* Progress text */}
            <Skeleton className="h-2 w-full" /> {/* Progress bar */}
          </div>
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto min-h-0 py-4">
        <div className="space-y-6 pb-6 px-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Form fields skeleton */}
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-24" /> {/* Label */}
                <Skeleton className="h-10 w-full" /> {/* Input */}
              </div>
            ))}
          </div>
          
          {/* Additional content skeleton */}
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" /> {/* Textarea or large input */}
            <div className="flex gap-4">
              <Skeleton className="h-6 w-6" /> {/* Checkbox */}
              <Skeleton className="h-4 w-48" /> {/* Checkbox label */}
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Navigation Footer - with proper spacing */}
      <div className="flex-shrink-0 border-t bg-background/95">
        <div className="p-6 pb-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <Skeleton className="h-9 w-24" /> {/* Previous button */}
            <Skeleton className="h-9 w-32" /> {/* Save/Action button */}
            <Skeleton className="h-9 w-24" /> {/* Next button */}
          </div>
        </div>
      </div>
    </div>
  );
}