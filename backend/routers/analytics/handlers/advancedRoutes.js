/**
 * Advanced Analytics Route Registration
 * 
 * Registers all advanced time-dependent analytics endpoints
 * with proper authentication, RBAC, and schema validation
 */

import {
    funnelHandler,
    timeToHireHandler,
    stageDurationHandler,
    candidateQualityHandler,
    aiPerformanceHandler,
    interviewsHandler,
    assessmentsHandler,
    jobsHandler,
    timelineHandler,
    executiveSummaryHandler,
    timeQuerySchema,
    timelineQuerySchema
} from './advanced.js';

// Shared response schemas
const errorResponseSchema = {
    type: 'object',
    properties: {
        success: { type: 'boolean', const: false },
        error: { type: 'string' },
        message: { type: 'string' }
    }
};

const metaSchema = {
    type: 'object',
    properties: {
        organizationId: { type: 'integer' },
        generatedAt: { type: 'string', format: 'date-time' },
        requestedPeriod: { type: 'string' }
    }
};

/**
 * Register all advanced analytics routes
 */
export function registerAdvancedRoutes(fastify) {
    const commonPrehandlers = [
        fastify.authenticate,
        fastify.checkOrganizationMembership
    ];

    // Recruitment Funnel Analytics
    fastify.get('/advanced/funnel', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get recruitment funnel analytics with conversion rates between stages',
            tags: ['Analytics - Advanced'],
            querystring: timeQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                funnel: {
                                    type: 'array',
                                    items: {
                                        type: 'object',
                                        properties: {
                                            stage: { type: 'string' },
                                            stageKey: { type: 'string' },
                                            count: { type: 'integer' },
                                            previousCount: { type: 'integer' },
                                            change: { type: 'number' },
                                            trend: { type: 'string', enum: ['up', 'down', 'neutral'] },
                                            percentage: { type: 'number' },
                                            conversionRate: { type: 'number' }
                                        }
                                    }
                                },
                                totalCandidates: { type: 'integer' },
                                previousTotalCandidates: { type: 'integer' },
                                totalChange: { type: 'number' },
                                dropOffAnalysis: { type: 'array' },
                                period: { type: 'string' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, funnelHandler);

    // Time-to-Hire Analytics
    fastify.get('/advanced/time-to-hire', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get time-to-hire metrics with category breakdown and distribution',
            tags: ['Analytics - Advanced'],
            querystring: timeQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                averageTimeToHire: {
                                    type: 'object',
                                    properties: {
                                        current: { type: 'integer' },
                                        previous: { type: 'integer' },
                                        change: { type: 'number' },
                                        trend: { type: 'string' },
                                        unit: { type: 'string' }
                                    }
                                },
                                medianTimeToHire: { type: 'integer' },
                                totalHires: { type: 'object' },
                                timeByCategory: { type: 'array' },
                                distribution: { type: 'object' },
                                period: { type: 'string' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, timeToHireHandler);

    // Stage Duration Analytics
    fastify.get('/advanced/stage-duration', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get average time spent in each hiring stage to identify bottlenecks',
            tags: ['Analytics - Advanced'],
            querystring: timeQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                stageDurations: { type: 'array' },
                                totalProcessingTime: { type: 'object' },
                                bottleneck: { type: 'object' },
                                period: { type: 'string' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, stageDurationHandler);

    // Candidate Quality Analytics
    fastify.get('/advanced/candidate-quality', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get candidate quality metrics including score and risk distributions',
            tags: ['Analytics - Advanced'],
            querystring: timeQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                totalCandidates: { type: 'integer' },
                                averageJobFitScore: { type: 'integer' },
                                scoreDistribution: { type: 'object' },
                                riskDistribution: { type: 'object' },
                                experienceDistribution: { type: 'object' },
                                qualityIndicators: { type: 'object' },
                                period: { type: 'string' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, candidateQualityHandler);

    // AI Performance Analytics
    fastify.get('/advanced/ai-performance', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get AI analysis success rates, processing times, and queue health',
            tags: ['Analytics - Advanced'],
            querystring: timeQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                totalAnalyses: { type: 'integer' },
                                processableAnalyses: { type: 'integer' },
                                finishedAnalyses: { type: 'integer' },
                                statusBreakdown: { 
                                    type: 'object',
                                    additionalProperties: { type: 'integer' }
                                },
                                successRate: { type: ['number', 'null'] },
                                failureRate: { type: ['number', 'null'] },
                                duplicateRate: { type: 'number' },
                                byType: { type: 'array' },
                                queueHealth: { 
                                    type: 'object',
                                    additionalProperties: true
                                },
                                period: { type: 'string' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, aiPerformanceHandler);

    // Interview Analytics
    fastify.get('/advanced/interviews', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get interview completion rates, no-shows, and type distribution',
            tags: ['Analytics - Advanced'],
            querystring: timeQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                totalInterviews: { type: 'object' },
                                statusBreakdown: { type: 'object' },
                                typeBreakdown: { type: 'object' },
                                completionRate: { type: 'number' },
                                noShowRate: { type: 'number' },
                                rescheduleRate: { type: 'number' },
                                avgDuration: { type: 'integer' },
                                period: { type: 'string' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, interviewsHandler);

    // Assessment Analytics
    fastify.get('/advanced/assessments', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get assessment pass rates, score distributions, and time analysis',
            tags: ['Analytics - Advanced'],
            querystring: timeQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                totalAttempts: { type: 'integer' },
                                completedAttempts: { type: 'integer' },
                                completionRate: { type: 'number' },
                                passRate: { type: 'number' },
                                averageScore: { type: 'number' },
                                scoreDistribution: { type: 'object' },
                                avgTimeMinutes: { type: 'integer' },
                                byAssessment: { type: 'array' },
                                period: { type: 'string' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, assessmentsHandler);

    // Job Performance Analytics
    fastify.get('/advanced/jobs', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get job performance metrics, top performers, and category breakdown',
            tags: ['Analytics - Advanced'],
            querystring: timeQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                totalJobs: { type: 'object' },
                                statusBreakdown: { type: 'object' },
                                totalOpenings: { type: 'integer' },
                                avgApplicationsPerJob: { type: 'number' },
                                topPerformingJobs: { type: 'array' },
                                byCategory: { type: 'array' },
                                fillRate: { type: 'number' },
                                period: { type: 'string' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, jobsHandler);

    // Hiring Timeline Analytics
    fastify.get('/advanced/timeline', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get hiring activity over time with configurable intervals',
            tags: ['Analytics - Advanced'],
            querystring: timelineQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                timeline: { type: 'array' },
                                interval: { type: 'string' },
                                summary: { type: 'object' },
                                period: { type: 'string' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, timelineHandler);

    // Executive Summary
    fastify.get('/advanced/executive-summary', {
        preHandler: commonPrehandlers,
        schema: {
            description: 'Get high-level executive summary with key metrics and recommendations',
            tags: ['Analytics - Advanced'],
            querystring: timeQuerySchema,
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean' },
                        data: {
                            type: 'object',
                            properties: {
                                period: { type: 'string' },
                                periodDays: { type: 'integer' },
                                keyMetrics: { type: 'object' },
                                funnelSummary: { type: 'array' },
                                topIssues: { type: 'array' },
                                recommendations: { type: 'array' }
                            }
                        },
                        meta: metaSchema
                    }
                },
                500: errorResponseSchema
            }
        }
    }, executiveSummaryHandler);

    fastify.log.info('Advanced analytics routes registered');
}

export default { registerAdvancedRoutes };
