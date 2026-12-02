"use client"

import { cn } from "@/lib/utils"
import {
  type HiringFlowStage,
  HiringStageType,
  NON_DELETABLE_STAGES,
  getAvailableStageTypes,
  getStageOptionLabel,
} from "@/types/hiring-flow"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Plus, Pencil, Trash2, Check, X } from "lucide-react"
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
import { AddStageDialog } from "./add-stage-dialog"
import { useState } from "react"
import { useTranslation } from "@/components/providers/i18n-provider"

const STAGE_TYPES_WITH_OPTIONS = [
  HiringStageType.SCREENING,
  HiringStageType.INTERVIEW,
  HiringStageType.ASSESSMENT,
]

interface HiringFlowStagesStepperProps {
  stages: HiringFlowStage[]
  onEditStage?: (stageIndex: number) => void
  onRemoveStage?: (stageIndex: number) => void
  onAddStage?: (stageType: HiringStageType) => void
  onRenameStage?: (stageIndex: number, name: string) => void
  className?: string
  editable?: boolean
}

const stageColors = {
  [HiringStageType.SOURCING]: {
    bg: "bg-blue-500",
    text: "text-blue-500",
    border: "border-blue-500",
    light: "bg-blue-50",
  },
  [HiringStageType.SCREENING]: {
    bg: "bg-amber-500",
    text: "text-amber-500",
    border: "border-amber-500",
    light: "bg-amber-50",
  },
  [HiringStageType.ASSESSMENT]: {
    bg: "bg-violet-500",
    text: "text-violet-500",
    border: "border-violet-500",
    light: "bg-violet-50",
  },
  [HiringStageType.INTERVIEW]: {
    bg: "bg-emerald-500",
    text: "text-emerald-500",
    border: "border-emerald-500",
    light: "bg-emerald-50",
  },
  [HiringStageType.OFFER]: {
    bg: "bg-orange-500",
    text: "text-orange-500",
    border: "border-orange-500",
    light: "bg-orange-50",
  },
  [HiringStageType.HIRING]: {
    bg: "bg-rose-500",
    text: "text-rose-500",
    border: "border-rose-500",
    light: "bg-rose-50",
  },
}

export function HiringFlowStagesStepper({
  stages,
  onEditStage,
  onRemoveStage,
  onAddStage,
  onRenameStage,
  className,
  editable = true,
}: HiringFlowStagesStepperProps) {
  const { t } = useTranslation()
  const [showAddStageDialog, setShowAddStageDialog] = useState(false)
  const [stageToDelete, setStageToDelete] = useState<number | null>(null)
  const [editingNameIndex, setEditingNameIndex] = useState<number | null>(null)
  const [nameDraft, setNameDraft] = useState("")

  const sortedStages = [...stages].sort((a, b) => a.stageOrder - b.stageOrder)
  const availableStages = getAvailableStageTypes(stages)
  const canAddStages = availableStages.length > 0

  const handleRemoveStage = (stageIndex: number) => {
    if (onRemoveStage) {
      onRemoveStage(stageIndex)
    }
    setStageToDelete(null)
  }

  const handleAddStage = (stageType: HiringStageType) => {
    if (onAddStage) {
      onAddStage(stageType)
    }
  }

  const startRename = (stageIndex: number, currentName: string) => {
    setEditingNameIndex(stageIndex)
    setNameDraft(currentName)
  }

  const commitRename = (stageIndex: number) => {
    const trimmed = nameDraft.trim()
    if (trimmed && onRenameStage) {
      onRenameStage(stageIndex, trimmed)
    }
    setEditingNameIndex(null)
  }

  return (
    <>
      <div className={cn("space-y-8", className)}>
        {sortedStages.map((stage, stageIndex) => {
          const optionLabel = getStageOptionLabel(stage)
          return (
          <div key={stage.id || stageIndex} className="relative">
            <div className="flex items-start gap-6">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "flex h-14 w-14 items-center justify-center rounded-full font-semibold text-white shadow-sm",
                    stageColors[stage.stageType].bg,
                  )}
                >
                  {stageIndex + 1}
                </div>
                {stageIndex < sortedStages.length - 1 && <div className="bg-muted mt-2 h-24 w-[2px] rounded-full" />}
              </div>

              <div
                className={cn(
                  "min-w-0 flex-1 rounded-lg border p-4",
                  stageColors[stage.stageType].border,
                  stageColors[stage.stageType].light,
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {editingNameIndex === stageIndex ? (
                      <div className="flex items-center gap-1">
                        <Input
                          autoFocus
                          value={nameDraft}
                          onChange={(e) => setNameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault()
                              commitRename(stageIndex)
                            }
                            if (e.key === "Escape") {
                              setEditingNameIndex(null)
                            }
                          }}
                          className="h-8 max-w-xs bg-background"
                        />
                        <Button type="button" variant="ghost" size="sm" onClick={() => commitRename(stageIndex)}>
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setEditingNameIndex(null)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!editable || !onRenameStage}
                        onClick={() => startRename(stageIndex, stage.stageName)}
                        className={cn(
                          "text-lg font-semibold",
                          stageColors[stage.stageType].text,
                          editable && onRenameStage && "hover:underline decoration-dashed underline-offset-4",
                        )}
                        title={editable && onRenameStage ? t('hiringFlow.stageNamePlaceholder') : undefined}
                      >
                        {stage.stageName}
                      </button>
                    )}
                    <p className="text-muted-foreground mt-1 text-sm capitalize">
                      {stage.stageType.replace("_", " ").toLowerCase()}
                    </p>
                    {optionLabel && (
                      <Badge variant="outline" className="mt-2 bg-background text-xs">
                        {optionLabel.replace(/_/g, " ")}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {editable && onEditStage && STAGE_TYPES_WITH_OPTIONS.includes(stage.stageType) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        title={t('hiringFlow.stageOptions')}
                        onClick={() => onEditStage(stageIndex)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {editable && onRemoveStage && !NON_DELETABLE_STAGES.includes(stage.stageType) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setStageToDelete(stageIndex)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )})}

        {editable && canAddStages && onAddStage && (
          <div className="mt-8 flex items-center gap-6">
            <div className="border-muted flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed">
              <Plus className="text-muted-foreground h-5 w-5" />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddStageDialog(true)}
              className="border-dashed"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Stage ({availableStages.length} available)
            </Button>
          </div>
        )}
      </div>

      <AddStageDialog
        availableStages={availableStages}
        open={showAddStageDialog}
        onOpenChange={setShowAddStageDialog}
        onAddStage={handleAddStage}
      />

      <AlertDialog open={stageToDelete !== null} onOpenChange={(open) => !open && setStageToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Stage</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove the &quot;
              {stageToDelete !== null ? sortedStages[stageToDelete]?.stageName : ""}
              &quot; stage? You can add it back later if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => stageToDelete !== null && handleRemoveStage(stageToDelete)}
              className="bg-destructive hover:bg-destructive/90"
            >
              Remove Stage
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
