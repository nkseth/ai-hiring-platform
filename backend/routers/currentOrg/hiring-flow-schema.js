// Schema definitions for the hiring flow routes

const stageTypeEnum = {
    type: 'string',
    enum: ['SOURCING', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRING', 'ASSESSMENT', 'REJECTED'],
};

const screeningStageOptionEnum = {
    type: 'string',
    enum: ['MANUAL', 'AI_VERIFICATION', 'AI_SCREENING', 'AI_INTERVIEW']
};

const interviewStageOptionEnum = {
    type: 'string',
    enum: ['TECHNICAL', 'NONTECHNICAL']
};

const assessmentStageOptionEnum = {
    type: 'string',
    enum: ['TECHNICAL', 'NONTECHNICAL']
};

const hiringFlowStageSchema = {
    type: 'object',
    properties: {
        id: { type: 'integer' },
        stageName: { type: 'string' },
        stageOrder: { type: 'integer' },
        stageType: stageTypeEnum,
        screeningStageOption: screeningStageOptionEnum,
        interviewStageOption: interviewStageOptionEnum,
        assessmentStageOption: assessmentStageOptionEnum,
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
    }
};

const hiringFlowLevelResponseSchema = {
    type: 'object',
    properties: {
        id: { type: 'integer' },
        screeningStageOption: screeningStageOptionEnum,
        interviewStageOption: interviewStageOptionEnum,
        assessmentStageOption: assessmentStageOptionEnum,
        levelName: { type: 'string' },
        stageId: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
    }
};

export const getHiringFlowSchema = {
    querystring: {
        type: 'object',
        properties: {
            sortBy: {
                type: 'string',
                enum: ['createdAt', 'updatedAt', 'id'],
                default: 'createdAt'
            },
            sortOrder: {
                type: 'string',
                enum: ['asc', 'desc'],
                default: 'desc'
            },
            page: {
                type: 'integer',
                description: 'Page number',
                default: 1
            },
            pageSize: {
                type: 'integer',
                description: 'Number of items per page',
                default: 10
            },
            isActive: {
                type: 'boolean',
                description: 'Filter by active status'
            },
            stageType: stageTypeEnum,
            search: {
                type: 'string',
                description: 'Search hiring flows by name'
            }
        }
    },
    response: {
        200: {
            type: 'object',
            properties: {
                data: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'integer' },
                            organizationId: { type: 'integer' },
                            name: { type: 'string' },
                            description: { type: 'string' },
                            isActive: { type: 'boolean' },
                            isDefault: { type: 'boolean' },
                            hiringFlowStages: {
                                type: 'array',
                                items: hiringFlowStageSchema
                            },
                            createdByUser: {
                                type: 'object',
                                properties: {
                                    id: { type: 'integer' },
                                    firstName: { type: 'string' },
                                    lastName: { type: 'string' },
                                    email: { type: 'string' }
                                }

                            },
                            updatedByUser: {
                                type: 'object',
                                properties: {
                                    id: { type: 'integer' },
                                    firstName: { type: 'string' },
                                    lastName: { type: 'string' },
                                    email: { type: 'string' }
                                }
                            },
                            deletedByUser: {
                                type: 'object',
                                properties: {
                                    id: { type: 'integer' },
                                    firstName: { type: 'string' },
                                    lastName: { type: 'string' },
                                    email: { type: 'string' }
                                }
                            },

                            updatedBy: { type: 'integer' },
                            updatedByName: { type: 'string' },
                            createdAt: { type: 'string', format: 'date-time' },
                            updatedAt: { type: 'string', format: 'date-time' }
                        }
                    }
                },
                pagination: {
                    type: 'object',
                    properties: {
                        total: { type: 'integer' },
                        page: { type: 'integer' },
                        pageSize: { type: 'integer' },
                        totalPages: { type: 'integer' }
                    }
                }
            }
        }
    },
    description: 'Get hiring flows for the current organization with pagination and sorting',
    tags: ['hiring-flow'],
    summary: 'Get Hiring Flows',
    security: [{ bearerAuth: [] }]
};

export const createHiringFlowSchema = {
    body: {
        type: 'object',
        required: ['name', 'hiringFlowStages'],
        properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            isActive: { type: 'boolean', default: true },
            isDefault: { type: 'boolean', default: false },
            hiringFlowStages: {
                type: 'array',
                items: {
                    type: 'object',
                    required: ['stageName', 'stageType'],
                    properties: {
                        stageName: { type: 'string' },
                        stageType: stageTypeEnum,
                        screeningStageOption: screeningStageOptionEnum,
                        interviewStageOption: interviewStageOptionEnum,
                        assessmentStageOption: assessmentStageOptionEnum,
                    }
                }
            }
        }
    },
    response: {
        201: {
            type: 'object',
            properties: {
                id: { type: 'integer' },
                organizationId: { type: 'integer' },
                name: { type: 'string' },
                description: { type: 'string' },
                isActive: { type: 'boolean' },
                isDefault: { type: 'boolean' },
                hiringFlowStages: {
                    type: 'array',
                    items: hiringFlowStageSchema
                },
                createdBy: { type: 'integer' },
                createdByName: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
            }
        }
    },
    description: 'Create hiring flow for the current organization',
    tags: ['hiring-flow'],
    summary: 'Create Hiring Flow',
    security: [{ bearerAuth: [] }]
};

