'use client';

import * as React from 'react';
import {
  ArrowRight,
  Mail,
  Download,
  Archive,
  Users,
  Phone,
  PhoneOff,
  PhoneForwarded,
  ClipboardCheck,
  Zap,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Timer,
  Briefcase,
  CircleDot
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { BulkActionResponse } from '@/lib/actions/bulk-operations';
import { formatDistanceToNow, format, differenceInSeconds } from 'date-fns';
import { useTranslation } from '@/components/providers/i18n-provider';

// ─── Configuration Maps ─────────────────────────────────────────────────────

const ACTION_CONFIG: Record<
  string,
  {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    color: string;
    accent: string;
    accentMuted: string;
  }
> = {
  ADVANCE_STAGE: {
    icon: ArrowRight,
    label: 'Advance Stage',
    color: 'text-emerald-500',
    accent: 'bg-emerald-500',
    accentMuted: 'bg-emerald-500/10'
  },
  SEND_NOTIFICATION: {
    icon: Mail,
    label: 'Send Notification',
    color: 'text-blue-500',
    accent: 'bg-blue-500',
    accentMuted: 'bg-blue-500/10'
  },
  EXPORT_DATA: {
    icon: Download,
    label: 'Export Data',
    color: 'text-violet-500',
    accent: 'bg-violet-500',
    accentMuted: 'bg-violet-500/10'
  },
  ARCHIVE_CANDIDATES: {
    icon: Archive,
    label: 'Archive Candidates',
    color: 'text-slate-400',
    accent: 'bg-slate-400',
    accentMuted: 'bg-slate-400/10'
  },
  SCHEDULE_SCREENING_CALL: {
    icon: Phone,
    label: 'Schedule Screening Call',
    color: 'text-cyan-500',
    accent: 'bg-cyan-500',
    accentMuted: 'bg-cyan-500/10'
  },
  CANCEL_SCREENING_CALL: {
    icon: PhoneOff,
    label: 'Cancel Screening Call',
    color: 'text-rose-500',
    accent: 'bg-rose-500',
    accentMuted: 'bg-rose-500/10'
  },
  RESCHEDULE_SCREENING_CALL: {
    icon: PhoneForwarded,
    label: 'Reschedule Screening Call',
    color: 'text-teal-500',
    accent: 'bg-teal-500',
    accentMuted: 'bg-teal-500/10'
  },
  ADD_TO_ASSESSMENT: {
    icon: ClipboardCheck,
    label: 'Add to Assessment',
    color: 'text-amber-500',
    accent: 'bg-amber-500',
    accentMuted: 'bg-amber-500/10'
  }
};

const STATUS_CONFIG: Record<
  string,
  {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    color: string;
    dotColor: string;
    badgeClass: string;
    pulse?: boolean;
  }
> = {
  PENDING: {
    icon: Clock,
    label: 'Pending',
    color: 'text-yellow-500',
    dotColor: 'bg-yellow-500',
    badgeClass:
      'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20'
  },
  QUEUED: {
    icon: Clock,
    label: 'Queued',
    color: 'text-blue-500',
    dotColor: 'bg-blue-500',
    badgeClass:
      'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
  },
  IN_PROGRESS: {
    icon: Loader2,
    label: 'In Progress',
    color: 'text-indigo-500',
    dotColor: 'bg-indigo-500',
    badgeClass:
      'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    pulse: true
  },
  COMPLETED: {
    icon: CheckCircle2,
    label: 'Completed',
    color: 'text-emerald-500',
    dotColor: 'bg-emerald-500',
    badgeClass:
      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
  },
  FAILED: {
    icon: XCircle,
    label: 'Failed',
    color: 'text-red-500',
    dotColor: 'bg-red-500',
    badgeClass: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
  },
  CANCELLED: {
    icon: XCircle,
    label: 'Cancelled',
    color: 'text-gray-400',
    dotColor: 'bg-gray-400',
    badgeClass:
      'bg-gray-500/10 text-gray-500 dark:text-gray-400 border-gray-500/20'
  }
};

// ─── Main Component ──────────────────────────────────────────────────────────

interface BulkActionDetailProps {
  bulkAction: BulkActionResponse;
  jobTitle: string;
}

export function BulkActionDetail({
  bulkAction,
  jobTitle
}: BulkActionDetailProps) {
  const [errorsExpanded, setErrorsExpanded] = React.useState(false);
  const { t } = useTranslation();

  const actionCfg = ACTION_CONFIG[bulkAction.actionType] || {
    icon: Zap,
    label: bulkAction.actionType,
    color: 'text-foreground',
    accent: 'bg-primary',
    accentMuted: 'bg-primary/10'
  };
  const statusCfg = STATUS_CONFIG[bulkAction.status] || STATUS_CONFIG.PENDING;
  const StatusIcon = statusCfg.icon;
  const Icon = actionCfg.icon;

  const progress =
    bulkAction.totalCount > 0
      ? Math.round((bulkAction.processedCount / bulkAction.totalCount) * 100)
      : 0;

  const successRate =
    bulkAction.processedCount > 0
      ? Math.round((bulkAction.successCount / bulkAction.processedCount) * 100)
      : 0;

  const duration = React.useMemo(() => {
    if (!bulkAction.startedAt) return null;
    const start = new Date(bulkAction.startedAt);
    const end = bulkAction.completedAt
      ? new Date(bulkAction.completedAt)
      : new Date();
    const secs = differenceInSeconds(end, start);
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    const remSecs = secs % 60;
    if (mins < 60) return `${mins}m ${remSecs}s`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  }, [bulkAction.startedAt, bulkAction.completedAt]);

  const hasErrors = bulkAction.errors && bulkAction.errors.length > 0;
  const visibleErrors = errorsExpanded
    ? bulkAction.errors
    : bulkAction.errors?.slice(0, 3);

  return (
    <div className='space-y-6'>
      {/* ── Overview Section ────────────────────────────── */}
      <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
        {/* Status */}
        <StatCard
          label={t('bulkActions.table.status')}
          icon={
            <StatusIcon
              className={cn(
                'h-4 w-4',
                statusCfg.color,
                bulkAction.status === 'IN_PROGRESS' && 'animate-spin'
              )}
            />
          }
        >
          <div className='mt-1 flex items-center gap-2'>
            <Badge
              variant='outline'
              className={cn('border text-xs font-medium', statusCfg.badgeClass)}
            >
              {statusCfg.pulse && (
                <span
                  className={cn(
                    'mr-1.5 h-1.5 w-1.5 animate-pulse rounded-full',
                    statusCfg.dotColor
                  )}
                />
              )}
              {t(`bulkActions.status.${bulkAction.status.toLowerCase()}`)}
            </Badge>
          </div>
        </StatCard>

        {/* Candidates */}
        <StatCard
          label={t('bulkActions.table.name')}
          icon={<Users className='text-muted-foreground h-4 w-4' />}
        >
          <p className='mt-1 text-2xl font-semibold tracking-tight'>
            {bulkAction.totalCount}
          </p>
        </StatCard>

        {/* Duration */}
        <StatCard
          label='Duration'
          icon={<Timer className='text-muted-foreground h-4 w-4' />}
        >
          <p className='mt-1 text-2xl font-semibold tracking-tight'>
            {duration || '—'}
          </p>
        </StatCard>

        {/* Success Rate */}
        <StatCard
          label={t('bulkActions.progress.successRate')}
          icon={
            <TrendingUp
              className={cn(
                'h-4 w-4',
                bulkAction.processedCount === 0
                  ? 'text-muted-foreground'
                  : successRate >= 80
                    ? 'text-emerald-500'
                    : successRate >= 50
                      ? 'text-yellow-500'
                      : 'text-red-500'
              )}
            />
          }
        >
          <p
            className={cn(
              'mt-1 text-2xl font-semibold tracking-tight',
              bulkAction.processedCount === 0
                ? 'text-muted-foreground'
                : successRate >= 80
                  ? 'text-emerald-500'
                  : successRate >= 50
                    ? 'text-yellow-500'
                    : 'text-red-500'
            )}
          >
            {bulkAction.processedCount > 0 ? `${successRate}%` : '—'}
          </p>
        </StatCard>
      
        {/* Candidates */}
        <StatCard
          label='Candidates'
          icon={<Users className='text-muted-foreground h-4 w-4' />}
        >
          <p className='mt-1 text-2xl font-semibold tracking-tight'>
            {bulkAction.totalCount}
          </p>
        </StatCard>

        {/* Duration */}
        <StatCard
          label='Duration'
          icon={<Timer className='text-muted-foreground h-4 w-4' />}
        >
          <p className='mt-1 text-2xl font-semibold tracking-tight'>
            {duration || '—'}
          </p>
        </StatCard>

        {/* Success Rate */}
        <StatCard
          label='Success Rate'
          icon={
            <TrendingUp
              className={cn(
                'h-4 w-4',
                bulkAction.processedCount === 0
                  ? 'text-muted-foreground'
                  : successRate >= 80
                    ? 'text-emerald-500'
                    : successRate >= 50
                      ? 'text-yellow-500'
                      : 'text-red-500'
              )}
            />
          }
        >
          <p
            className={cn(
              'mt-1 text-2xl font-semibold tracking-tight',
              bulkAction.processedCount === 0
                ? 'text-muted-foreground'
                : successRate >= 80
                  ? 'text-emerald-500'
                  : successRate >= 50
                    ? 'text-yellow-500'
                    : 'text-red-500'
            )}
          >
            {bulkAction.processedCount > 0 ? `${successRate}%` : '—'}
          </p>
        </StatCard>
      </div>

      {/* ── Action Info + Progress ─────────────────────────────── */}
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-5'>
        {/* Action Details */}
        <div className='bg-card space-y-5 rounded-xl border p-5 lg:col-span-2'>
          <div className='flex items-center gap-3'>
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                actionCfg.accentMuted
              )}
            >
              <Icon className={cn('h-5 w-5', actionCfg.color)} />
            </div>
            <div className='min-w-0'>
              <p className='truncate text-sm font-semibold'>
                {t(`bulkActions.types.${bulkAction.actionType.toLowerCase()}`) || actionCfg.label}
              </p>
              <p className='text-muted-foreground truncate text-xs'>
                {bulkAction.name}
              </p>
            </div>
          </div>

          <div className='bg-border h-px' />

          <div className='space-y-3'>
            <InfoRow
              icon={<Briefcase className='h-3.5 w-3.5' />}
              label='Job'
              value={jobTitle}
            />
            <InfoRow
              icon={<Users className='h-3.5 w-3.5' />}
              label='Total Candidates'
              value={String(bulkAction.totalCount)}
            />
            <InfoRow
              icon={<CircleDot className='h-3.5 w-3.5' />}
              label='Action ID'
              value={`#${bulkAction.id}`}
              mono
            />
            {bulkAction.bullJobId && (
              <InfoRow
                icon={<Zap className='h-3.5 w-3.5' />}
                label='Worker ID'
                value={bulkAction.bullJobId}
                mono
              />
            )}
          </div>
        </div>

        {/* Progress */}
        <div className='bg-card space-y-5 rounded-xl border p-5 lg:col-span-3'>
          <div className='flex items-center justify-between'>
            <p className='text-sm font-semibold'>{t('bulkActions.table.progress')}</p>
            <span className='text-muted-foreground font-mono text-xs'>
              {bulkAction.processedCount}/{bulkAction.totalCount}
            </span>
          </div>

          {/* Linear progress bar */}
          <div className='space-y-2'>
            <div className='bg-muted h-2 w-full overflow-hidden rounded-full'>
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-700 ease-out',
                  bulkAction.status === 'FAILED'
                    ? 'bg-red-500'
                    : bulkAction.status === 'COMPLETED'
                      ? 'bg-emerald-500'
                      : actionCfg.accent
                )}
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className='flex items-center justify-between'>
              <span className='text-muted-foreground text-xs'>
                {progress}% complete
              </span>
              {bulkAction.status === 'IN_PROGRESS' && (
                <span className='text-muted-foreground flex items-center gap-1 text-xs'>
                  <Loader2 className='h-3 w-3 animate-spin' />
                  {t('bulkActions.status.processing')}
                </span>
              )}
            </div>
          </div>

          <div className='bg-border h-px' />

            {/* Stats grid */}
            <div className='grid grid-cols-3 gap-4'>
              <ProgressStat
                label={t('bulkActions.progress.processed')}
                value={bulkAction.successCount}
                total={bulkAction.totalCount}
                dotColor='bg-emerald-500'
              />
              <ProgressStat
                label={t('bulkActions.status.failed')}
                value={bulkAction.failedCount}
                total={bulkAction.totalCount}
                dotColor='bg-red-500'
              />
              <ProgressStat
                label={t('bulkActions.progress.total')}
                value={bulkAction.totalCount - bulkAction.processedCount}
                total={bulkAction.totalCount}
                dotColor='bg-muted-foreground/50'
              />
            </div>
        </div>
      </div>

      {/* ── Timeline ────────────────────────────────────────── */}
      <div className='bg-card rounded-xl border p-5'>
        <p className='mb-5 text-sm font-semibold'>Timeline</p>
        <div className='relative'>
          {/* Vertical line */}
          <div className='bg-border absolute top-2 bottom-2 left-[9px] w-px' />

          <div className='space-y-5'>
            <TimelineItem
              label={t('bulkActions.timeline.created') || 'Created'}
              date={bulkAction.createdAt}
              dotColor='bg-primary'
              isCompleted
            />
            {bulkAction.startedAt && (
              <TimelineItem
                label={t('bulkActions.timeline.started') || 'Started'}
                date={bulkAction.startedAt}
                dotColor='bg-blue-500'
                isCompleted
              />
            )}
            {bulkAction.status === 'IN_PROGRESS' && !bulkAction.completedAt && (
              <TimelineItem
                label={t('bulkActions.timeline.processing') || 'Processing'}
                dotColor='bg-indigo-500'
                isActive
              />
            )}
            {bulkAction.completedAt && (
              <TimelineItem
                label={
                  bulkAction.status === 'FAILED'
                    ? t('bulkActions.status.failed')
                    : bulkAction.status === 'CANCELLED'
                      ? t('bulkActions.status.cancelled')
                      : t('bulkActions.status.completed')
                }
                date={bulkAction.completedAt}
                dotColor={
                  bulkAction.status === 'FAILED'
                    ? 'bg-red-500'
                    : bulkAction.status === 'CANCELLED'
                      ? 'bg-gray-400'
                      : 'bg-emerald-500'
                }
                isCompleted
              />
            )}
          </div>
        </div>
      </div>

      {/* ── Errors Section ──────────────────────────────────── */}
      {hasErrors && (
        <div className='bg-card overflow-hidden rounded-xl border border-red-500/20'>
          <div className='flex items-center justify-between border-b border-red-500/10 bg-red-500/5 px-5 py-4'>
            <div className='flex items-center gap-2'>
              <AlertTriangle className='h-4 w-4 text-red-500' />
              <p className='text-sm font-semibold text-red-600 dark:text-red-400'>
                {bulkAction.errors!.length} Error
                {bulkAction.errors!.length !== 1 ? 's' : ''}
              </p>
            </div>
            {bulkAction.errors!.length > 3 && (
              <button
                onClick={() => setErrorsExpanded(!errorsExpanded)}
                className='flex items-center gap-1 text-xs text-red-500 transition-colors hover:text-red-400'
              >
                {errorsExpanded ? (
                  <>
                    Show less <ChevronUp className='h-3 w-3' />
                  </>
                ) : (
                  <>
                    Show all ({bulkAction.errors!.length}){' '}
                    <ChevronDown className='h-3 w-3' />
                  </>
                )}
              </button>
            )}
          </div>
          <div className='max-h-80 space-y-2 overflow-y-auto px-5 py-4'>
            {visibleErrors?.map((error, index) => (
              <div
                key={index}
                className='flex items-start gap-3 rounded-lg border border-red-500/10 bg-red-500/5 px-3 py-2.5'
              >
                <span className='mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500/10'>
                  <XCircle className='h-3 w-3 text-red-500' />
                </span>
                <div className='min-w-0 flex-1'>
                  <div className='flex items-center gap-2'>
                    <span className='text-xs font-medium'>
                      Candidate #{error.candidateId}
                    </span>
                    {error.timestamp && (
                      <span className='text-muted-foreground text-[11px]'>
                        {format(new Date(error.timestamp), 'h:mm:ss a')}
                      </span>
                    )}
                  </div>
                  <p className='mt-0.5 text-xs leading-relaxed break-words text-red-500'>
                    {error.error}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({
  label,
  icon,
  children
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className='bg-card rounded-xl border px-4 py-4'>
      <div className='text-muted-foreground flex items-center gap-2'>
        {icon}
        <span className='text-xs font-medium'>{label}</span>
      </div>
      {children}
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
  mono
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className='flex items-center justify-between'>
      <div className='text-muted-foreground flex items-center gap-2'>
        {icon}
        <span className='text-xs'>{label}</span>
      </div>
      <span
        className={cn(
          'max-w-[200px] truncate text-xs font-medium',
          mono && 'text-muted-foreground font-mono text-[11px]'
        )}
      >
        {value}
      </span>
    </div>
  );
}

function ProgressStat({
  label,
  value,
  total,
  dotColor
}: {
  label: string;
  value: number;
  total: number;
  dotColor: string;
}) {
  return (
    <div className='space-y-1'>
      <div className='flex items-center gap-1.5'>
        <span className={cn('h-2 w-2 shrink-0 rounded-full', dotColor)} />
        <span className='text-muted-foreground text-xs'>{label}</span>
      </div>
      <div className='flex items-baseline gap-1 pl-3.5'>
        <span className='text-lg font-semibold tracking-tight'>{value}</span>
        <span className='text-muted-foreground text-xs'>/ {total}</span>
      </div>
    </div>
  );
}

function TimelineItem({
  label,
  date,
  dotColor,
  isCompleted,
  isActive
}: {
  label: string;
  date?: string;
  dotColor: string;
  isCompleted?: boolean;
  isActive?: boolean;
}) {
  return (
    <div className='relative flex items-start gap-3 pl-0'>
      {/* Dot */}
      <div className='relative z-10 mt-0.5'>
        <div
          className={cn(
            'ring-card flex h-[18px] w-[18px] items-center justify-center rounded-full ring-4',
            dotColor
          )}
        >
          {isCompleted && <CheckCircle2 className='h-3 w-3 text-white' />}
          {isActive && <Loader2 className='h-3 w-3 animate-spin text-white' />}
        </div>
        {isActive && (
          <span
            className={cn(
              'absolute inset-0 animate-ping rounded-full opacity-25',
              dotColor
            )}
          />
        )}
      </div>
      {/* Content */}
      <div className='pb-0'>
        <p className='text-sm leading-tight font-medium'>{label}</p>
        {date && (
          <div className='mt-0.5 flex items-center gap-2'>
            <span className='text-muted-foreground text-xs'>
              {format(new Date(date), 'MMM d, yyyy · h:mm a')}
            </span>
            <span className='text-muted-foreground/60 text-[11px]'>
              ({formatDistanceToNow(new Date(date), { addSuffix: true })})
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
