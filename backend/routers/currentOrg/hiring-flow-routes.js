// Hiring flow routes implementation with stages and levels
import {
    getHiringFlowSchema,
    createHiringFlowSchema,
    updateHiringFlowSchema,
    deleteHiringFlowSchema,
    getLevelsSchema,
    addLevelSchema,
    updateLevelSchema,
    deleteLevelSchema,
    getStagesSchema,
    addStageSchema,
    updateStageSchema,
    deleteStageSchema,
    reorderStagesSchema,
    reorderLevelsSchema
} from './hiring-flow-schema.js';

// Stage types that may only appear once in a hiring flow
const SINGLE_INSTANCE_STAGE_TYPES = ['SOURCING', 'HIRING'];

async function hiringFlowRoutes(fastify) {
    // Get hiring flows with pagination, sorting and filtering
    fastify.get('/hiring-flow', {
        schema: getHiringFlowSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'read')]
    }, async (request, reply) => {
        const organizationId = request.user.organizationId;
        const {
            sortBy = 'createdAt',
            sortOrder = 'desc',
            page = 1,
            pageSize = 10,
            isActive,
            stageType,
            search
        } = request.query;

        // Calculate pagination
        const skip = (parseInt(page) - 1) * parseInt(pageSize);
        const take = parseInt(pageSize);

        try {
            // Build where clause
            const where = {
                organizationId: Number(organizationId)
            };

            // Add active filter if specified
            if (typeof isActive === 'boolean') {
                where.isActive = isActive;
            }

            // Add name search filter if specified
            if (search) {
                where.name = {
                    contains: search,
                    mode: 'insensitive' // Case-insensitive search
                };
            }

            // Get total count and paginated results
            const [flows, total] = await Promise.all([
                fastify.prisma.orgHiringFlow.findMany({
                    where,
                    orderBy: {
                        [sortBy]: sortOrder.toLowerCase()
                    },
                    skip,
                    take,
                    include: {
                        createdByUser: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                email: true
                            },
                        },
                        updatedByUser: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                email: true
                            },
                        },
                        deletedByUser: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                email: true
                            },
                        },
                        hiringFlowStages: {
                            orderBy: {
                                stageOrder: 'asc'
                            }
                        }
                    }
                }),
                fastify.prisma.orgHiringFlow.count({ where })
            ]);

            // Filter by stage type if specified
            let filteredFlows = flows;
            if (stageType) {
                filteredFlows = flows.filter(flow =>
                    flow.hiringFlowStages.some(stage => stage.stageType === stageType)
                );
            }

            // Return paginated response
            return reply.send({
                data: filteredFlows,
                pagination: {
                    total,
                    page: parseInt(page),
                    pageSize: parseInt(pageSize),
                    totalPages: Math.ceil(total / parseInt(pageSize))
                }
            });
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to fetch hiring flows' });
        }
    });

    // Create hiring flow
    fastify.post('/hiring-flow', {
        schema: createHiringFlowSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { name, description, isActive, isDefault, hiringFlowStages } = request.body;
        const organizationId = request.user.organizationId;
        const userId = request.user.id;

        try {
            // Validate single-instance stage types are not duplicated
            const stageTypeCounts = {};
            for (const stage of hiringFlowStages) {
                const currentCount = (stageTypeCounts[stage.stageType] || 0) + 1;
                stageTypeCounts[stage.stageType] = currentCount;
                if (SINGLE_INSTANCE_STAGE_TYPES.includes(stage.stageType) && currentCount > 1) {
                    return reply.status(400).send({
                        error: `Only one ${stage.stageType} stage is allowed in a hiring flow`
                    });
                }
            }

            // First create the hiring flow without nested stages and levels
            const hiringFlow = await fastify.prisma.orgHiringFlow.create({
                data: {
                    organizationId: Number(organizationId),
                    name,
                    description,
                    isActive: isActive ?? true,
                    isDefault: isDefault ?? false,
                    createdBy: userId
                }
            });

            // Flat schema: each stage (and each former "level") is a hiringFlowStages row with options on the stage.
            let order = 1;
            for (const stage of hiringFlowStages) {
                const levels = (stage.hiringFlowLevel && stage.hiringFlowLevel.length > 0)
                    ? stage.hiringFlowLevel
                    : [stage];
                for (let i = 0; i < levels.length; i++) {
                    const level = levels[i];
                    await fastify.prisma.hiringFlowStages.create({
                        data: {
                            orgHiringFlowId: hiringFlow.id,
                            stageName: i === 0
                                ? stage.stageName
                                : (level.levelName || `${stage.stageName} (${i + 1})`),
                            stageType: stage.stageType,
                            stageOrder: order++,
            screeningStageOption: level.screeningStageOption ?? stage.screeningStageOption ?? undefined,
                            interviewStageOption: level.interviewStageOption ?? stage.interviewStageOption ?? undefined,
                            assessmentStageOption: level.assessmentStageOption ?? stage.assessmentStageOption ?? undefined,
                        }
                    });
                }
            }

            // Fetch the complete flow with all relations for the response
            const completeHiringFlow = await fastify.prisma.orgHiringFlow.findUnique({
                where: {
                    id: hiringFlow.id
                },
                include: {
                    hiringFlowStages: {
                        orderBy: {
                            stageOrder: 'asc'
                        }
                    }
                }
            });

            return reply.status(201).send(completeHiringFlow);
        } catch (err) {
            console.error(err);
            if (err.code === 'P2002') {
                return reply.status(400).send({ error: 'A hiring flow with this name already exists' });
            }
            return reply.status(500).send({ error: 'Failed to create hiring flow' });
        }
    });

    // Update hiring flow
    fastify.put('/hiring-flow/:id', {
        schema: updateHiringFlowSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { id } = request.params;
        const { name, description, isActive, isDefault } = request.body;
        const organizationId = request.user.organizationId;
        const userId = request.user.id;

        try {
            // Check if hiring flow exists and belongs to the organization
            const existingFlow = await fastify.prisma.orgHiringFlow.findFirst({
                where: {
                    id: Number(id),
                    organizationId: Number(organizationId)
                }
            });

            if (!existingFlow) {
                return reply.status(404).send({ error: 'Hiring flow not found' });
            }

            // Update only the flow properties
            const updatedFlow = await fastify.prisma.orgHiringFlow.update({
                where: { id: Number(id) },
                data: {
                    name,
                    description,
                    isActive,
                    isDefault,
                    updatedBy: userId,
                    updatedByName: `${request.user.firstName} ${request.user.lastName}`
                },
                include: {
                    hiringFlowStages: {
                        orderBy: {
                            stageOrder: 'asc'
                        }
                    }
                }
            });

            return reply.send(updatedFlow);
        } catch (err) {
            console.error(err);
            if (err.code === 'P2002') {
                return reply.status(400).send({ error: 'A hiring flow with this name already exists' });
            }
            return reply.status(500).send({ error: 'Failed to update hiring flow' });
        }
    });

    // Delete hiring flow
    fastify.delete('/hiring-flow/:id', {
        schema: deleteHiringFlowSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { id } = request.params;
        const organizationId = request.user.organizationId;

        try {
            // Check if hiring flow exists and belongs to the organization
            const existingFlow = await fastify.prisma.orgHiringFlow.findFirst({
                where: {
                    id: Number(id),
                    organizationId: Number(organizationId)
                }
            });

            if (!existingFlow) {
                return reply.status(404).send({ error: 'Hiring flow not found' });
            }

            // Delete hiring flow (cascading delete will handle stages and levels)
            await fastify.prisma.orgHiringFlow.delete({
                where: { id: Number(id) }
            });

            return reply.status(204).send();
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to delete hiring flow' });
        }
    });

    // Get levels for a stage
    fastify.get('/hiring-flow/stage/:stageId/levels', {
        schema: getLevelsSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'read')]
    }, async (request, reply) => {
        const { stageId } = request.params;
        const organizationId = request.user.organizationId;

        try {
            const stage = await fastify.prisma.hiringFlowStages.findFirst({
                where: {
                    id: Number(stageId),
                    orgHiringFlow: {
                        organizationId: Number(organizationId)
                    }
                }
            });

            if (!stage) {
                return reply.status(404).send({ error: 'Stage not found' });
            }

            // Flat: expose stage options as a single synthetic "level" for API compat
            return reply.send([{
                id: stage.id,
                levelName: stage.stageName,
                levelOrder: 1,
                screeningStageOption: stage.screeningStageOption,
                interviewStageOption: stage.interviewStageOption,
                assessmentStageOption: stage.assessmentStageOption,
                stageId: stage.id,
            }]);
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to fetch levels' });
        }
    });

    // Add a new level to a stage
    fastify.post('/hiring-flow/stage/:stageId/level', {
        schema: addLevelSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { stageId } = request.params;
        const levelData = request.body;
        const organizationId = request.user.organizationId;

        try {
            const stage = await fastify.prisma.hiringFlowStages.findFirst({
                where: {
                    id: Number(stageId),
                    orgHiringFlow: { organizationId: Number(organizationId) }
                }
            });

            if (!stage) {
                return reply.status(404).send({ error: 'Stage not found' });
            }

            if (SINGLE_INSTANCE_STAGE_TYPES.includes(stage.stageType)) {
                return reply.status(400).send({
                    error: `Cannot add another ${stage.stageType} stage (single-instance type)`
                });
            }

            // Insert a new stage of the same type after this stage
            const insertOrder = (levelData.levelOrder ? Number(levelData.levelOrder) : stage.stageOrder + 1);

            await fastify.prisma.$transaction(async (tx) => {
                await tx.hiringFlowStages.updateMany({
                    where: {
                        orgHiringFlowId: stage.orgHiringFlowId,
                        stageOrder: { gte: insertOrder }
                    },
                    data: { stageOrder: { increment: 1 } }
                });
            });

            const newStage = await fastify.prisma.hiringFlowStages.create({
                data: {
                    orgHiringFlowId: stage.orgHiringFlowId,
                    stageName: levelData.levelName || `${stage.stageName} (extra)`,
                    stageType: stage.stageType,
                    stageOrder: insertOrder,
                    screeningStageOption: levelData.screeningStageOption,
                    interviewStageOption: levelData.interviewStageOption,
                    assessmentStageOption: levelData.assessmentStageOption,
                }
            });

            // Compat shape
            return reply.status(201).send({
                id: newStage.id,
                levelName: newStage.stageName,
                levelOrder: newStage.stageOrder,
                screeningStageOption: newStage.screeningStageOption,
                interviewStageOption: newStage.interviewStageOption,
                assessmentStageOption: newStage.assessmentStageOption,
                stageId: stage.id,
            });
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to create level' });
        }
    });

    // Update a specific level
    fastify.put('/hiring-flow/level/:levelId', {
        schema: updateLevelSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { levelId } = request.params;
        const levelData = request.body;
        const organizationId = request.user.organizationId;

        try {
            const stage = await fastify.prisma.hiringFlowStages.findFirst({
                where: {
                    id: Number(levelId),
                    orgHiringFlow: { organizationId: Number(organizationId) }
                }
            });

            if (!stage) {
                return reply.status(404).send({ error: 'Level (stage) not found' });
            }

            const updated = await fastify.prisma.hiringFlowStages.update({
                where: { id: Number(levelId) },
                data: {
                    stageName: levelData.levelName ?? undefined,
                    screeningStageOption: levelData.screeningStageOption,
                    interviewStageOption: levelData.interviewStageOption,
                    assessmentStageOption: levelData.assessmentStageOption,
                }
            });

            return reply.send({
                id: updated.id,
                levelName: updated.stageName,
                levelOrder: updated.stageOrder,
                screeningStageOption: updated.screeningStageOption,
                interviewStageOption: updated.interviewStageOption,
                assessmentStageOption: updated.assessmentStageOption,
                stageId: updated.id,
            });
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to update level' });
        }
    });

    // Delete a specific level
    fastify.delete('/hiring-flow/level/:levelId', {
        schema: deleteLevelSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { levelId } = request.params;
        const organizationId = request.user.organizationId;

        try {
            const stageToDelete = await fastify.prisma.hiringFlowStages.findFirst({
                where: {
                    id: Number(levelId),
                    orgHiringFlow: { organizationId: Number(organizationId) }
                }
            });

            if (!stageToDelete) {
                return reply.status(404).send({ error: 'Level (stage) not found' });
            }

            await fastify.prisma.$transaction(async (tx) => {
                await tx.hiringFlowStages.delete({ where: { id: Number(levelId) } });
                await tx.hiringFlowStages.updateMany({
                    where: {
                        orgHiringFlowId: stageToDelete.orgHiringFlowId,
                        stageOrder: { gt: stageToDelete.stageOrder }
                    },
                    data: { stageOrder: { decrement: 1 } }
                });
            });

            return reply.status(204).send();
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to delete level' });
        }
    });

    // Get stages for a hiring flow
    fastify.get('/hiring-flow/:flowId/stages', {
        schema: getStagesSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'read')]
    }, async (request, reply) => {
        const { flowId } = request.params;
        const organizationId = request.user.organizationId;

        try {
            const flow = await fastify.prisma.orgHiringFlow.findFirst({
                where: {
                    id: Number(flowId),
                    organizationId: Number(organizationId)
                },
                include: {
                    hiringFlowStages: {
                        orderBy: {
                            stageOrder: 'asc'
                        }
                    }
                }
            });

            if (!flow) {
                return reply.status(404).send({ error: 'Hiring flow not found' });
            }

            return reply.send(flow.hiringFlowStages);
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to fetch stages' });
        }
    });

    // Add a new stage to a hiring flow
    fastify.post('/hiring-flow/:flowId/stage', {
        schema: addStageSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { flowId } = request.params;
        const stageData = request.body;
        const organizationId = request.user.organizationId;

        try {
            const flow = await fastify.prisma.orgHiringFlow.findFirst({
                where: {
                    id: Number(flowId),
                    organizationId: Number(organizationId)
                },
                include: {
                    hiringFlowStages: {
                        orderBy: {
                            stageOrder: 'desc'
                        },
                        take: 1
                    }
                }
            });

            if (!flow) {
                return reply.status(404).send({ error: 'Hiring flow not found' });
            }

            // Prevent duplicate single-instance stage types
            if (SINGLE_INSTANCE_STAGE_TYPES.includes(stageData.stageType)) {
                const existingStage = await fastify.prisma.hiringFlowStages.findFirst({
                    where: {
                        orgHiringFlowId: Number(flowId),
                        stageType: stageData.stageType
                    }
                });
                if (existingStage) {
                    return reply.status(400).send({
                        error: `Only one ${stageData.stageType} stage is allowed in a hiring flow`
                    });
                }
            }

            // If stageOrder is provided in request, validate it
            let nextStageOrder;

            if (stageData.stageOrder) {
                // If a specific order is requested, we need to check if it's valid
                nextStageOrder = stageData.stageOrder;

                // Get all stages for this flow to check if the requested order is valid
                const allStages = await fastify.prisma.hiringFlowStages.findMany({
                    where: {
                        orgHiringFlowId: Number(flowId)
                    },
                    orderBy: {
                        stageOrder: 'asc'
                    }
                });

                // If the requested order is beyond the current max + 1, cap it
                const maxOrder = allStages.length > 0 ? Math.max(...allStages.map(s => s.stageOrder)) : 0;
                if (nextStageOrder > maxOrder + 1) {
                    nextStageOrder = maxOrder + 1;
                }

                // If we're inserting at a specific position, we need to shift existing stages
                if (nextStageOrder <= maxOrder) {
                    await fastify.prisma.$transaction(async (prisma) => {
                        // Update all stages with order >= the requested order
                        await prisma.hiringFlowStages.updateMany({
                            where: {
                                orgHiringFlowId: Number(flowId),
                                stageOrder: {
                                    gte: nextStageOrder
                                }
                            },
                            data: {
                                stageOrder: {
                                    increment: 1
                                }
                            }
                        });
                    });
                }
            } else {
                // Auto-calculate the next stage order
                nextStageOrder = 1;
                if (flow.hiringFlowStages.length > 0) {
                    nextStageOrder = flow.hiringFlowStages[0].stageOrder + 1;
                }
            }

            const newStage = await fastify.prisma.hiringFlowStages.create({
                data: {
                    ...stageData,
                    stageOrder: nextStageOrder, // Set the new stage order
                    orgHiringFlowId: Number(flowId)
                }
            });

            return reply.status(201).send(newStage);
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to create stage' });
        }
    });

    // Update a specific stage
    fastify.put('/hiring-flow/stage/:stageId', {
        schema: updateStageSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { stageId } = request.params;
        const stageData = request.body;
        const organizationId = request.user.organizationId;

        try {
            const stage = await fastify.prisma.hiringFlowStages.findFirst({
                where: {
                    id: Number(stageId),
                    orgHiringFlow: {
                        organizationId: Number(organizationId)
                    }
                }
            });

            if (!stage) {
                return reply.status(404).send({ error: 'Stage not found' });
            }

            const updatedStage = await fastify.prisma.hiringFlowStages.update({
                where: { id: Number(stageId) },
                data: stageData
            });

            return reply.send(updatedStage);
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to update stage' });
        }
    });

    // Delete a specific stage
    fastify.delete('/hiring-flow/stage/:stageId', {
        schema: deleteStageSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { stageId } = request.params;
        const organizationId = request.user.organizationId;

        try {
            const stage = await fastify.prisma.hiringFlowStages.findFirst({
                where: {
                    id: Number(stageId),
                    orgHiringFlow: {
                        organizationId: Number(organizationId)
                    }
                }
            });

            if (!stage) {
                return reply.status(404).send({ error: 'Stage not found' });
            }

            // Get the stage to be deleted
            const stageToDelete = await fastify.prisma.hiringFlowStages.findUnique({
                where: { id: Number(stageId) }
            });

            if (!stageToDelete) {
                return reply.status(404).send({ error: 'Stage not found' });
            }

            // Use a transaction to ensure all operations succeed or fail together
            await fastify.prisma.$transaction(async (prisma) => {
                // Delete the stage (cascading delete will handle levels)
                await prisma.hiringFlowStages.delete({
                    where: { id: Number(stageId) }
                });

                // Update the order of subsequent stages to maintain sequential ordering
                await prisma.hiringFlowStages.updateMany({
                    where: {
                        orgHiringFlowId: stageToDelete.orgHiringFlowId,
                        stageOrder: {
                            gt: stageToDelete.stageOrder
                        }
                    },
                    data: {
                        stageOrder: {
                            decrement: 1
                        }
                    }
                });
            });

            return reply.status(204).send();
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to delete stage' });
        }
    });

    // Reorder stages in a hiring flow
    fastify.post('/hiring-flow/:flowId/reorder-stages', {
        schema: reorderStagesSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { flowId } = request.params;
        const { stageIds } = request.body; // Array of stage IDs in the desired order
        const organizationId = request.user.organizationId;

        if (!Array.isArray(stageIds) || stageIds.length === 0) {
            return reply.status(400).send({ error: 'Invalid stageIds format. Expected a non-empty array of IDs.' });
        }

        try {
            // Verify all provided stage IDs exist and belong to this flow
            const existingStages = await fastify.prisma.hiringFlowStages.findMany({
                where: {
                    id: { in: stageIds.map(id => Number(id)) },
                    orgHiringFlowId: Number(flowId)
                }
            });

            // Check if all provided stage IDs exist
            if (existingStages.length !== stageIds.length) {
                return reply.status(400).send({
                    error: 'One or more stage IDs are invalid or do not belong to this hiring flow'
                });
            }

            // Verify the hiring flow exists and belongs to the organization
            const flow = await fastify.prisma.orgHiringFlow.findFirst({
                where: {
                    id: Number(flowId),
                    organizationId: Number(organizationId)
                }
            });

            if (!flow) {
                return reply.status(404).send({ error: 'Hiring flow not found' });
            }

            // Use a transaction to ensure all updates succeed or fail together
            await fastify.prisma.$transaction(async (prisma) => {
                // Update the order of each stage
                for (let i = 0; i < stageIds.length; i++) {
                    await prisma.hiringFlowStages.update({
                        where: {
                            id: Number(stageIds[i]),
                            orgHiringFlowId: Number(flowId)
                        },
                        data: {
                            stageOrder: i + 1 // Order starts from 1
                        }
                    });
                }
            });

            // Return the updated flow with ordered stages
            const updatedFlow = await fastify.prisma.orgHiringFlow.findUnique({
                where: {
                    id: Number(flowId)
                },
                include: {
                    hiringFlowStages: {
                        orderBy: {
                            stageOrder: 'asc'
                        }
                    }
                }
            });

            return reply.send(updatedFlow);
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to reorder stages' });
        }
    });

    // Reorder levels in a stage
    fastify.post('/hiring-flow/stage/:stageId/reorder-levels', {
        schema: reorderLevelsSchema,
        preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('hiring-flows', 'write')]
    }, async (request, reply) => {
        const { stageId } = request.params;
        const { levelIds } = request.body;
        const organizationId = request.user.organizationId;

        if (!Array.isArray(levelIds) || levelIds.length === 0) {
            return reply.status(400).send({ error: 'Invalid levelIds format. Expected a non-empty array of IDs.' });
        }

        try {
            const anchor = await fastify.prisma.hiringFlowStages.findFirst({
                where: {
                    id: Number(stageId),
                    orgHiringFlow: { organizationId: Number(organizationId) }
                }
            });
            if (!anchor) {
                return reply.status(404).send({ error: 'Stage not found' });
            }

            // levelIds are stage ids in desired order among same-type siblings (or full flow)
            const stages = await fastify.prisma.hiringFlowStages.findMany({
                where: {
                    id: { in: levelIds.map(id => Number(id)) },
                    orgHiringFlowId: anchor.orgHiringFlowId
                }
            });
            if (stages.length !== levelIds.length) {
                return reply.status(400).send({
                    error: 'One or more level IDs are invalid or do not belong to this hiring flow'
                });
            }

            const minOrder = Math.min(...stages.map(s => s.stageOrder));
            await fastify.prisma.$transaction(async (tx) => {
                for (let i = 0; i < levelIds.length; i++) {
                    await tx.hiringFlowStages.update({
                        where: { id: Number(levelIds[i]) },
                        data: { stageOrder: minOrder + i }
                    });
                }
            });

            const updatedStage = await fastify.prisma.hiringFlowStages.findUnique({
                where: { id: Number(stageId) }
            });
            return reply.send(updatedStage);
        } catch (err) {
            console.error(err);
            return reply.status(500).send({ error: 'Failed to reorder levels' });
        }
    });
}

export default hiringFlowRoutes;
