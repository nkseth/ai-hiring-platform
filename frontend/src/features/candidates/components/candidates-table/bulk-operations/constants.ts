import {
  ArrowRight,
  Mail,
  Download,
  Archive,
  Users,
  Phone,
  PhoneOff,
  PhoneForwarded,
  ClipboardCheck
} from 'lucide-react';
import type { BulkActionType } from './types';

export const ACTION_ICONS: Record<
  BulkActionType,
  React.ComponentType<{ className?: string }>
> = {
  ADVANCE_STAGE: ArrowRight,
  SEND_NOTIFICATION: Mail,
  EXPORT_DATA: Download,
  ARCHIVE_CANDIDATES: Archive,
  SCHEDULE_INTERVIEW: Users,
  SCHEDULE_SCREENING_CALL: Phone,
  CANCEL_SCREENING_CALL: PhoneOff,
  RESCHEDULE_SCREENING_CALL: PhoneForwarded,
  ADD_TO_ASSESSMENT: ClipboardCheck
};

export const ACTION_COLORS: Record<
  BulkActionType,
  { bg: string; border: string; text: string; hover: string }
> = {
  ADVANCE_STAGE: {
    bg: 'bg-green-500/10',
    border: 'border-green-500',
    text: 'text-green-600 dark:text-green-400',
    hover: 'hover:border-green-500/50 hover:bg-green-500/5'
  },
  ARCHIVE_CANDIDATES: {
    bg: 'bg-slate-500/10',
    border: 'border-slate-500',
    text: 'text-slate-600 dark:text-slate-400',
    hover: 'hover:border-slate-500/50 hover:bg-slate-500/5'
  },
  SEND_NOTIFICATION: {
    bg: 'bg-blue-500/10',
    border: 'border-blue-500',
    text: 'text-blue-600 dark:text-blue-400',
    hover: 'hover:border-blue-500/50 hover:bg-blue-500/5'
  },
  EXPORT_DATA: {
    bg: 'bg-purple-500/10',
    border: 'border-purple-500',
    text: 'text-purple-600 dark:text-purple-400',
    hover: 'hover:border-purple-500/50 hover:bg-purple-500/5'
  },
  SCHEDULE_INTERVIEW: {
    bg: 'bg-orange-500/10',
    border: 'border-orange-500',
    text: 'text-orange-600 dark:text-orange-400',
    hover: 'hover:border-orange-500/50 hover:bg-orange-500/5'
  },
  SCHEDULE_SCREENING_CALL: {
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500',
    text: 'text-cyan-600 dark:text-cyan-400',
    hover: 'hover:border-cyan-500/50 hover:bg-cyan-500/5'
  },
  CANCEL_SCREENING_CALL: {
    bg: 'bg-red-500/10',
    border: 'border-red-500',
    text: 'text-red-600 dark:text-red-400',
    hover: 'hover:border-red-500/50 hover:bg-red-500/5'
  },
  RESCHEDULE_SCREENING_CALL: {
    bg: 'bg-teal-500/10',
    border: 'border-teal-500',
    text: 'text-teal-600 dark:text-teal-400',
    hover: 'hover:border-teal-500/50 hover:bg-teal-500/5'
  },
  ADD_TO_ASSESSMENT: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
    hover: 'hover:border-amber-500/50 hover:bg-amber-500/5'
  }
};

// Define which filter fields are available per action type
export type FilterField = 'stage' | 'minScore';

export const ACTION_FILTER_FIELDS: Record<BulkActionType, FilterField[]> = {
  SCHEDULE_SCREENING_CALL: ['minScore'],
  CANCEL_SCREENING_CALL: [],
  RESCHEDULE_SCREENING_CALL: [],
  ADVANCE_STAGE: ['stage'],
  SEND_NOTIFICATION: ['stage', 'minScore'],
  SCHEDULE_INTERVIEW: ['stage', 'minScore'],
  ADD_TO_ASSESSMENT: ['minScore'],
  EXPORT_DATA: ['stage', 'minScore'],
  ARCHIVE_CANDIDATES: ['stage', 'minScore'],
};

// Map action types to their previous stage for score filtering
export const ACTION_PREVIOUS_STAGE: Record<BulkActionType, string | null> = {
  SCHEDULE_SCREENING_CALL: 'SOURCING',
  CANCEL_SCREENING_CALL: null,
  RESCHEDULE_SCREENING_CALL: null,
  ADVANCE_STAGE: null,
  SEND_NOTIFICATION: null,
  SCHEDULE_INTERVIEW: null,
  ADD_TO_ASSESSMENT: 'SCREENING',
  EXPORT_DATA: null,
  ARCHIVE_CANDIDATES: null,
};
