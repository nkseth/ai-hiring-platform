import { Heading } from "@/components/ui/heading"
import { Separator } from "@/components/ui/separator"
import { ScreeningCache } from "@/lib/searchparams"
import PageContainer from "@/components/layout/page-container"
import { DataTableSkeleton } from "@/components/ui/table/data-table-skeleton"
import { Suspense } from "react"
import ScreeningListingPage from "@/features/screenings/components/screening-listing"
import { getDictionary } from '@/i18n/get-dictionary'
import { type Locale } from '@/i18n/config'

export const metadata = {
  title: "Screening Scheduled",
  description: "Manage all screenings scheduled",
}

type PageProps = {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<any>
}

export default async function ScreeningsPage(props: PageProps) {
  const searchParams = await props.searchParams
  const params = await props.params
  const dictionary = await getDictionary(params.locale)

  // Allow nested RSCs to access the search params
  ScreeningCache.parse(searchParams)

  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-4">
        <div className="flex items-start justify-between">
          <Heading title={dictionary.screenings.title} description={dictionary.screenings.description} />
        </div>
        <Separator />
        <Suspense fallback={<DataTableSkeleton columnCount={8} rowCount={10} />}>
          <ScreeningListingPage />
        </Suspense>
      </div>
    </PageContainer>
  )
}
