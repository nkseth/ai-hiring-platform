import { Heading } from "@/components/ui/heading"
import { Separator } from "@/components/ui/separator"
import { interviewCache } from "@/lib/searchparams"
import PageContainer from "@/components/layout/page-container"
import InterviewListingPage from "@/features/interview/components/interview-listing"
import { DataTableSkeleton } from "@/components/ui/table/data-table-skeleton"
import { Suspense } from "react"
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: "Interview Scheduled",
  description: "Manage all interviews",
}

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<any>
}

export default async function InterviewsPage(props: PageProps) {
  const [searchParams, params] = await Promise.all([props.searchParams, props.params]);
  const dictionary = await getDictionary(params.locale);

  // Allow nested RSCs to access the search params
  interviewCache.parse(searchParams)

  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-4">
        <div className="flex items-start justify-between">
          <Heading title={dictionary.interview.title} description={dictionary.interview.description} />

        </div>
        <Separator />
       <Suspense fallback={<DataTableSkeleton columnCount={8} rowCount={10} />}>
          <InterviewListingPage />
       </Suspense>
  
      </div>
    </PageContainer>
  )
}
