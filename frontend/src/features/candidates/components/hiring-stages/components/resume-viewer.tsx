'use client';

import { useState, useEffect } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { viewCandidateResume } from '@/lib/actions/candidate';
import { useTranslation } from '@/components/providers/i18n-provider';

interface ResumeViewerProps {
  candidateId: string;
  candidateName: string;
}

export function ResumeViewer({ candidateId, candidateName }: ResumeViewerProps) {
  const { t } = useTranslation();
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchResume = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const response = await viewCandidateResume(candidateId);
        
        // Handle error response
        if (response.error || !response.success) {
          setError(typeof response.error === 'string' ? response.error : 'Failed to load resume');
          return;
        }
        
        // Access resumeUrl from nested data property
        if (response.data?.data?.resumeUrl) {
          setResumeUrl(response.data.data.resumeUrl);
        } else if (response.data?.resumeUrl) {
          setResumeUrl(response.data.resumeUrl);
        } else {
          setError('Resume URL not available');
        }
      } catch (err) {
        setError('An unexpected error occurred');
      } finally {
        setIsLoading(false);
      }
    };

    fetchResume();
  }, [candidateId]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Loader2 className="h-12 w-12 animate-spin text-blue-500 mb-4" />
        <p className="text-foreground text-lg font-medium">
          {t('candidateReports.stageDetailsDialog.resume.loading')}
        </p>
        <p className="text-muted-foreground text-sm mt-2">
          {t('candidateReports.stageDetailsDialog.resume.loadingDescription')}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
          <FileText className="h-8 w-8 text-red-600 dark:text-red-400" />
        </div>
        <p className="text-foreground text-lg font-medium mb-2">
          {t('candidateReports.stageDetailsDialog.resume.error')}
        </p>
        <p className="text-muted-foreground text-sm">
          {error}
        </p>
      </div>
    );
  }

  if (!resumeUrl) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
          <FileText className="h-8 w-8 text-gray-400" />
        </div>
        <p className="text-foreground text-lg font-medium mb-2">
          {t('candidateReports.stageDetailsDialog.resume.noResume')}
        </p>
        <p className="text-muted-foreground text-sm">
          {t('candidateReports.stageDetailsDialog.resume.noResumeDescription')}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-[calc(100vh-300px)] min-h-[700px]">
      <iframe
        src={`https://docs.google.com/viewer?url=${encodeURIComponent(resumeUrl)}&embedded=true`}
        className="w-full h-full border-0 rounded-lg shadow-sm"
        title={`${candidateName}'s Resume`}
        allow="fullscreen"
      />
    </div>
  );
}
