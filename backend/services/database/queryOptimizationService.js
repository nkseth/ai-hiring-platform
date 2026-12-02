/**
 * Query optimization service
 * Provides optimized database queries with reduced N+1 problems
 */

export class QueryOptimizationService {
    constructor(prisma) {
        this.prisma = prisma;
    }

    /**
     * Get jobs with related data efficiently (reduces N+1 queries)
     */
    async getJobsWithDetails(organizationId, limit = 50, offset = 0) {
        return await this.prisma.jobs.findMany({
            where: { organizationId },
            include: {
                organization: {
                    select: {
                        id: true,
                        name: true,
                        countryCode: true
                    }
                },
                hiringFlow: {
                    select: {
                        id: true,
                        name: true,
                        stages: {
                            select: {
                                id: true,
                                name: true,
                                order: true
                            },
                            orderBy: { order: 'asc' }
                        }
                    }
                },
                _count: {
                    select: {
                        candidates: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: limit,
            skip: offset
        });
    }

    /**
     * Get candidates with job details efficiently
     */
    async getCandidatesWithJobDetails(jobId, limit = 50, offset = 0) {
        return await this.prisma.jobUser.findMany({
            where: { jobId },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        countryCode: true
                    }
                },
                job: {
                    select: {
                        id: true,
                        title: true,
                        organizationId: true
                    }
                },
                candidateProgress: {
                    select: {
                        id: true,
                        currentStageId: true,
                        overallScore: true,
                        status: true
                    }
                }
            },
            orderBy: { appliedAt: 'desc' },
            take: limit,
            skip: offset
        });
    }

    /**
     * Get user progress across multiple jobs efficiently
     */
    async getUserJobProgress(userId, organizationId) {
        return await this.prisma.jobUser.findMany({
            where: {
                userId,
                job: {
                    organizationId
                }
            },
            include: {
                job: {
                    select: {
                        id: true,
                        title: true,
                        status: true
                    }
                },
                candidateProgress: {
                    include: {
                        currentStage: {
                            select: {
                                id: true,
                                name: true,
                                order: true
                            }
                        },
                        stageProgresses: {
                            include: {
                                stage: {
                                    select: {
                                        id: true,
                                        name: true,
                                        order: true
                                    }
                                }
                            },
                            orderBy: {
                                stage: { order: 'asc' }
                            }
                        }
                    }
                }
            },
            orderBy: { appliedAt: 'desc' }
        });
    }

    /**
     * Get organization members with user details efficiently
     */
    async getOrganizationMembers(organizationId) {
        return await this.prisma.organizationMember.findMany({
            where: {
                organizationId,
                permission: true
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        countryCode: true,
                        role: true
                    }
                }
            },
            orderBy: {
                createdAt: 'asc'
            }
        });
    }

    /**
     * Get candidate screening data with minimal queries
     */
    async getCandidateScreeningData(candidateId, jobId) {
        return await this.prisma.jobUser.findFirst({
            where: {
                id: candidateId,
                jobId
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        resume: true
                    }
                },
                job: {
                    select: {
                        id: true,
                        title: true,
                        description: true,
                        skills: true,
                        hiringFlow: {
                            include: {
                                stages: {
                                    include: {
                                        levels: true
                                    },
                                    orderBy: { order: 'asc' }
                                }
                            }
                        }
                    }
                },
                candidateProgress: {
                    include: {
                        stageProgressItems: {
                            include: {
                                attempts: {
                                    orderBy: { createdAt: 'desc' },
                                    take: 1
                                }
                            }
                        }
                    }
                }
            }
        });
    }
}
