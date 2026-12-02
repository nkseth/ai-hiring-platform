'use client';

import * as React from 'react';
import {
    Download,
    Phone,
    PhoneOff,
    PhoneForwarded,
    ClipboardCheck,
    AlertTriangle,
    ArrowRight
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { cn } from '@/lib/utils';
import { ACTION_ICONS, ACTION_COLORS } from '../constants';
import { BULK_ACTION_OPTIONS } from '../types';
import type {
  BulkActionType,
  AdvanceStageConfig,
  SendNotificationConfig,
  ScheduleScreeningCallConfig,
  CancelScreeningCallConfig,
  RescheduleScreeningCallConfig,
  AddToAssessmentConfig,
  ArchiveCandidatesConfig
} from '../types';

interface ConfigStepProps {
  selectedAction: BulkActionType;
  selectedCount: number;
  // Advance Stage
  advanceConfig: AdvanceStageConfig;
  onAdvanceConfigChange: (config: AdvanceStageConfig) => void;
  // Send Notification
  notificationConfig: SendNotificationConfig;
  onNotificationConfigChange: (config: SendNotificationConfig) => void;
  // Schedule Screening Call
  screeningCallConfig: ScheduleScreeningCallConfig;
  onScreeningCallConfigChange: (config: ScheduleScreeningCallConfig) => void;
  // Cancel Screening Call
  cancelScreeningConfig: CancelScreeningCallConfig;
  onCancelScreeningConfigChange: (config: CancelScreeningCallConfig) => void;
  // Reschedule Screening Call
  rescheduleScreeningConfig: RescheduleScreeningCallConfig;
  onRescheduleScreeningConfigChange: (
    config: RescheduleScreeningCallConfig
  ) => void;
  // Assessment
  assessmentConfig: AddToAssessmentConfig;
  onAssessmentConfigChange: (config: AddToAssessmentConfig) => void;
  // Archive
  archiveConfig: ArchiveCandidatesConfig;
  onArchiveConfigChange: (config: ArchiveCandidatesConfig) => void;
}

export function ConfigStep({
  selectedAction,
  selectedCount,
  advanceConfig,
  onAdvanceConfigChange,
  notificationConfig,
  onNotificationConfigChange,
  screeningCallConfig,
  onScreeningCallConfigChange,
  cancelScreeningConfig,
  onCancelScreeningConfigChange,
  rescheduleScreeningConfig,
  onRescheduleScreeningConfigChange,
  assessmentConfig,
  onAssessmentConfigChange,
  archiveConfig,
  onArchiveConfigChange
}: ConfigStepProps) {
  const currentActionColors = ACTION_COLORS[selectedAction];

  return (
    <div className='space-y-5'>
      <div className='space-y-1'>
        <h3 className='text-sm font-medium'>Configure action</h3>
        <p className='text-muted-foreground text-xs'>
          Set up the details for your bulk action
        </p>
      </div>

            {/* Summary Card */}
            <div
                className={cn(
                    'p-4 rounded-xl border-2',
                    currentActionColors.border,
                    currentActionColors.bg
                )}
            >
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg flex items-center justify-center bg-background/50">
                        {React.createElement(ACTION_ICONS[selectedAction], {
                            className: cn('h-5 w-5', currentActionColors.text)
                        })}
                    </div>
                    <div>
                        <div className={cn('text-sm font-medium', currentActionColors.text)}>
                            {BULK_ACTION_OPTIONS.find((a) => a.value === selectedAction)?.label}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {selectedCount} candidates will be affected
                        </div>
                    </div>
                </div>
            </div>

            {/* Action-specific config */}
            {selectedAction === 'ADVANCE_STAGE' && (
                <AdvanceStageConfigForm
                    config={advanceConfig}
                    onChange={onAdvanceConfigChange}
                />
            )}

            {selectedAction === 'SEND_NOTIFICATION' && (
                <div className="space-y-3">
                    <div className="space-y-2">
                        <Label htmlFor="subject" className="text-xs">
                            Email Subject <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="subject"
                            placeholder="Subject line for the email"
                            value={notificationConfig.subject}
                            onChange={(e) =>
                                onNotificationConfigChange({
                                    ...notificationConfig,
                                    subject: e.target.value
                                })
                            }
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="body" className="text-xs">
                            Email Body <span className="text-destructive">*</span>
                        </Label>
                        <Textarea
                            id="body"
                            placeholder="Write your email content... Use {{jobTitle}} for placeholders"
                            value={notificationConfig.body}
                            onChange={(e) =>
                                onNotificationConfigChange({ ...notificationConfig, body: e.target.value })
                            }
                            className="min-h-[120px] resize-none"
                        />
                    </div>
                </div>
            )}

            {selectedAction === 'ARCHIVE_CANDIDATES' && (
                <div className="space-y-3">
                    <div className="space-y-2">
                        <Label htmlFor="reason" className="text-xs">
                            Archive Reason (optional)
                        </Label>
                        <Input
                            id="reason"
                            placeholder="e.g., Position filled"
                            value={archiveConfig.reason}
                            onChange={(e) =>
                                onArchiveConfigChange({ ...archiveConfig, reason: e.target.value })
                            }
                        />
                    </div>
                </div>
            )}

            {selectedAction === 'EXPORT_DATA' && (
                <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800">
                    <div className="flex flex-col items-center gap-3 py-2">
                        <div className="h-12 w-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                            <Download className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div className="text-center space-y-1">
                            <p className="text-sm font-medium text-purple-700 dark:text-purple-300">
                                Ready to Export
                            </p>
                            <p className="text-xs text-purple-600 dark:text-purple-400">
                                {selectedCount} candidate{selectedCount !== 1 ? 's' : ''} will be exported to a CSV file.
                                Click the &quot;Download CSV&quot; button below to start the download.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {selectedAction === 'SCHEDULE_SCREENING_CALL' && (
                <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-800">
                        <div className="flex items-start gap-3">
                            <Phone className="h-5 w-5 text-cyan-500 mt-0.5" />
                            <div>
                                <p className="text-sm font-medium text-cyan-700 dark:text-cyan-400">
                                    AI Screening Calls
                                </p>
                                <p className="text-xs text-cyan-600 dark:text-cyan-500 mt-1">
                                    Candidates will receive automated screening calls via our AI system.
                                    Each candidate must have a valid phone number.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="space-y-2">
                            <Label className="text-xs">Call Priority</Label>
                            <Select
                                value={String(screeningCallConfig.priority || 2)}
                                onValueChange={(value) =>
                                    onScreeningCallConfigChange({
                                        ...screeningCallConfig,
                                        priority: parseInt(value)
                                    })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select priority" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1">High Priority</SelectItem>
                                    <SelectItem value="2">Normal Priority</SelectItem>
                                    <SelectItem value="3">Low Priority</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs">Schedule Time</Label>
                            <DateTimePicker
                                value={screeningCallConfig.scheduledAt ? new Date(screeningCallConfig.scheduledAt) : undefined}
                                onChange={(date) =>
                                    onScreeningCallConfigChange({
                                        ...screeningCallConfig,
                                        scheduledAt: date?.toISOString()
                                    })
                                }
                                dateLabel="Date"
                                timeLabel="Time"
                            />
                        </div>

            <div className='flex items-center gap-2'>
              <Checkbox
                id='forceImmediate'
                checked={screeningCallConfig.forceImmediate}
                onCheckedChange={(checked) =>
                  onScreeningCallConfigChange({
                    ...screeningCallConfig,
                    forceImmediate: checked === true
                  })
                }
              />
              <Label
                htmlFor='forceImmediate'
                className='cursor-pointer text-xs'
              >
                Bypass business hours check (call immediately)
              </Label>
            </div>
          </div>
        </div>
      )}

      {selectedAction === 'CANCEL_SCREENING_CALL' && (
        <div className='space-y-4'>
          <div className='rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950/20'>
            <div className='flex items-start gap-3'>
              <PhoneOff className='mt-0.5 h-5 w-5 text-red-500' />
              <div>
                <p className='text-sm font-medium text-red-700 dark:text-red-400'>
                  Cancel Screening Calls
                </p>
                <p className='mt-1 text-xs text-red-600 dark:text-red-500'>
                  This will cancel all scheduled screening calls for the
                  selected candidates. Calls that are already in progress cannot
                  be cancelled.
                </p>
              </div>
            </div>
          </div>

          <div className='space-y-3'>
            <div className='space-y-2'>
              <Label htmlFor='cancelReason' className='text-xs'>
                Cancellation Reason (optional)
              </Label>
              <Input
                id='cancelReason'
                placeholder='e.g., Position filled, Candidate withdrew...'
                value={cancelScreeningConfig.reason || ''}
                onChange={(e) =>
                  onCancelScreeningConfigChange({
                    ...cancelScreeningConfig,
                    reason: e.target.value
                  })
                }
              />
              <p className='text-muted-foreground text-[11px]'>
                Defaults to &quot;Cancelled via bulk action&quot; if left empty
              </p>
            </div>
          </div>

          <div className='rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/20'>
            <div className='flex items-start gap-2'>
              <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-amber-500' />
              <p className='text-xs text-amber-600 dark:text-amber-400'>
                This action cannot be undone. Cancelled calls will need to be
                rescheduled manually.
              </p>
            </div>
          </div>
        </div>
      )}

      {selectedAction === 'RESCHEDULE_SCREENING_CALL' && (
        <div className='space-y-4'>
          <div className='rounded-lg border border-teal-200 bg-teal-50 p-4 dark:border-teal-800 dark:bg-teal-950/20'>
            <div className='flex items-start gap-3'>
              <PhoneForwarded className='mt-0.5 h-5 w-5 text-teal-500' />
              <div>
                <p className='text-sm font-medium text-teal-700 dark:text-teal-400'>
                  Reschedule Screening Calls
                </p>
                <p className='mt-1 text-xs text-teal-600 dark:text-teal-500'>
                  Existing scheduled screening calls will be moved to the new
                  date and time. Candidates will be notified of the change.
                </p>
              </div>
            </div>
          </div>

          <div className='space-y-3'>
            <div className='space-y-2'>
              <Label className='text-xs'>
                New Date & Time <span className='text-destructive'>*</span>
              </Label>
              <DateTimePicker
                value={
                  rescheduleScreeningConfig.scheduledDateTime
                    ? new Date(rescheduleScreeningConfig.scheduledDateTime)
                    : undefined
                }
                onChange={(date) =>
                  onRescheduleScreeningConfigChange({
                    ...rescheduleScreeningConfig,
                    scheduledDateTime: date?.toISOString() || ''
                  })
                }
                dateLabel='Date'
                timeLabel='Time'
              />
            </div>

            <div className='space-y-2'>
              <Label className='text-xs'>Urgency Level</Label>
              <Select
                value={rescheduleScreeningConfig.urgencyLevel || 'medium'}
                onValueChange={(value) =>
                  onRescheduleScreeningConfigChange({
                    ...rescheduleScreeningConfig,
                    urgencyLevel: value as 'low' | 'medium' | 'high'
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder='Select urgency' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='low'>Low</SelectItem>
                  <SelectItem value='medium'>Medium</SelectItem>
                  <SelectItem value='high'>High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='rescheduleReason' className='text-xs'>
                Reason (optional)
              </Label>
              <Input
                id='rescheduleReason'
                placeholder='e.g., Interviewer unavailable, Schedule conflict...'
                value={rescheduleScreeningConfig.reason || ''}
                onChange={(e) =>
                  onRescheduleScreeningConfigChange({
                    ...rescheduleScreeningConfig,
                    reason: e.target.value
                  })
                }
              />
              <p className='text-muted-foreground text-[11px]'>
                Defaults to &quot;Rescheduled via bulk action&quot; if left
                empty
              </p>
            </div>
          </div>
        </div>
      )}

            {selectedAction === 'ADD_TO_ASSESSMENT' && (
                <AddToAssessmentConfigForm
                    config={assessmentConfig}
                    onChange={onAssessmentConfigChange}
                />
            )}
        </div>
    );
}

interface AdvanceStageConfigFormProps {
    config: AdvanceStageConfig;
    onChange: (config: AdvanceStageConfig) => void;
}

function AdvanceStageConfigForm({ config, onChange }: AdvanceStageConfigFormProps) {
    return (
        <div className="space-y-4">
            <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                <div className="flex items-start gap-3">
                    <ArrowRight className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-green-700 dark:text-green-400">
                            Advance Stage
                        </p>
                        <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                            Candidates will be moved to the next stage in their hiring flow.
                            Their current in-progress stage will be skipped with optional score and feedback.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <Label className="text-xs">Stage Score (optional)</Label>
                    <span className="text-xs font-medium text-muted-foreground">
                        {config.stageScore !== undefined ? `${config.stageScore}%` : 'Not set'}
                    </span>
                </div>
                <Slider
                    value={[config.stageScore ?? 0]}
                    onValueChange={([value]) =>
                        onChange({
                            ...config,
                            stageScore: value
                        })
                    }
                    max={100}
                    step={5}
                    className="py-2"
                />
                <p className="text-[11px] text-muted-foreground">
                    Set a score for the candidates&apos; current level before advancing.
                </p>
            </div>

            <div className="space-y-2">
                <Label htmlFor="feedback" className="text-xs">
                    Feedback Notes (optional)
                </Label>
                <Textarea
                    id="feedback"
                    placeholder="Add notes about this advancement..."
                    value={config.feedbackNotes}
                    onChange={(e) => onChange({ ...config, feedbackNotes: e.target.value })}
                    className="min-h-[80px] resize-none"
                />
            </div>
        </div>
    );
}

interface AddToAssessmentConfigFormProps {
    config: AddToAssessmentConfig;
    onChange: (config: AddToAssessmentConfig) => void;
}

function AddToAssessmentConfigForm({ config, onChange }: AddToAssessmentConfigFormProps) {
    return (
        <div className="space-y-4">
            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                <div className="flex items-start gap-3">
                    <ClipboardCheck className="h-5 w-5 text-amber-500 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                            Assessment Invitations
                        </p>
                        <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">
                            Candidates will be added to the configured assessment and receive
                            invitation emails. Each candidate must have a valid email address.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <Checkbox
                        id="useJobAssessment"
                        checked={config.useJobAssessment}
                        onCheckedChange={(checked) =>
                            onChange({
                                ...config,
                                useJobAssessment: checked === true
                            })
                        }
                    />
                    <Label htmlFor="useJobAssessment" className="text-xs cursor-pointer">
                        Use assessment configured in job settings
                    </Label>
                </div>

                {!config.useJobAssessment && (
                    <div className="space-y-2">
                        <Label className="text-xs">Custom Assessment ID</Label>
                        <Input
                            type="number"
                            placeholder="Enter assessment ID"
                            value={config.assessmentId || ''}
                            onChange={(e) =>
                                onChange({
                                    ...config,
                                    assessmentId: e.target.value ? parseInt(e.target.value) : undefined
                                })
                            }
                        />
                    </div>
                )}

                <div className="flex items-center gap-2">
                    <Checkbox
                        id="sendInvitation"
                        checked={config.sendInvitation}
                        onCheckedChange={(checked) =>
                            onChange({
                                ...config,
                                sendInvitation: checked === true
                            })
                        }
                    />
                    <Label htmlFor="sendInvitation" className="text-xs cursor-pointer">
                        Send invitation email to candidates
                    </Label>
                </div>
            </div>
        </div>
    );
}
