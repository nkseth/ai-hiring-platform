// Status repair utility for candidate progress tracking (flat hiring flow)

/**
 * API endpoints for repairing candidate progress status inconsistencies
 * @param {Object} fastify - Fastify instance
 */
async function candidateProgressRepairRoutes(fastify) {
    const { prisma } = fastify;

    /**
     * Fix inconsistent status for a candidate's progress.
     * Marks stages COMPLETED when they have successful attempts but status is still IN_PROGRESS.
     */
    fastify.post('/candidate-progress/:jobUserId/fix-status', {
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership]
    }, async (request, reply) => {
        const { jobUserId } = request.params;
        const { forceComplete } = request.query;

        try {
            const jobUser = await prisma.jobUser.findFirst({
                where: {
                    id: parseInt(jobUserId),
                    organizationId: request.user.currentOrganizationId
                }
            });

            if (!jobUser) {
                return reply.code(404).send({ error: 'Candidate not found or not part of this organization' });
            }

            const candidateProgress = await prisma.candidateProgress.findUnique({
                where: { jobUserId: parseInt(jobUserId) },
                include: {
                    stageProgressItems: {
                        include: {
                            stage: true,
                            attempts: true
                        }
                    },
                    currentStage: true
                }
            });

            if (!candidateProgress) {
                return reply.code(404).send({ error: 'Candidate progress not found' });
            }

            const stageRepairs = [];
            let anyFixes = false;

            for (const stageProgress of candidateProgress.stageProgressItems) {
                const hasSuccessfulAttempts = (stageProgress.attempts || []).some(
                    (attempt) => attempt.status === 'COMPLETED'
                );

                const shouldComplete =
                    (hasSuccessfulAttempts && stageProgress.status !== 'COMPLETED') ||
                    (forceComplete === 'true' && stageProgress.status !== 'COMPLETED');

                if (shouldComplete) {
                    await prisma.stageProgress.update({
                        where: { id: stageProgress.id },
                        data: {
                            status: 'COMPLETED',
                            completedAt: new Date()
                        }
                    });

                    stageRepairs.push({
                        stageId: stageProgress.stageId,
                        stageName: stageProgress.stage?.stageName || stageProgress.name,
                        oldStatus: stageProgress.status,
                        newStatus: 'COMPLETED',
                        reason: hasSuccessfulAttempts ? 'successful_attempts' : 'forceComplete'
                    });
                    anyFixes = true;
                }
            }

            return reply.send({
                success: true,
                anyFixes,
                stageRepairs,
                message: anyFixes
                    ? `Repaired ${stageRepairs.length} stage(s)`
                    : 'No status inconsistencies found'
            });
        } catch (error) {
            console.error('Error repairing candidate progress:', error);
            return reply.code(500).send({ error: 'Failed to repair candidate progress', details: error.message });
        }
    });

    /**
     * Preview repair without applying changes
     */
    fastify.get('/candidate-progress/:jobUserId/check-status', {
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership]
    }, async (request, reply) => {
        const { jobUserId } = request.params;

        try {
            const candidateProgress = await prisma.candidateProgress.findUnique({
                where: { jobUserId: parseInt(jobUserId) },
                include: {
                    stageProgressItems: {
                        include: {
                            stage: true,
                            attempts: {
                                select: { id: true, status: true, attemptScore: true }
                            }
                        }
                    },
                    currentStage: true
                }
            });

            if (!candidateProgress) {
                return reply.code(404).send({ error: 'Candidate progress not found' });
            }

            const issues = [];
            for (const sp of candidateProgress.stageProgressItems) {
                const hasCompletedAttempt = (sp.attempts || []).some(a => a.status === 'COMPLETED');
                if (hasCompletedAttempt && sp.status !== 'COMPLETED') {
                    issues.push({
                        stageProgressId: sp.id,
                        stageName: sp.stage?.stageName || sp.name,
                        status: sp.status,
                        completedAttempts: sp.attempts.filter(a => a.status === 'COMPLETED').length
                    });
                }
            }

            return reply.send({
                candidateProgressId: candidateProgress.id,
                currentStage: candidateProgress.currentStage,
                issues,
                stageProgressItems: candidateProgress.stageProgressItems
            });
        } catch (error) {
            console.error('Error checking candidate progress:', error);
            return reply.code(500).send({ error: 'Failed to check candidate progress', details: error.message });
        }
    });
}

export default candidateProgressRepairRoutes;
