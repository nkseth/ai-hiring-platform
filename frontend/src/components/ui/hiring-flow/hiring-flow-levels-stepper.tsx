"use client"

import { cn } from "@/lib/utils"
import { type HiringFlowLevel, HiringStageType } from "@/types/hiring-flow"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Trash2 } from "lucide-react"

interface HiringFlowLevelsStepperProps {
  levels: HiringFlowLevel[]
  onRemoveLevel: (levelIndex: number) => void
  onEditLevel: (levelIndex: number) => void
  className?: string
  editable?: boolean
  allowRemove?: boolean
  stageType?: HiringStageType
}

const stageColors = {
  [HiringStageType.SOURCING]: {
    bg: "bg-blue-500",
    border: "border-l-blue-500",
    light: "bg-blue-50",
  },
  [HiringStageType.SCREENING]: {
    bg: "bg-amber-500",
    border: "border-l-amber-500",
    light: "bg-amber-50",
  },
  [HiringStageType.ASSESSMENT]: {
    bg: "bg-violet-500",
    border: "border-l-violet-500",
    light: "bg-violet-50",
  },
  [HiringStageType.INTERVIEW]: {
    bg: "bg-emerald-500",
    border: "border-l-emerald-500",
    light: "bg-emerald-50",
  },
  [HiringStageType.OFFER]: {
    bg: "bg-orange-500",
    border: "border-l-orange-500",
    light: "bg-orange-50",
  },
  [HiringStageType.HIRING]: {
    bg: "bg-rose-500",
    border: "border-l-rose-500",
    light: "bg-rose-50",
  },
}

export function HiringFlowLevelsStepper({
  levels,
  onRemoveLevel,
  onEditLevel,
  className,
  editable = true,
  allowRemove = true,
  stageType = HiringStageType.SCREENING,
}: HiringFlowLevelsStepperProps) {
  const sortedLevels = [...levels].sort((a, b) => a.levelOrder - b.levelOrder)
  const stageColor = stageColors[stageType] || stageColors[HiringStageType.SCREENING]

  return (
    <div className={cn("space-y-3", className)}>
      {sortedLevels.map((level, levelIndex) => (
        <Card
          key={level.id || levelIndex}
          className={cn("border-l-4 shadow-sm transition-all hover:shadow-md", stageColor.border)}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex items-center gap-2">
                  <h4 className="font-medium">{level.levelName}</h4>
                  <Badge variant="secondary" className="text-xs">
                    {level.levelStatus}
                  </Badge>
                </div>
                <p className="text-muted-foreground mb-3 text-sm">{level.levelDescription}</p>
                {/* <div className="flex flex-wrap gap-1">
                  {level.screeningStageOption && stageType === "SCREENING" && (
                    <Badge variant="outline" className="text-xs">
                      {level.screeningStageOption}
                    </Badge>
                  )}
                  {level.interviewStageOption && stageType === "INTERVIEW" && (
                    <Badge variant="outline" className="text-xs">
                      {level.interviewStageOption}
                    </Badge>
                  )}
                  {level.assessmentStageOption && stageType === "ASSESSMENT" && (
                    <Badge variant="outline" className="text-xs">
                      {level.assessmentStageOption}
                    </Badge>
                  )}
                </div> */}
              </div>
              {editable && (
                <div className="ml-2 flex items-center gap-1">
                  {allowRemove && levelIndex > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveLevel(levelIndex)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8 p-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
