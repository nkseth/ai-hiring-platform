import { Heading } from "@/components/ui/heading"
import { Separator } from "@/components/ui/separator"
import { PageSkeleton } from "@/features/(public)/jobs/components/job-listing/page-skeleton"
import { NewPublicJobsListing } from "@/features/(public)/jobs/components/new-public-job-listing"

import { publicJobsCache } from "@/lib/searchparams"
import { Suspense } from "react"

export const metadata = {
  title: "Available Jobs",
  description: "Browse and apply for available job positions with our modern responsive interface",
}

type PageProps = {
  searchParams: Promise<any>
}

export default async function PublicJobsPage(props: PageProps) {
  const searchParams = await props.searchParams

  // Allow nested RSCs to access the search params
  publicJobsCache.parse(searchParams)

  return (
    <div className='flex flex-col space-y-6 w-full max-w-full overflow-x-hidden'>
      {/* Header */}
      <div className='flex items-start justify-between'>
        <Heading 
          title="Job Opportunities" 
          description="Experience our modern, responsive job listing interface with advanced features"
        />
      </div>

      <Separator />

      <div className="w-full">
        <Suspense fallback={<PageSkeleton />}>
          <NewPublicJobsListing />
        </Suspense>
      </div>
    </div>
  )
}
