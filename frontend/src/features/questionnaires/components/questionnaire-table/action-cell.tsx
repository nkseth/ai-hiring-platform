"use client"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Questionnaire } from "@/types/questionnaire"
import { MoreHorizontal, Trash2, Eye, Link as LinkIcon } from "lucide-react"
import { useState, useTransition } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { deleteQuestionnaire } from "@/lib/actions/questionare"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { ViewQuestionnaireDialog } from "../view-questionnaire-dialog"

interface QuestionnaireActionCellProps {
  data: Questionnaire
}

export function QuestionnaireActionCell({ data }: QuestionnaireActionCellProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showViewDialog, setShowViewDialog] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const handleDelete = async () => {
    startTransition(async () => {
      try {
        const result = await deleteQuestionnaire(data.id)
        if (result.success) {
          toast.success("Questionnaire deleted successfully")
          router.refresh()
        } else {
          toast.error(result.error || "Failed to delete questionnaire")
        }
      } catch (error) {
        toast.error("An error occurred while deleting the questionnaire")
      } finally {
        setShowDeleteDialog(false)
      }
    })
  }

  const handleView = () => {
    setShowViewDialog(true)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleView}>
            <Eye className="mr-2 h-4 w-4" />
            View Details
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              navigator.clipboard.writeText(String(data.id))
              toast.success("Question ID copied to clipboard")
            }}
          >
            <LinkIcon className="mr-2 h-4 w-4" />
            Copy ID
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setShowDeleteDialog(true)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ViewQuestionnaireDialog
        questionnaire={data}
        open={showViewDialog}
        onOpenChange={setShowViewDialog}
      />

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will soft delete the questionnaire. It will be hidden from the list but responses will be preserved.
              {data._count && data._count.jobLinks && data._count.jobLinks > 0 && (
                <span className="block mt-2 font-semibold text-yellow-600">
                  Warning: This question is currently linked to {data._count.jobLinks} job(s).
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
              disabled={isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
