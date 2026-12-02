import { Heading } from "@/components/ui/heading"
import { Separator } from "@/components/ui/separator"
import { questionnaireCache } from "@/lib/searchparams"
import PageContainer from "@/components/layout/page-container"
import QuestionnaireBankListing from "@/features/questionnaires/components/questionnaire-bank-listing"
import { DataTableSkeleton } from "@/components/ui/table/data-table-skeleton"
import { Suspense } from "react"
import { type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { CreateQuestionnaireDialog } from "@/features/questionnaires/components"

export const metadata = {
  title: "Questionnaires",
  description: "Manage your organization's question bank",
}

type PageProps = {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<any>
}

export default async function QuestionnairesPage(props: PageProps) {
  const params = await props.params
  const searchParams = await props.searchParams
  const dictionary = await getDictionary(params.locale)

  // Allow nested RSCs to access the search params
  questionnaireCache.parse(searchParams)

  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-4">
        <div className="flex items-start justify-between">
          <Heading 
            title={dictionary.questionnaire.title}
            description={dictionary.questionnaire.description}
          />
          <CreateQuestionnaireDialog />
        </div>
        <Separator />
        <Suspense fallback={<DataTableSkeleton columnCount={8} rowCount={10} />}>
          <QuestionnaireBankListing />
        </Suspense>
      </div>
    </PageContainer>
  )
}