export const updateHiringFlowSchema = {
    params: {
        type: 'object',
        required: ['id'],
        properties: {
            id: { type: 'integer' }
        }
    },
    body: {
        type: 'object',
        required: ['name'],
        properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            isActive: { type: 'boolean' },
            isDefault: { type: 'boolean' }
        }
    },
    response: {
        200: {
            type: 'object',
            properties: {
                id: { type: 'integer' },
                organizationId: { type: 'integer' },
                name: { type: 'string' },
                description: { type: 'string' },
                isActive: { type: 'boolean' },
                isDefault: { type: 'boolean' },
                hiringFlowStages: {
                    type: 'array',
                    items: hiringFlowStageSchema
                },
                updatedBy: { type: 'integer' },
                updatedByName: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
            }
        }
    },
    description: 'Update hiring flow properties',
    tags: ['hiring-flow'],
    summary: 'Update Hiring Flow',
    security: [{ bearerAuth: [] }]
};

export const deleteHiringFlowSchema = {
    params: {
        type: 'object',
        required: ['id'],
        properties: {
            id: { type: 'integer' }
        }
    },
    response: {
        204: {
            type: 'null',
            description: 'Hiring flow deleted successfully'
        }
    },
    description: 'Delete hiring flow for the current organization',
    tags: ['hiring-flow'],
    summary: 'Delete Hiring Flow',
    security: [{ bearerAuth: [] }]
};

export const getLevelsSchema = {
    params: {
        type: 'object',
        required: ['stageId'],
        properties: {
            stageId: { type: 'integer' }
        }
    },
    response: {
        200: {
            type: 'array',
            items: hiringFlowLevelResponseSchema
        },
        404: {
            type: 'object',
            properties: {
                error: { type: 'string' }
            }
        },
        500: {
            type: 'object',
            properties: {
                error: { type: 'string' }
            }
        }
    },
    description: 'Get all levels for a specific stage',
    tags: ['hiring-flow'],
    summary: 'Get Stage Levels',
    security: [{ bearerAuth: [] }]
};

export const addLevelSchema = {
    params: {
        type: 'object',
        required: ['stageId'],
        properties: {
            stageId: { type: 'integer' }
        }
    },
    body: {
        type: 'object',
        required: ['levelName'],
        properties: {
            screeningStageOption: screeningStageOptionEnum,
            interviewStageOption: interviewStageOptionEnum,
            assessmentStageOption: assessmentStageOptionEnum,
            levelName: { type: 'string' },
            levelDescription: { type: 'string' },
            levelType: { type: 'string' },
            levelStatus: { type: 'string', default: 'Active' },
            levelOrder: { type: 'integer', description: 'Optional - if not provided, level will be added at the end' }
        }
    },
    response: {
        201: hiringFlowLevelResponseSchema,
        404: {
            type: 'object',
            properties: {
                error: { type: 'string' }
            }
        },
        500: {
            type: 'object',
            properties: {
                error: { type: 'string' }
            }
        }
    },
    description: 'Add a new level to a stage',
    tags: ['hiring-flow'],
    summary: 'Add Stage Level',
    security: [{ bearerAuth: [] }]
};

export const updateLevelSchema = {
    params: {
        type: 'object',
        required: ['levelId'],
        properties: {
            levelId: { type: 'integer' }
        }
    },
    body: {
        type: 'object',
        properties: {
            screeningStageOption: screeningStageOptionEnum,
            interviewStageOption: interviewStageOptionEnum,
            assessmentStageOption: assessmentStageOptionEnum,
            levelName: { type: 'string' },
            levelDescription: { type: 'string' },
            levelType: { type: 'string' },
            levelStatus: { type: 'string' },
            levelOrder: { type: 'integer' }
        }
    },
    response: {
        200: hiringFlowLevelResponseSchema,
        404: {
            type: 'object',
            properties: {
                error: { type: 'string' }
            }
        },
        500: {
            type: 'object',
            properties: {
                error: { type: 'string' }
            }
        }
    },
    description: 'Update a specific level',
    tags: ['hiring-flow'],
    summary: 'Update Level',
    security: [{ bearerAuth: [] }]
};

export const deleteLevelSchema = {
    params: {
        type: 'object',
        required: ['levelId'],
        properties: {
            levelId: { type: 'integer' }
        }
    },
    response: {
        204: {
            type: 'null',
            description: 'Level deleted successfully'
        },
        404: {
            type: 'object',
            properties: {
                error: { type: 'string' }
            }
        },
        500: {
            type: 'object',
            properties: {
                error: { type: 'string' }
            }
        }
    },
    description: 'Delete a specific level',
    tags: ['hiring-flow'],
    summary: 'Delete Level',
    security: [{ bearerAuth: [] }]
};

