/**
 * Job Candidates Filter Route
 * POST /jobs/:jobId/candidates/filter
 * 
 * This route handles heavy filtrations for job candidates via POST request body
 * to avoid URL parameter length limitations.
 * 
**/

async function registerJobCandidatesFilterRoute(fastify) {

    // Get all candidates for a specific job with progress tracking (POST version for heavy filtering)
    fastify.post(
        "/jobs/:jobId/candidates/filter",
        {
            preValidation: [
                fastify.authenticate,
                fastify.checkOrganizationMembership,
            ],
        },
        async (request, reply) => {
            const { jobId } = request.params;
            const organizationId = request.user.organizationId;

            // Extract body params for filtering, pagination, and sorting
            const {
                search,
                riskStatus,           // Global filter
                overallScore,         // Global filter (min job fit score)
                appliedDateFrom,      // Global filter
                appliedDateTo,        // Global filter
                stageFilters,         // Array of {hiringStage, status, minStageScore}
                questionnaireFilters, // Array of {questionId, expectedAnswer}
                sortBy = "createdAt",
                sortOrder = "desc",
                page = 1,
                limit = 10,
            } = request.body;
            console.log('Request body params:', request.body);



            try {

                // Check if the job exists and belongs to the organization - OPTIMIZED
                const job = await fastify.prisma.jobs.findFirst({
                    where: {
                        id: Number(jobId),
                        organizationId: Number(organizationId),
                        deletedAt: null,
                    },
                    select: { id: true, title: true } // Only select what we need
                });

                if (!job) {
                    console.log('Job not found or access denied');
                    return reply.status(404).send({
                        error: "Job not found or you do not have access to this job",
                    });
                }

                console.log('Job found:', job.title);

                // Build the where clause based on body params
                const where = {
                    jobId: Number(jobId),
                    organizationId: Number(organizationId),
                    deletedAt: null,
                };

                // Add search filter if provided
                if (search) {
                    where.OR = [
                        { firstName: { contains: search, mode: "insensitive" } },
                        { lastName: { contains: search, mode: "insensitive" } },
                        { email: { contains: search, mode: "insensitive" } },
                        { currentCompany: { contains: search, mode: "insensitive" } },
                        { currentPosition: { contains: search, mode: "insensitive" } },
                        { skills: { contains: search, mode: "insensitive" } },
                    ];
                }

                // ============================================
                // GLOBAL FILTERS
                // ============================================

                // Add risk status filter if provided (GLOBAL)
                if (riskStatus) {
                    where.riskStatus = riskStatus;
                }

                // Add minimum job fit score filter if provided (GLOBAL)
                if (overallScore !== undefined && overallScore !== null) {
                    where.jobFitScore = {
                        gte: Number(overallScore)
                    };
                }

                // Add applied date range filter (GLOBAL)
                if (appliedDateFrom || appliedDateTo) {
                    const appliedDateFilter = {};

                    if (appliedDateFrom) {
                        appliedDateFilter.gte = new Date(appliedDateFrom);
                    }

                    if (appliedDateTo) {
                        appliedDateFilter.lte = new Date(appliedDateTo);
                    }

                    where.createdAt = appliedDateFilter;
                }

                // ============================================
                // STAGE FILTERS (ADVANCED)
                // ============================================
                // stageFilters: [{hiringStage: "SCREENING", status: "COMPLETED", minStageScore: 70}, ...]
                if (stageFilters && Array.isArray(stageFilters) && stageFilters.length > 0) {
                    console.log('Applying stage filters:', stageFilters);

                    // For multiple stage filters, we need to ensure the candidate has ALL matching stages
                    // We'll build nested conditions properly
                    const stageConditions = stageFilters.map(filter => {
                        const { hiringStage, status, minStageScore } = filter;
                        
                        const stageFilter = {
                            stage: {
                                stageType: hiringStage,
                            }
                        };

                        // Add status if provided - this is REQUIRED to match
                        if (status) {
                            stageFilter.status = status;
                        }

                        // Add min score only if status is COMPLETED
                        if (status === 'COMPLETED' && minStageScore !== undefined && minStageScore !== null) {
                            stageFilter.stageScore = {
                                gte: Number(minStageScore)
                            };
                        }

                        console.log(`Stage filter: ${hiringStage}, Status: ${status || 'any'}, MinScore: ${minStageScore || 'none'}`);
                        
                        return stageFilter;
                    });

                    // Apply stage filters - each candidate must have progress items matching ALL filters
                    // Use AND at the candidateProgress level to ensure all conditions are met
                    if (!where.AND) {
                        where.AND = [];
                    }
                    
                    // Add each stage filter as a separate condition
                    stageConditions.forEach(stageFilter => {
                        where.AND.push({
                            candidateProgress: {
                                stageProgressItems: {
                                    some: stageFilter
                                }
                            }
                        });
                    });

                    console.log(`Applied ${stageConditions.length} stage filter(s)`);
                }

                // ============================================
                // QUESTIONNAIRE FILTERING (ADVANCED)
                // ============================================
                // questionnaireFilters: [{questionId: 1, expectedAnswer: "Yes"}, {questionId: 2, expectedAnswer: ["Option A", "Option B"]}, ...]
                // Only works for SINGLE_CHOICE, MULTIPLE_CHOICE, BOOLEAN, NUMBER, DATE question types
                if (questionnaireFilters && Array.isArray(questionnaireFilters) && questionnaireFilters.length > 0) {
                    console.log('Applying questionnaire filters:', questionnaireFilters);

                    // Fetch all questionnaires to validate question types
                    const questionIds = questionnaireFilters.map(f => Number(f.questionId)).filter(Boolean);
                    
                    if (questionIds.length > 0) {
                        const questionnaires = await fastify.prisma.questionnaire.findMany({
                            where: {
                                id: { in: questionIds },
                                organizationId: Number(organizationId),
                                isActive: true,
                            },
                            select: {
                                id: true,
                                questionType: true,
                            }
                        });

                        const questionTypeMap = new Map(questionnaires.map(q => [q.id, q.questionType]));

                        // Build questionnaire filter conditions
                        const questionnaireConditions = questionnaireFilters
                            .filter(filter => {
                                const { questionId, expectedAnswer } = filter;
                                if (!questionId || expectedAnswer === undefined || expectedAnswer === null) {
                                    return false;
                                }

                                const questionType = questionTypeMap.get(Number(questionId));
                                
                                // Only allow selective/predictable question types
                                const allowedTypes = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'BOOLEAN', 'NUMBER', 'DATE'];
                                if (!allowedTypes.includes(questionType)) {
                                    console.warn(`Skipping question ${questionId} - type ${questionType} not supported for filtering`);
                                    return false;
                                }

                                return true;
                            })
                            .map(filter => {
                                const { questionId, expectedAnswer } = filter;
                                const questionType = questionTypeMap.get(Number(questionId));

                                const responseFilter = {
                                    questionnaireId: Number(questionId),
                                };

                                // Handle different question types
                                switch (questionType) {
                                    case 'BOOLEAN':
                                        // Convert boolean to string format stored in DB
                                        const boolValue = String(expectedAnswer).toLowerCase();
                                        const normalizedBool = ['yes', 'true', '1'].includes(boolValue) ? 'Yes' : 'No';
                                        responseFilter.answer = {
                                            equals: normalizedBool,
                                            mode: 'insensitive'
                                        };
                                        console.log(`Filter: Question ${questionId} (BOOLEAN) - Expected: ${normalizedBool}`);
                                        break;

                                    case 'SINGLE_CHOICE':
                                        // Exact match for single choice
                                        responseFilter.answer = {
                                            equals: String(expectedAnswer),
                                            mode: 'insensitive'
                                        };
                                        console.log(`Filter: Question ${questionId} (SINGLE_CHOICE) - Expected: ${expectedAnswer}`);
                                        break;

                                    case 'MULTIPLE_CHOICE':
                                        // For multiple choice, the answer is stored as JSON array
                                        // Check if the stored answer contains the expected answer(s)
                                        if (Array.isArray(expectedAnswer)) {
                                            // If expectedAnswer is array, candidate must have selected ALL of them
                                            responseFilter.AND = expectedAnswer.map(ans => ({
                                                answer: {
                                                    contains: ans,
                                                    mode: 'insensitive'
                                                }
                                            }));
                                            console.log(`Filter: Question ${questionId} (MULTIPLE_CHOICE) - Expected ALL: ${expectedAnswer.join(', ')}`);
                                        } else {
                                            // If single value, check if it's in the stored array
                                            responseFilter.answer = {
                                                contains: String(expectedAnswer),
                                                mode: 'insensitive'
                                            };
                                            console.log(`Filter: Question ${questionId} (MULTIPLE_CHOICE) - Expected: ${expectedAnswer}`);
                                        }
                                        break;

                                    case 'NUMBER':
                                        // Exact number match
                                        responseFilter.answer = String(expectedAnswer);
                                        console.log(`Filter: Question ${questionId} (NUMBER) - Expected: ${expectedAnswer}`);
                                        break;

                                    case 'DATE':
                                        // Date comparison - stored as string, so do string match
                                        responseFilter.answer = {
                                            equals: String(expectedAnswer),
                                            mode: 'insensitive'
                                        };
                                        console.log(`Filter: Question ${questionId} (DATE) - Expected: ${expectedAnswer}`);
                                        break;

                                    default:
                                        // Fallback to contains search
                                        responseFilter.answer = {
                                            contains: String(expectedAnswer),
                                            mode: 'insensitive'
                                        };
                                }

                                return {
                                    questionnaireResponses: {
                                        some: responseFilter
                                    }
                                };
                            });

                        // Apply all questionnaire conditions with AND logic
                        if (questionnaireConditions.length > 0) {
                            if (!where.AND) {
                                where.AND = [];
                            }
                            
                            // Add each questionnaire filter as a separate AND condition
                            questionnaireConditions.forEach(condition => {
                                where.AND.push(condition);
                            });
                            
                            console.log(`Applied ${questionnaireConditions.length} questionnaire filter(s)`);
                        }
                    }
                }

                // Calculate pagination parameters
                const skip = (page - 1) * limit;

                // Prepare the select/include for Prisma query
                const includeOptions = {
                    candidateProgress: {
                        include: {
                            stageProgressItems: {
                                select: {
                                    id: true,
                                    name: true,
                                    description: true,
                                    stageType: true,
                                    status: true,
                                    startedAt: true,
                                    completedAt: true,
                                    stageScore: true,
                                    attempts: {
                                        select: {
                                            id: true,
                                            status: true,
                                            startedAt: true,
                                            completedAt: true,
                                            attemptScore: true,
                                            queueId: true,
                                            summaryFeedback: true,
                                        },
                                        orderBy: [{ startedAt: "desc" }],
                                    },
                                },
                                orderBy: [{ stage: { stageOrder: "asc" } }],
                            },
                        },
                    },
                    questionnaireResponses: {
                        select: {
                            id: true,
                            questionnaireId: true,
                            answer: true,
                            respondedAt: true,
                            questionnaire: {
                                select: {
                                    id: true,
                                    question: true,
                                    questionType: true,
                                    options: true,
                                    category: true,
                                }
                            }
                        },
                        orderBy: {
                            respondedAt: 'asc'
                        }
                    }
                };

                console.log('Final where clause:', JSON.stringify(where, null, 2));

                // Query total count for pagination info
                const startCount = Date.now();
                const totalCandidates = await fastify.prisma.jobUser.count({ where });
                console.log(`Count query took: ${Date.now() - startCount}ms`);

                // Get the candidates with pagination, sorting, and all related data
                const startQuery = Date.now();
                const candidates = await fastify.prisma.jobUser.findMany({
                    where,
                    include: includeOptions,
                    orderBy: [
                        { [sortBy]: sortOrder },
                        { candidateProgress: { createdAt: "asc" } },
                    ],
                    skip,
                    take: limit,
                });
                console.log(`Main query took: ${Date.now() - startQuery}ms`);
                console.log(`Returned ${candidates.length} candidates out of ${totalCandidates} total`);

                // Return candidates with pagination info
                return {
                    total: totalCandidates,
                    page,
                    limit,
                    candidates,
                };
            } catch (err) {
                console.error("Error fetching candidates:", err);
                return reply
                    .status(500)
                    .send({ error: "Failed to retrieve candidates" });
            }
        }
    );
}

export default registerJobCandidatesFilterRoute;
