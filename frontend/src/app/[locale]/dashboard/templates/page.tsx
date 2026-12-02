import PageContainer from "@/components/layout/page-container"
import { Heading } from "@/components/ui/heading"
import { Separator } from "@/components/ui/separator"
import { DataTableSkeleton } from "@/components/ui/table/data-table-skeleton"
import TemplatesListing from "@/features/templates/components/templates-listing"
import { CreateTemplateDialog } from "@/features/templates/components/create-template-dialog"
import { templatesCache } from "@/lib/searchparams"
import { Suspense } from "react"

export const metadata = {
  title: "Dashboard: Templates",
  description: "Manage offer letter templates",
}

type PageProps = {
  searchParams: Promise<any>
}

export default async function TemplatesPage(props: PageProps) {
  const searchParams = await props.searchParams
  // Allow nested RSCs to access the search params
  templatesCache.parse(searchParams)

  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-4">
        <div className="flex items-start justify-between">
          <Heading title="Templates" description="Manage offer letter templates" />
          <CreateTemplateDialog />
        </div>
        <Separator />
        <Suspense fallback={<DataTableSkeleton columnCount={5} rowCount={8} filterCount={1} />}>
          <TemplatesListing />
        </Suspense>
      </div>
    </PageContainer>
  )
}
