'use client';

import type React from 'react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';

import { useTranslation } from '@/components/providers/i18n-provider';

import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Eye, Settings, Calendar } from 'lucide-react';
import type { HiringFlow } from '@/types/hiring-flow';
import { HiringFlowStagesStepper } from './hiring-flow-stages-stepper';
import { HiringFlowStepper } from './hiring-flow-stepper';

interface ViewHiringFlowDialogProps {
  hiringFlow: HiringFlow;
  configurationDetails?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ViewHiringFlowDialog({
  hiringFlow,
  configurationDetails = true,

  open,
  onOpenChange
}: ViewHiringFlowDialogProps) {
  const { t } = useTranslation()
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`flex h-[90vh] w-[95vw] max-w-[95vw] flex-col overflow-hidden ${configurationDetails ? 'lg:max-w-6xl xl:max-w-[85vw]' : 'lg:max-w-4xl'}`}
      >
        <DialogHeader className='flex-shrink-0 pb-4'>
          <DialogTitle className='flex items-center gap-2 text-xl'>
            <Eye className='h-5 w-5' />
            {hiringFlow.name}
          </DialogTitle>
        </DialogHeader>

        <div
          className={`flex flex-1 gap-6 overflow-hidden ${configurationDetails ? 'flex-col lg:flex-row' : 'flex-col'}`}
        >
          {/* Configuration Panel - Only show if configurationDetails is true */}
          {configurationDetails && (
            <div className='flex min-h-0 flex-shrink-0 lg:w-80'>
              <Card className='flex h-full w-full flex-col'>
                <CardHeader className='flex-shrink-0 pb-4'>
                  <CardTitle className='flex items-center gap-2 text-base'>
                    <Settings className='h-4 w-4' />
                    {t('hiringFlow.configurationDetails')}
                  </CardTitle>
                </CardHeader>
                <CardContent className='flex flex-1 flex-col overflow-hidden'>
                  <ScrollArea className='flex-1'>
                    <div className='space-y-6 pr-4'>
                      <div className='space-y-3'>
                        <div>
                          <label className='text-muted-foreground text-sm font-medium'>
                            {t('hiringFlow.flowName')}
                          </label>
                          <p className='text-sm font-medium'>
                            {hiringFlow.name}
                          </p>
                        </div>

                        <div>
                          <label className='text-muted-foreground text-sm font-medium'>
                            {t('hiringFlow.description')}
                          </label>
                          <p className='text-sm'>{hiringFlow.description}</p>
                        </div>
                      </div>

                      <Separator />

                      <div className='space-y-4'>
                        <div className='flex items-center justify-between rounded-lg border p-3'>
                          <div className='space-y-0.5'>
                            <p className='text-sm font-medium'>{t('hiringFlow.activeStatus')}</p>
                            <p className='text-muted-foreground text-xs'>
                              {hiringFlow.isActive
                                ? t('hiringFlow.activeStatusEnabled')
                                : t('hiringFlow.activeStatusDisabled')}
                            </p>
                          </div>
                          <Badge
                            variant={
                              hiringFlow.isActive ? 'default' : 'secondary'
                            }
                          >
                            {hiringFlow.isActive ? t('hiringFlow.active') : t('hiringFlow.inactive')}
                          </Badge>
                        </div>

                   
                      </div>

                      {(hiringFlow.createdAt || hiringFlow.updatedAt) && (
                        <>
                          <Separator />
                          <div className='space-y-3'>
                            {hiringFlow.createdAt && (
                              <div className='flex items-center gap-2 text-sm'>
                                <Calendar className='text-muted-foreground h-4 w-4' />
                                <span className='text-muted-foreground'>
                                  {t('hiringFlow.created')}:
                                </span>
                                <span>
                                  {new Date(
                                    hiringFlow.createdAt
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                            {/* {hiringFlow.createdByName && (
                              <div className='flex items-center gap-2 text-sm'>
                                <User className='text-muted-foreground h-4 w-4' />
                                <span className='text-muted-foreground'>
                                  Created by:
                                </span>
                                <span>{hiringFlow.createdByName}</span>
                              </div>
                            )} */}
                            {hiringFlow.updatedAt && (
                              <div className='flex items-center gap-2 text-sm'>
                                <Calendar className='text-muted-foreground h-4 w-4' />
                                <span className='text-muted-foreground'>
                                  {t('hiringFlow.updated')}:
                                </span>
                                <span>
                                  {new Date(
                                    hiringFlow.updatedAt
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Flow Preview and Stages */}
          <div className='flex flex-1 flex-col overflow-hidden'>
            {/* Flow Preview - Sticky at top */}
            <div className='bg-background sticky top-0 z-10 flex-shrink-0 pb-4'>
              <div className='bg-muted/50 flex items-center justify-center rounded-lg border p-4'>
                <HiringFlowStepper
                  stages={hiringFlow.hiringFlowStages}
                  size='sm'
                  showLabels={true}
                />
              </div>
            </div>

            {/* Hiring Stages - Scrollable content */}
            <div className='flex flex-1 flex-col overflow-hidden'>
              <ScrollArea className='h-full'>
                <div className='pr-4'>
                  <div className='mb-4'>
                    <h3 className='mb-2 text-lg font-semibold'>
                      {t('hiringFlow.hiringStages')}
                    </h3>
                    <p className='text-muted-foreground text-sm'>
                      {t('hiringFlow.hiringStagesDescription')}
                    </p>
                  </div>
                  <div className='pb-4'>
                    <HiringFlowStagesStepper
                      stages={hiringFlow.hiringFlowStages}
                      editable={false}
                    />
                  </div>
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
