'use client';

import { useRouter } from 'next/navigation';
import { memo, useMemo, useCallback } from 'react';
import { Briefcase, Mail, Phone, Award } from 'lucide-react';
import type { Candidate } from '@/types/candidate';
import { StatusBadge } from '../../status-badge';

interface CandidateInfoCellProps {
  candidate: Candidate;
}

function CandidateInfoCellComponent({ candidate }: CandidateInfoCellProps) {
  const router = useRouter();

  // Memoize expensive calculations
  const fullName = useMemo(() => {
    return (
      candidate.name ||
      (candidate.firstName && candidate.lastName
        ? `${candidate.firstName} ${candidate.lastName}`
        : candidate.firstName || candidate.lastName)
    );
  }, [candidate.name, candidate.firstName, candidate.lastName]);


  const contactInfo = candidate.email || '';
  const canViewProfile = candidate.stageStatus === 'APPLIED';

  return (
    <div className='flex min-w-[300px] items-center gap-3 py-2'>
      {/* <Avatar className={cn('h-10 w-10 ring-2 ring-white dark:ring-gray-800 ring-offset-2 ring-offset-background', getAvatarColor())}>
        <AvatarFallback className="text-white font-medium">{getInitials()}</AvatarFallback>
      </Avatar> */}

      <div className='min-w-0 flex-1 space-y-1'>
        {/* Name with conditional click handling */}
        <div className='flex items-center gap-2'>
          {canViewProfile ? (
            <button
              type='button'
              className='text-foreground truncate rounded text-base font-semibold '
              title={fullName || 'Unknown'}
            >
              {fullName || (
                <span className='text-muted-foreground italic'>Unknown</span>
              )}
            </button>
          ) : (
            <span
              className='text-foreground truncate text-base font-semibold'
              title={fullName || 'Unknown'}
            >
              {fullName || (
                <span className='text-muted-foreground italic'>Unknown</span>
              )}
            </span>
          )}

          {/* Risk badge */}
          {candidate.riskStatus && (
            <span className='ml-1'>
              <StatusBadge
                status={candidate.riskStatus}
                type='risk'
                tooltipText='Risk Assessment Rating'
                size='sm'
              />
            </span>
          )}
        </div>

        {/* Position & Company - with improved icons and layout */}
        {(candidate.currentPosition || candidate.currentCompany) && (
          <div className='flex items-center gap-2'>
            <Briefcase className='text-muted-foreground h-3.5 w-3.5 flex-shrink-0' />
            <span className='text-muted-foreground truncate text-sm'>
              {candidate.currentPosition}
              {candidate.currentPosition && candidate.currentCompany && ' at '}
              {candidate.currentCompany && (
                <span className='text-foreground font-medium'>
                  {candidate.currentCompany}
                </span>
              )}
            </span>
          </div>
        )}

        {/* Contact grid - email, phone, etc. */}
        <div className='grid grid-cols-1 gap-1'>
          {contactInfo && (
            <div className='flex items-center gap-2'>
              <Mail className='text-muted-foreground h-3.5 w-3.5 flex-shrink-0' />
              <span
                className='text-muted-foreground truncate text-sm'
                title={contactInfo}
              >
                {contactInfo}
              </span>
            </div>
          )}

          {candidate.phone && (
            <div className='flex items-center gap-2'>
              <Phone className='text-muted-foreground h-3.5 w-3.5 flex-shrink-0' />
              <span
                className='text-muted-foreground truncate text-sm'
                title={candidate.phone}
              >
                {candidate.phone}
              </span>
            </div>
          )}

          {/* If we have experience data */}
          {candidate.experience !== null &&
            candidate.experience !== undefined && (
              <div className='flex items-center gap-2'>
                <Award className='text-muted-foreground h-3.5 w-3.5 flex-shrink-0' />
                <span className='text-muted-foreground truncate text-sm'>
                  {candidate.experience}{' '}
                  {candidate.experience === 1 ? 'year' : 'years'} experience
                </span>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}

// Export memoized component for performance
export const CandidateInfoCell = memo(CandidateInfoCellComponent);
