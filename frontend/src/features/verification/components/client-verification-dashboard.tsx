'use client';

import { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { CongratulationsDialog } from '@/app/[locale]/dashboard/verification-required/congratulations-dialog';
import { VerificationHeader } from './verification-header';
import { VerificationProgress } from './verification-progress';
import { RequiredDocuments } from './required-documents';
import { VerificationTimeline } from './verification-timeline';
import type { VerificationStatus } from '../types';

interface ClientVerificationDashboardProps {
  status: VerificationStatus;
  onRefresh: () => void;
}

export const ClientVerificationDashboard = ({ 
  status, 
  onRefresh 
}: ClientVerificationDashboardProps) => {
  const [showCongratulations, setShowCongratulations] = useState(false);
  const [hasShownCongratulations, setHasShownCongratulations] = useState(false);

  // Trigger confetti and show congratulations when status changes to APPROVED
  useEffect(() => {
    if (status.status === 'APPROVED' && !hasShownCongratulations) {
      const triggerConfetti = () => {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      };
      triggerConfetti();
      toast.success('🎉 Congratulations! Your organization has been verified!');
      setShowCongratulations(true);
      setHasShownCongratulations(true);
    }
  }, [status.status, hasShownCongratulations]);

  return (
    <PageContainer>
      <CongratulationsDialog 
        open={showCongratulations} 
        onOpenChange={setShowCongratulations} 
      />
      
      <div className='mb-8 w-full space-y-8'>
        <VerificationHeader status={status} onRefresh={onRefresh} />

        <div className='w-full'>
          <VerificationProgress status={status} />
        </div>

        <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
          <RequiredDocuments status={status} />
          <VerificationTimeline status={status} />
        </div>
      </div>
    </PageContainer>
  );
};
