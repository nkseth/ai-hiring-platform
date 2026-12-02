'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FileText, Settings, UserPlus } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { AssessmentDetailsDialog } from '../../assessment/components/assessment-details-dialog';
import { InviteCandidateDialog } from '../../assessment/components/invite-candidate-dialog';

interface CandidatesPageHeaderProps {
  assessment: any;
}

export function CandidatesPageHeader({
  assessment
}: CandidatesPageHeaderProps) {
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);

  if (!assessment) return null;

  return (
    <>
      <div className='flex items-center gap-2'>
        <LocaleLink
          href={`/dashboard/assessments/${assessment.assessment_id}/questions`}
        >
          <Button variant='outline' size='sm'>
            <FileText className='mr-2 h-4 w-4' />
            View Questions
          </Button>
        </LocaleLink>
        <Button
          variant='outline'
          size='sm'
          onClick={() => setDetailsDialogOpen(true)}
        >
          <Settings className='mr-2 h-4 w-4' />
          Assessment Details
        </Button>
        <Button size='sm' onClick={() => setInviteDialogOpen(true)}>
          <UserPlus className='mr-2 h-4 w-4' />
          Invite Candidate
        </Button>
      </div>

      <AssessmentDetailsDialog
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
        assessment={assessment}
      />

      <InviteCandidateDialog
        open={inviteDialogOpen}
        onOpenChange={setInviteDialogOpen}
        selectedAssessments={[assessment]}
        mode='single'
      />
    </>
  );
}
