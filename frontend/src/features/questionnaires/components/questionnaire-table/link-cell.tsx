"use client"

import { Button } from "@/components/ui/button"
import { Questionnaire } from "@/types/questionnaire"
import { Plus, Minus } from "lucide-react"
import { useTransition } from "react"
import { toast } from "sonner"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface LinkCellProps {
  data: Questionnaire
  onLink?: (questionnaireId: number) => Promise<void>
  onUnlink?: (questionnaireId: number) => Promise<void>
}

export function LinkCell({ data, onLink, onUnlink }: LinkCellProps) {
  const [isPending, startTransition] = useTransition()
  const isInJob = data.isInJob ?? false

  const handleToggle = async () => {
    startTransition(async () => {
      try {
        if (isInJob && onUnlink) {
          await onUnlink(data.id)
          toast.success("Questionnaire removed from job")
        } else if (!isInJob && onLink) {
          await onLink(data.id)
          toast.success("Questionnaire added to job")
        }
      } catch (error) {
        toast.error(isInJob ? "Failed to remove questionnaire" : "Failed to add questionnaire")
      }
    })
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleToggle}
            disabled={isPending}
            className={`h-6 w-6 rounded-full ${
              isInJob 
                ? "border-2 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground" 
                : "border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground"
            } ${isPending ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            {isInJob ? (
              <Minus className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{isInJob ? "Remove from job" : "Add to job"}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
