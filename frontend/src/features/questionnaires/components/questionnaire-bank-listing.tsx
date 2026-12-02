import { questionnaireCache } from "@/lib/searchparams"

import { getQuestionnaires } from "@/lib/actions/questionare"
import { QuestionnaireBankTable } from "./questionnaire-bank-table"

export default async function QuestionnaireBankListing() {
  // Get search params from cache with error handling
  const page = questionnaireCache.get("page") || 1
  const search = questionnaireCache.get("search") || undefined
  const pageSize = questionnaireCache.get("pageSize") || 10
  const category = questionnaireCache.get("category") || undefined
  const isActive = questionnaireCache.get("isActive")
  const questionType = questionnaireCache.get("questionType") || undefined
  const sortBy = questionnaireCache.get("sortBy") || undefined
  const sortOrder = questionnaireCache.get("sortOrder") || undefined

  const filters = {
    page: Math.max(1, page),
    pageSize: Math.min(100, Math.max(1, pageSize)),
    search: search?.trim(),
    category,
    questionType,
    isActive: isActive ?? undefined,
    sortBy,
    sortOrder,
  }

  const data = await getQuestionnaires(filters)
  // Handle different response structures
  const totalQuestionnaires = data?.pagination?.total || 0
  const questionnaires = data?.data || []
  
  return (
    <QuestionnaireBankTable 
      data={questionnaires} 
      totalItems={totalQuestionnaires}
    />
  )
}
