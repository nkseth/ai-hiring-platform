"use client"

import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Edit,
  Trash2,
  FastForward,
  CheckCircle,
  Phone
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import type { Candidate } from '@/types/candidate';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { deleteCandidate, moveCandidateForward } from '@/lib/actions/candidate';
import { formatServerActionError } from '@/lib/error-handling';
import { MoveForwardDialog } from '../move-forward-dialog';
import { EditCandidateDialog } from './edit-candidate-dialog';

interface CellActionProps {
  data: Candidate
}

export function CellAction({ data }: CellActionProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Get the current stage and its level status
  const getCurrentStageInfo = () => {
    if (!data.candidateProgress?.stageProgressItems?.length) return null

    const stages = data.candidateProgress.stageProgressItems
    const currentStage = stages.find((stage) => stage.status === "IN_PROGRESS")
    if (!currentStage) return null

    const currentStageIndex = stages.findIndex((stage) => stage.id === currentStage.id)
    const nextStage =
      currentStageIndex >= 0 && currentStageIndex < stages.length - 1 ? stages[currentStageIndex + 1] : null

    const isAtHiringStage = currentStage.stageType === "HIRING"

    return {
      currentStage,
      nextStage,
      isAtHiringStage,
      canProgress: isAtHiringStage || !!nextStage,
    }
  }

  const stageInfo = getCurrentStageInfo()

  const handleEdit = () => {
    setEditDialogOpen(true)
  }

  const confirmDelete = useCallback(async () => {
    try {
      setIsLoading(true)
      await deleteCandidate(String(data.id))
      toast.success("Candidate deleted successfully")
      router.refresh()
    } catch (error) {
      toast.error("Failed to delete candidate")
    } finally {
      setIsLoading(false)
    }
  }, [data.id, router]);

  const handleMoveToNextStage = async () => {
    if (stageInfo?.isAtHiringStage && stageInfo.canProgress) {
      handleMarkAsHired()
      return
    }

    if (buttonInfo.disabled) {
      return
    }

    setModalOpen(true);
  };

  const handleMarkAsHired = async () => {
    try {
      setIsLoading(true)
      await moveCandidateForward(String(data.id), "Marked as hired")
      toast.success("Candidate marked as hired successfully!")
      router.refresh()
    } catch (error) {
      const errorMessage = formatServerActionError(error)
      toast.error(`Failed to mark candidate as hired: ${errorMessage}`)
    } finally {
      setIsLoading(false)
    }
  };

  const getButtonInfo = () => {
    if (!stageInfo)
      return {
        disabled: true,
        text: "No action available",
        icon: "FastForward",
      }

    if (stageInfo.isAtHiringStage) {
      return {
        disabled: !stageInfo.canProgress,
        text: "Mark as Hired",
        icon: "CheckCircle",
        isHiring: true,
      }
    }

    if (stageInfo.nextStage) {
      return {
        disabled: false,
        text: `Move to ${stageInfo.nextStage.name}`,
        icon: "FastForward",
        isStage: true,
      }
    }

    return {
      disabled: true,
      text: "No next step available",
      icon: "FastForward",
    }
  }

  const buttonInfo = getButtonInfo()

  return (
    <>
      <div className="flex items-center justify-center gap-1">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={handleMoveToNextStage}
                variant="outline"
                size="sm"
                className={`h-8 w-8 rounded-full p-0 transition-all duration-200 hover:scale-105 disabled:transform-none disabled:cursor-not-allowed disabled:opacity-50 ${
                  buttonInfo.isHiring
                    ? "border-primary/20 bg-primary/10 text-primary hover:bg-primary/20"
                    : "border-primary/20 bg-primary/10 text-primary hover:bg-primary/20"
                }`}
                disabled={buttonInfo.disabled || isLoading}
              >
                {buttonInfo.isHiring ? <CheckCircle className="h-4 w-4" /> : <FastForward className="h-4 w-4" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">{buttonInfo.text}</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Edit Icon Button */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={handleEdit}
                variant="outline"
                size="sm"
                className="h-8 w-8 rounded-full p-0 transition-all duration-200 hover:scale-105 border-blue-500/20 bg-blue-500/10 text-blue-600 hover:bg-blue-500/20"
              >
                <Edit className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Edit candidate</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Delete Icon Button with Confirmation Dialog */}
        <AlertDialog>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 rounded-full p-0 transition-all duration-200 hover:scale-105 border-red-500/20 bg-red-500/10 text-red-600 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
              </TooltipTrigger>
              <TooltipContent side="top">Delete candidate</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the candidate &ldquo;{data.name || data.email}&rdquo; and remove all their data from the system.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isLoading}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                disabled={isLoading}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isLoading ? "Deleting..." : "Delete Candidate"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

      {/* Simple Move Forward Dialog */}
      {!buttonInfo.isHiring && (
        <MoveForwardDialog
          open={modalOpen}
          onOpenChange={setModalOpen}
          candidate={data}
          nextStageName={stageInfo?.nextStage?.name}
        />
      )}

      {/* Edit Candidate Dialog */}
      <EditCandidateDialog
        candidate={data}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onUpdate={() => router.refresh()}
      />
      </div>
    </>
  )
}
