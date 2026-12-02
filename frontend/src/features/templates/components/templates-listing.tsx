import { getTemplates } from "@/lib/actions/template"
import { templatesCache } from "@/lib/searchparams"
import { TemplatesTable } from "./templates-table"
import { columns } from "./templates-table/columns"

export default async function TemplatesListing() {
  // Get search params from cache
  const page = templatesCache.get("page")
  const pageSize = templatesCache.get("pageSize")
  const search = templatesCache.get("search")
  const sortBy = templatesCache.get("sortBy")
  const sortOrder = templatesCache.get("sortOrder")

  // Fetch data with filters
  const filters = {
    page,
    pageSize,
    search,
    sortBy,
    sortOrder,
  }

  const data = await getTemplates(filters)

  const totalItems = data.pagination?.total || 0
  const templates = data.data || []

  return <TemplatesTable data={templates} totalItems={totalItems} columns={columns} />
}
