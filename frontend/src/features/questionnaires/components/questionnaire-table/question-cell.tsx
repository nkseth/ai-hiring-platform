"use client"

import { Tag } from 'lucide-react'
import { Questionnaire } from "@/types/questionnaire"
import { ViewQuestionnaireDialog } from "../view-questionnaire-dialog"
import { useState } from "react"

interface QuestionCellProps {
  questionnaire: Questionnaire
}

export function QuestionCell({ questionnaire }: QuestionCellProps) {
  const [showViewDialog, setShowViewDialog] = useState(false)

  return (
    <>
      <div className="flex items-start gap-2 max-w-[400px]">
        <div className="flex flex-col gap-1 flex-1 min-w-0">
          <button
            onClick={() => setShowViewDialog(true)}
            className="font-medium line-clamp-2 text-left hover:text-primary transition-colors cursor-pointer"
          >
            {questionnaire.question}
          </button>
        </div>
      </div>

      <ViewQuestionnaireDialog
        questionnaire={questionnaire}
        open={showViewDialog}
        onOpenChange={setShowViewDialog}
      />
    </>
  )
}
