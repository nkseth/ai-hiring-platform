"use client"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/ui/table/data-table-column-header"
import type { ColumnDef } from "@tanstack/react-table"
import { Calendar, Hash } from 'lucide-react'

import { Questionnaire } from "@/types/questionnaire"
import { QuestionnaireActionCell } from "../questionnaire-table/action-cell"
import { QuestionCell } from "../questionnaire-table/question-cell"

// Question categories
const QUESTION_CATEGORIES = [
  { value: "TECHNICAL_SKILLS", name: "Technical Skills" },
  { value: "EXPERIENCE", name: "Experience" },
  { value: "EDUCATION", name: "Education" },
  { value: "SOFT_SKILLS", name: "Soft Skills" },
  { value: "WORK_AUTHORIZATION", name: "Work Authorization" },
  { value: "AVAILABILITY", name: "Availability" },
  { value: "COMPENSATION", name: "Compensation" },
  { value: "CULTURAL_FIT", name: "Cultural Fit" },
  { value: "OTHER", name: "Other" }
] as const

// Static filter options for question type
export const QUESTION_TYPES = [
  { id: "TEXT", name: "Text" },
  { id: "NUMBER", name: "Number" },
  { id: "BOOLEAN", name: "Yes/No" },
  { id: "DATE", name: "Date" },
  { id: "SINGLE_CHOICE", name: "Single Choice" },
  { id: "MULTIPLE_CHOICE", name: "Multiple Choice" },
]

// Helper function to get question type badge variant
const getQuestionTypeBadgeVariant = (type: string) => {
  switch (type) {
    case "TEXT":
      return "default" as const
    case "NUMBER":
      return "secondary" as const
    case "BOOLEAN":
      return "outline" as const
    case "DATE":
      return "outline" as const
    case "SINGLE_CHOICE":
      return "default" as const
    case "MULTIPLE_CHOICE":
      return "secondary" as const
    default:
      return "outline" as const
  }
}

// Helper function to format date
const formatDate = (dateString: string | Date) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

// Helper function to get category display name
const getCategoryName = (value: string) => {
  return QUESTION_CATEGORIES.find(cat => cat.value === value)?.name || value
}

export const createQuestionnaireBankColumns = (): ColumnDef<Questionnaire>[] => {
  // Convert static options to filter format
  const questionTypeFilterOptions = QUESTION_TYPES.map((type) => ({
    label: type.name,
    value: type.id,
  }))

  const activeStatusFilterOptions = [
    { label: "Active", value: "true" },
    { label: "Inactive", value: "false" },
  ]

  const categoryFilterOptions = QUESTION_CATEGORIES.map((cat) => ({
    label: cat.name,
    value: cat.value,
  }))

  return [
    {
      id: "question",
      accessorFn: (row) => row.question,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Question" />,
      cell: ({ row }) => {
        return <QuestionCell questionnaire={row.original} />
      },
      enableSorting: false,
      enableColumnFilter: false,
    },
    {
      id: "questionType",
      accessorFn: (row) => row.questionType,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Type" />,
      cell: ({ row }) => {
        const type = row.original.questionType
        const variant = getQuestionTypeBadgeVariant(type)
        const typeName = QUESTION_TYPES.find(t => t.id === type)?.name || type
        return <Badge variant={variant}>{typeName}</Badge>
      },
      enableColumnFilter: true,
      filterFn: (row, id, value) => {
        const rowValue = row.getValue(id) as string
        return value.includes(rowValue)
      },
      meta: {
        label: "Question Type",
        variant: "select",
        options: questionTypeFilterOptions,
      },
    },
    {
      id: "category",
      accessorFn: (row) => row.category,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Category" />,
      cell: ({ row }) => {
        const category = row.original.category
        return category ? (
          <Badge variant="outline" className="max-w-[150px] truncate">
            {getCategoryName(category)}
          </Badge>
        ) : (
          <span className="text-muted-foreground text-sm">Uncategorized</span>
        )
      },
      enableColumnFilter: true,
      filterFn: (row, id, value) => {
        const rowValue = row.getValue(id) as string
        return value.includes(rowValue)
      },
      meta: {
        label: "Category",
        variant: "select",
        options: categoryFilterOptions,
      },
      enableSorting: false,
    },
    {
      id: "weightage",
      accessorFn: (row) => row.weightage,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Weightage" />,
      cell: ({ row }) => {
        const weightage = row.original.weightage
        return (
          <div className="flex items-center gap-2">
            <Hash className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{weightage ?? 1}</span>
          </div>
        )
      },
      enableSorting: true,
      enableColumnFilter: false,
    },
    {
      id: "usage",
      accessorFn: (row) => row._count?.jobLinks || 0,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Jobs Using" />,
      cell: ({ row }) => {
        const count = row.getValue("usage") as number
        return (
          <Badge variant={count > 0 ? "default" : "outline"}>
            {count} {count === 1 ? 'job' : 'jobs'}
          </Badge>
        )
      },
      enableSorting: false,
      enableColumnFilter: false,
    },
    {
      id: "responses",
      accessorFn: (row) => row._count?.responses || 0,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Responses" />,
      cell: ({ row }) => {
        const count = row.getValue("responses") as number
        return (
          <span className="text-sm text-muted-foreground">
            {count} {count === 1 ? 'response' : 'responses'}
          </span>
        )
      },
      enableSorting: false,
      enableColumnFilter: false,
    },
    {
      id: "isActive",
      accessorFn: (row) => row.isActive,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
      cell: ({ row }) => {
        const isActive = row.original.isActive
        return (
          <Badge variant={isActive ? "default" : "destructive"}>
            {isActive ? "Active" : "Inactive"}
          </Badge>
        )
      },
      enableColumnFilter: true,
      filterFn: (row, id, value) => {
        const rowValue = String(row.getValue(id))
        return value.includes(rowValue)
      },
      meta: {
        label: "Status",
        variant: "select",
        options: activeStatusFilterOptions,
      },
    },
    {
      id: "createdAt",
      accessorFn: (row) => row.createdAt,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
      cell: ({ row }) => {
        const createdAt = row.original.createdAt
        return (
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">{formatDate(createdAt)}</span>
          </div>
        )
      },
      enableSorting: true,
      enableColumnFilter: false,
    },
    {
      id: "actions",
      cell: ({ row }) => {
        return <QuestionnaireActionCell data={row.original} />
      },
      enableSorting: false,
      enableColumnFilter: false,
    },
  ]
}

// Export the columns
export const questionnaireBankColumns = createQuestionnaireBankColumns()
