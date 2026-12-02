import { UseFormReturn } from 'react-hook-form';
import { FormData } from '../create-job/types';

export interface CompletionStatus {
  canPublish: boolean;
  completionPercentage: number;
  missingFields?: string[];
}

export interface JobDraftEditorProps {
  job: any;
  form: UseFormReturn<FormData>;
  completionStatus: CompletionStatus | null;
  isPublishing: boolean;
  showPublishDialog: boolean;
  setShowPublishDialog: (show: boolean) => void;
  onPublish: () => Promise<void>;
}

export interface DraftFormProps {
  form: UseFormReturn<FormData>;
  job: any;
}