export const getStagesSchema = {
    params: {
        type: 'object',
        required: ['flowId'],
        properties: {
            flowId: { type: 'string' }
        }
    },
    response: {
        200: {
            type: 'array',
            items: hiringFlowStageSchema
        }
    },
    description: 'Get all stages for a hiring flow',
    tags: ['hiring-flow'],
    summary: 'Get Flow Stages',
    security: [{ bearerAuth: [] }]
};

export const addStageSchema = {
    params: {
        type: 'object',
        required: ['flowId'],
        properties: {
            flowId: { type: 'integer' }
        }
    },
    body: {
        type: 'object',
        required: ['stageName', 'stageType'],
        properties: {
            stageName: { type: 'string' },
            stageType: stageTypeEnum,
            stageOrder: { type: 'integer', description: 'Optional - if not provided, stage will be added at the end' },
            screeningStageOption: screeningStageOptionEnum,
            interviewStageOption: interviewStageOptionEnum,
            assessmentStageOption: assessmentStageOptionEnum
        }
    },
    response: {
        201: hiringFlowStageSchema
    },
    description: 'Add a new stage to a hiring flow',
    tags: ['hiring-flow'],
    summary: 'Add Flow Stage',
    security: [{ bearerAuth: [] }]
};

export const updateStageSchema = {
    params: {
        type: 'object',
        required: ['stageId'],
        properties: {
            stageId: { type: 'integer' }
        }
    },
    body: {
        type: 'object',
        properties: {
            stageName: { type: 'string' },
            stageOrder: { type: 'integer' },
            stageType: stageTypeEnum,
            screeningStageOption: screeningStageOptionEnum,
            interviewStageOption: interviewStageOptionEnum,
            assessmentStageOption: assessmentStageOptionEnum
        }
    },
    response: {
        200: hiringFlowStageSchema
    },
    description: 'Update a specific stage',
    tags: ['hiring-flow'],
    summary: 'Update Stage',
    security: [{ bearerAuth: [] }]
};

export const deleteStageSchema = {
    params: {
        type: 'object',
        required: ['stageId'],
        properties: {
            stageId: { type: 'integer' }
        }
    },
    response: {
        204: {
            type: 'null',
            description: 'Stage deleted successfully'
        }
    },
    description: 'Delete a specific stage',
    tags: ['hiring-flow'],
    summary: 'Delete Stage',
    security: [{ bearerAuth: [] }]
};

// Schema for reordering stages
const reorderStagesSchema = {
    tags: ['hiring-flow'],
    summary: 'Delete Stage',
    security: [{ bearerAuth: [] }],
    params: {
        type: 'object',
        properties: {
            flowId: { type: 'string', pattern: '^[0-9]+$' }
        },
        required: ['flowId']
    },
    body: {
        type: 'object',
        properties: {
            stageIds: {
                type: 'array',
                items: { type: 'integer' }
            }
        },
        required: ['stageIds']
    },
    response: {
        200: {
            type: 'object',
            properties: {
                id: { type: 'integer' },
                name: { type: 'string' },
                description: { type: ['string', 'null'] },
                isActive: { type: 'boolean' },
                isDefault: { type: 'boolean' },
                createdBy: { type: 'integer' },
                createdByName: { type: ['string', 'null'] },
                updatedBy: { type: ['integer', 'null'] },
                updatedByName: { type: ['string', 'null'] },
                deletedAt: { type: ['string', 'null'], format: 'date-time' },
                deletedBy: { type: ['integer', 'null'] },
                organizationId: { type: 'integer' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
                hiringFlowStages: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'integer' },
                            orgHiringFlowId: { type: 'integer' },
                            stageName: { type: 'string' },
                            stageOrder: { type: 'integer' },
                            stageType: stageTypeEnum,
                            screeningStageOption: screeningStageOptionEnum,
                            interviewStageOption: interviewStageOptionEnum,
                            assessmentStageOption: assessmentStageOptionEnum,
                            createdAt: { type: 'string', format: 'date-time' },
                            updatedAt: { type: 'string', format: 'date-time' }
                        }
                    }
                }
            }
        }
    }
};

// Schema for reordering levels
const reorderLevelsSchema = {
    tags: ['hiring-flow'],
    summary: 'reOrder Levels',
    security: [{ bearerAuth: [] }],
    params: {
        type: 'object',
        properties: {
            stageId: { type: 'string', pattern: '^[0-9]+$' }
        },
        required: ['stageId']
    },
    body: {
        type: 'object',
        properties: {
            levelIds: {
                type: 'array',
                items: { type: 'integer' }
            }
        },
        required: ['levelIds']
    },
    response: {
        200: {
            type: 'object',
            properties: {
                id: { type: 'integer' },
                orgHiringFlowId: { type: 'integer' },
                stageName: { type: 'string' },
                stageOrder: { type: 'integer' },
                stageType: stageTypeEnum,
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
                screeningStageOption: screeningStageOptionEnum,
                interviewStageOption: interviewStageOptionEnum,
                assessmentStageOption: assessmentStageOptionEnum
            }
        }
    }
};

// Export schemas
export {

    reorderStagesSchema,
    reorderLevelsSchema
};
