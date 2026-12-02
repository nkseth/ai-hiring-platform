"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { HiringStageType, getStageDisplayName } from "@/types/hiring-flow"
import { useTranslation } from "@/components/providers/i18n-provider"

interface AddStageDialogProps {
  availableStages: HiringStageType[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onAddStage: (stageType: HiringStageType) => void
}

const stageColors = {
  [HiringStageType.SOURCING]: "bg-blue-500",
  [HiringStageType.SCREENING]: "bg-amber-500",
  [HiringStageType.ASSESSMENT]: "bg-violet-500",
  [HiringStageType.INTERVIEW]: "bg-emerald-500",
  [HiringStageType.OFFER]: "bg-orange-500",
  [HiringStageType.HIRING]: "bg-rose-500",
}

export function AddStageDialog({ availableStages, open, onOpenChange, onAddStage }: AddStageDialogProps) {
  const { t } = useTranslation()
  const [selectedStageType, setSelectedStageType] = useState<HiringStageType | "">("")

  const handleAdd = () => {
    if (selectedStageType && Object.values(HiringStageType).includes(selectedStageType as HiringStageType)) {
      onAddStage(selectedStageType as HiringStageType)
      setSelectedStageType("")
      onOpenChange(false)
    }
  }

  const handleStageTypeChange = (value: string) => {
    if (value === "" || Object.values(HiringStageType).includes(value as HiringStageType)) {
      setSelectedStageType(value as HiringStageType | "")
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setSelectedStageType("")
    }
    onOpenChange(newOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('hiringFlow.addStage')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-3">
            <Label>{t('hiringFlow.selectStageType')}</Label>
            <Select value={selectedStageType} onValueChange={handleStageTypeChange}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t('hiringFlow.chooseStageType')} />
              </SelectTrigger>
              <SelectContent>
                {availableStages.map((stageType) => (
                  <SelectItem key={stageType} value={stageType}>
                    <div className="flex items-center gap-2">
                      <div className={cn("h-3 w-3 rounded-full", stageColors[stageType])}></div>
                      {getStageDisplayName(stageType)}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('hiringFlow.cancel')}
            </Button>
            <Button type="button" onClick={handleAdd} disabled={!selectedStageType}>
              {t('hiringFlow.addStage')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function cn(...classes: (string | undefined | boolean)[]) {
  return classes.filter(Boolean).join(" ")
}
