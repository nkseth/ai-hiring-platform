/**
 * Handler: ARCHIVE_CANDIDATES
 * Soft-deletes candidates by setting deletedAt timestamp.
 */

import { getLogger } from '../../logging/logger.js';
const logger = getLogger('bulkActions', 'archiveCandidates');

export async function handleArchiveCandidates(candidate, config, _bulkAction, context) {
  const { prisma } = context;
  const { reason } = config;

  if (candidate.deletedAt) {
    throw new Error(`Candidate ${candidate.id} is already archived`);
  }

  await prisma.jobUser.update({
    where: { id: candidate.id },
    data: { deletedAt: new Date() },
  });

  // Log the archive action for audit trail
  try {
    await prisma.auditLog.create({
      data: {
        action: 'ARCHIVE_CANDIDATE',
        entityType: 'JOB_USER',
        entityId: candidate.id,
        organizationId: _bulkAction.organizationId,
        performedBy: _bulkAction.createdBy,
        metadata: {
          reason: reason || 'No reason provided',
          bulkActionId: _bulkAction.id,
          candidateName: candidate.name || `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
        },
      },
    });
  } catch (auditError) {
    logger.warn(`[ARCHIVE] Failed to create audit log for candidate ${candidate.id}:`, auditError.message);
  }

  return { archived: true, candidateId: candidate.id };
}
