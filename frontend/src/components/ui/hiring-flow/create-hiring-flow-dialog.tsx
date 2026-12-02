"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Plus, Workflow, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "@/components/providers/i18n-provider"
import {
  type HiringFlow,
  type HiringFlowStage,
  type HiringStageType,
  STAGE_ORDER,
  createDefaultStage,
} from "@/types/hiring-flow"
import { HiringFlowStagesStepper } from "./hiring-flow-stages-stepper"
import { HiringFlowStepper } from "./hiring-flow-stepper"
import { EditLevelDialog } from "./edit-level-dialog"
import { createHiringFlow } from "@/lib/actions/hiring-flow"

// Schema will be created inside component with dynamic messages

interface CreateHiringFlowDialogProps {
  onSuccess?: () => void
}

const getDefaultHiringFlow = (): Omit<any, "id"> => ({
  name: "",
  description: "",
  isDefault: false, // Always set to false as per requirements
  hiringFlowStages: STAGE_ORDER.map((stageType, index) => createDefaultStage(stageType, index)),
})

export function CreateHiringFlowDialog({ onSuccess }: CreateHiringFlowDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [hiringFlow, setHiringFlow] = useState<Omit<HiringFlow, "id">>(getDefaultHiringFlow())
  const [editingStageIndex, setEditingStageIndex] = useState<number | null>(null)

  // Create form schema with dynamic translation messages
  const formSchema = z.object({
    name: z.string().min(1, t('hiringFlow.errors.nameRequired')).max(100, t('hiringFlow.errors.nameTooLong')),
  })

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
    },
  })

  // Handler functions for during creation only
  const handleEditStage = (stageIndex: number) => {
    setEditingStageIndex(stageIndex)
  }

  const handleAddStage = (stageType: HiringStageType) => {
    const updatedStages = [...hiringFlow.hiringFlowStages]
    const typeOrderIndex = STAGE_ORDER.indexOf(stageType)

    let insertIndex = updatedStages.length
    for (let i = 0; i < updatedStages.length; i++) {
      if (STAGE_ORDER.indexOf(updatedStages[i].stageType) > typeOrderIndex) {
        insertIndex = i
        break
      }
    }

    const newStage = createDefaultStage(stageType, insertIndex)

    updatedStages.splice(insertIndex, 0, newStage)
    updatedStages.forEach((stage, index) => {
      stage.stageOrder = index
    })
    setHiringFlow({ ...hiringFlow, hiringFlowStages: updatedStages })
  }

  const handleRemoveStage = (stageIndex: number) => {
    const updatedStages = [...hiringFlow.hiringFlowStages]
    updatedStages.splice(stageIndex, 1)
    updatedStages.forEach((stage, index) => {
      stage.stageOrder = index
    })
    setHiringFlow({ ...hiringFlow, hiringFlowStages: updatedStages })
  }

  const handleRenameStage = (stageIndex: number, name: string) => {
    const updatedStages = [...hiringFlow.hiringFlowStages]
    updatedStages[stageIndex] = { ...updatedStages[stageIndex], stageName: name }
    setHiringFlow({ ...hiringFlow, hiringFlowStages: updatedStages })
  }

  const handleSaveStage = (updatedStage: HiringFlowStage) => {
    if (editingStageIndex === null) return
    const updatedStages = [...hiringFlow.hiringFlowStages]
    updatedStages[editingStageIndex] = {
      ...updatedStages[editingStageIndex],
      ...updatedStage,
    }
    setHiringFlow({ ...hiringFlow, hiringFlowStages: updatedStages })
    setEditingStageIndex(null)
  }

  const resetDialog = () => {
    form.reset()
    setHiringFlow(getDefaultHiringFlow())
    setEditingStageIndex(null)
    setLoading(false)
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !loading) {
      resetDialog()
    }
    setOpen(newOpen)
  }

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setLoading(true)
    try {
      // Prepare data according to backend schema
      const hiringFlowData = {
        name: values.name,
        isActive: true, // Always set to true
        isDefault: false, // Always false as per requirements
        hiringFlowStages: hiringFlow.hiringFlowStages.map((stage) => ({
          stageName: stage.stageName,
          stageType: stage.stageType,
          screeningStageOption: stage.screeningStageOption,
          interviewStageOption: stage.interviewStageOption,
          assessmentStageOption: stage.assessmentStageOption,
        })),
      }

      await createHiringFlow(hiringFlowData)
      toast.success(t('hiringFlow.success.flowCreated'))
      if (onSuccess) {
        onSuccess()
      }
      setOpen(false)
      resetDialog()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('hiringFlow.errors.failedToCreate'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button size="lg" className="gap-2">
            <Plus className="h-4 w-4" />
            {t('hiringFlow.createFlow')}
          </Button>
        </DialogTrigger>
        <DialogContent className="flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[70vw]">
          <DialogHeader className="flex-shrink-0 pb-6">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Workflow className="h-5 w-5" />
              {t('hiringFlow.createNewFlow')}
            </DialogTitle>
          </DialogHeader>

          {/* Single Form Content */}
          <div className="flex-1 overflow-hidden">
            <ScrollArea className="h-full px-6 ">
              <div className="space-y-8 px-1 mb-2">
                <Form {...form}>
                  <div className="space-y-8">
                    {/* Basic Information Section */}
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold">{t('hiringFlow.basicInformation')}</h3>
                        <p className="text-muted-foreground text-sm">
                          {t('hiringFlow.basicInformationDescription')}
                        </p>
                      </div>
                      <div className="grid gap-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t('hiringFlow.flowName')}</FormLabel>
                              <FormControl>
                                <Input placeholder={t('hiringFlow.flowNamePlaceholder')} {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Stages Configuration Section */}
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold">{t('hiringFlow.configureStages')}</h3>
                        <p className="text-muted-foreground text-sm">
                          {t('hiringFlow.configureStagesDescription')}
                        </p>
                      </div>
                      <div className="space-y-6">
                        <HiringFlowStagesStepper
                          stages={hiringFlow.hiringFlowStages}
                          onEditStage={handleEditStage}
                          onAddStage={handleAddStage}
                          onRemoveStage={handleRemoveStage}
                          onRenameStage={handleRenameStage}
                          editable={true}
                        />
                      </div>
                    </div>
                  </div>
                </Form>
              </div>
            </ScrollArea>
          </div>

          {/* Action Buttons */}
          <div className="flex-shrink-0 border-t pt-6">
            <div className="flex items-center justify-between">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                {t('hiringFlow.cancel')}
              </Button>
              <div className=" flex items-center">
                <HiringFlowStepper stages={hiringFlow.hiringFlowStages} size="sm" showLabels={false} />
              </div>
              <Button type="button" disabled={loading} onClick={form.handleSubmit(onSubmit)} className="gap-2">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? t('hiringFlow.creating') : t('hiringFlow.createFlow_button')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {editingStageIndex !== null && (
        <EditLevelDialog
          stage={hiringFlow.hiringFlowStages[editingStageIndex]}
          stageType={hiringFlow.hiringFlowStages[editingStageIndex].stageType}
          open={editingStageIndex !== null}
          onOpenChange={(open) => !open && setEditingStageIndex(null)}
          onSave={handleSaveStage}
        />
      )}
    </>
  )
}
