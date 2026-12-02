'use client';

import { useSession } from 'next-auth/react';
import { useMemo } from 'react';
import { JobRequestStatus } from '@/types/job-request';
import { StageType } from '@/types/job';
import { usePermissions } from '@/hooks/use-permissions';

export interface JobRequestPermissions {
  // Role flags - simplified to org roles only
  isCreatorOrMaintainer: boolean;

  // Edit permissions
  canEdit: boolean;
  canEditAutoProgression: boolean; // Auto-progression step (creator/maintainer only)

  // Action permissions
  canSubmit: boolean;
  canApproveReject: boolean;
  canPublish: boolean;

  // Step access - all users can navigate all their visible steps
  availableSteps: number[];

  // User info
  userId: number;
}

export function useJobRequestPermissions(
  jobRequest: any
): JobRequestPermissions {
  const { data: session } = useSession();
  const { hasPermission, isPlatformAdmin } = usePermissions();

  return useMemo(() => {
    const user = session?.user;
    const userId = user?.id ? parseInt(user.id) : 0;

    // RBAC: check jobs write permission (replaces legacy isCreator/isMaintainer check)
    const isCreatorOrMaintainer = isPlatformAdmin || hasPermission('jobs', 'write');

    // Handle both status and stage fields
    const currentStatus = jobRequest?.status || jobRequest?.stage;

    // Edit permissions based on status and role
    let canEdit = false;
    let canEditAutoProgression = false;

    // Check if request is in pending status (both REQUEST_PENDING and PENDING)
    const isPending = currentStatus === JobRequestStatus.PENDING ||
      currentStatus === StageType.REQUEST_PENDING;
    const isPublished = currentStatus === JobRequestStatus.PUBLISHED ||
      currentStatus === StageType.PUBLISHED;

    if (isPublished) {
      // Nobody can edit published requests
      canEdit = false;
      canEditAutoProgression = false;
    } else if (isCreatorOrMaintainer) {
      // Users with jobs:write can edit in all active stages (Draft, Pending, Approved, etc.)
      canEdit = true;
      canEditAutoProgression = true;
    } else {
      // Regular users cannot edit when status is REQUEST_PENDING
      // They can edit in all other statuses (DRAFT, REJECTED, etc.)
      canEdit = !isPending;
      canEditAutoProgression = false; // Regular users never have auto-progression access
    }

    // Action permissions
    // Submit button: All users in DRAFT or REJECTED status
    const canSubmit =
      (currentStatus === JobRequestStatus.DRAFT ||
        currentStatus === JobRequestStatus.REJECTED ||
        currentStatus === StageType.REQUEST_DRAFT ||
        currentStatus === StageType.REQUEST_REJECTED);

    // Approve/Reject buttons: Users with jobs:write in PENDING or UNDER_REVIEW status
    const canApproveReject =
      isCreatorOrMaintainer &&
      (currentStatus === JobRequestStatus.PENDING ||
        currentStatus === JobRequestStatus.UNDER_REVIEW ||
        currentStatus === StageType.REQUEST_PENDING);

    // Publish button: All users in APPROVED status
    const canPublish =
      (currentStatus === JobRequestStatus.APPROVED ||
        currentStatus === StageType.REQUEST_APPROVED);

    // Available steps based on role
    // Steps: 1=Workflow, 2=BasicInfo, 3=Description, 4=Questionnaire, 5=AutoProgression
    // All users can navigate between their available steps freely
    const availableSteps = isCreatorOrMaintainer
      ? [1, 2, 3, 4, 5] // Users with jobs:write see all steps including auto-progression
      : [1, 2, 3, 4];    // Regular users see basic steps only

    return {
      isCreatorOrMaintainer,
      canEdit,
      canEditAutoProgression,
      canSubmit,
      canApproveReject,
      canPublish,
      availableSteps,
      userId
    };
  }, [session, jobRequest, hasPermission, isPlatformAdmin]);
}
