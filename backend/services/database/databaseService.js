/**
 * Database service with built-in caching for frequently accessed data
 */
import { cacheService } from './cacheService.js';

export class DatabaseService {
    constructor(prisma) {
        this.prisma = prisma;
    }

    /**
     * Get organization with caching
     */
    async getOrganization(id) {
        return cacheService.getOrSet('org', id, async () => {
            return await this.prisma.organizations.findUnique({
                where: { id: Number(id) },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    domain: true,
                    countryCode: true,
                    industry: true,
                    category: true,
                    verified: true,
                    maintainerId: true,
                    createdBy: true
                }
            });
        }, 7200); // 2 hours TTL
    }

    /**
     * Get job with caching
     */
    async getJob(id) {
        return cacheService.getOrSet('job', id, async () => {
            return await this.prisma.jobs.findUnique({
                where: { 
                  id: Number(id),
                  deletedAt: null,
                },
                include: {
                    organization: {
                        select: {
                            id: true,
                            name: true,
                            countryCode: true
                        }
                    }
                }
            });
        }, 1800); // 30 minutes TTL
    }

    /**
     * Get user with caching
     */
    async getUser(id) {
        return cacheService.getOrSet('user', id, async () => {
            return await this.prisma.user.findUnique({
                where: { id: Number(id) },
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    currentOrganizationId: true,
                    role: true,
                    accountStatus: true,
                    emailVerified: true,
                    mobileVerified: true
                }
            });
        }, 900); // 15 minutes TTL
    }

    /**
     * Get hiring flow with caching
     */
    async getHiringFlow(id) {
        return cacheService.getOrSet('hiring_flow', id, async () => {
            return await this.prisma.hiringFlow.findUnique({
                where: { id: Number(id) },
                include: {
                    hiringFlowStages: {
                        orderBy: { stageOrder: 'asc' }
                    }
                }
            });
        }, 3600); // 1 hour TTL
    }

    /**
     * Get candidate progress with optimized queries
     */
    async getCandidateProgress(candidateId) {
        const cacheKey = `candidate_progress_${candidateId}`;
        let cached = await cacheService.get('progress', cacheKey);
        if (cached) return cached;

        // Optimized query - fetch in parts to avoid deep nesting
        const candidateProgress = await this.prisma.candidateProgress.findUnique({
            where: { jobUserId: Number(candidateId) },
            include: {
                currentStage: true
            }
        });

        if (!candidateProgress) return null;

        // Fetch stages separately
        const stageProgressItems = await this.prisma.stageProgress.findMany({
            where: { candidateProgressId: candidateProgress.id },
            include: {
                stage: true,
                attempts: {
                    orderBy: { startedAt: 'desc' }
                }
            },
            orderBy: { stage: { stageOrder: 'asc' } }
        });

        const result = {
            ...candidateProgress,
            stageProgressItems
        };

        await cacheService.set('progress', cacheKey, result, 300); // 5 minutes TTL
        return result;
    }

    /**
     * Invalidate cache when data changes
     */
    async invalidateCache(namespace, id) {
        await cacheService.del(namespace, id);
    }

    /**
     * Invalidate related caches
     */
    async invalidateRelatedCaches(candidateId) {
        await Promise.all([
            cacheService.del('progress', `candidate_progress_${candidateId}`),
            cacheService.delPattern(`cache:level_attempts:candidate_${candidateId}*`),
            cacheService.delPattern(`cache:stage_progress:candidate_${candidateId}*`)
        ]);
    }
}

// Factory function to create database service
export function createDatabaseService(prisma) {
    return new DatabaseService(prisma);
}
