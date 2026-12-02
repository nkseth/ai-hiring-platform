import {
  getServicesSchema,
  createServiceSchema,
  updateServiceSchema,
  deleteServiceSchema,
  getServiceByIdSchema,
} from "./services-schema.js";

// Helper functions for category metadata
function getCategoryDisplayName(category) {
  const categoryMap = {
    CORE: "Core Services",
    AI: "AI Services", 
    VERIFICATION: "Verification Services",
    ASSESSMENT: "Assessment Services",
    COMMUNICATION: "Communication Services"
  };
  return categoryMap[category] || category;
}

function getCategoryDescription(category) {
  const descriptionMap = {
    CORE: "Essential services for basic hiring operations",
    AI: "AI-powered intelligent hiring services",
    VERIFICATION: "Background and document verification services", 
    ASSESSMENT: "Skill and qualification assessment tools",
    COMMUNICATION: "Interview and communication management tools"
  };
  return descriptionMap[category] || "";
}

async function adminServicesRoutes(fastify, options) {
  /**
   * GET /services
   * Get all available services with filtering options
   */
  fastify.get(
    "/services",
    {
      schema: getServicesSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { category, includeUsage = false, isActive } = request.query;

        // Build where clause for filtering
        const whereClause = {};
        if (category) {
          whereClause.category = category;
        }
        if (isActive !== undefined) {
          whereClause.isActive = isActive;
        }

        // Fetch services from database
        const services = await fastify.prisma.service.findMany({
          where: whereClause,
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            },
            ...(includeUsage && {
              planServices: {
                select: {
                  credits: true
                }
              },
              creditTransactions: {
                select: {
                  amount: true,
                  transactionType: true
                }
              }
            })
          },
          orderBy: [
            { isCore: 'desc' },
            { category: 'asc' },
            { displayName: 'asc' }
          ]
        });

        // Calculate usage statistics if requested
        let servicesWithUsage = services;
        if (includeUsage) {
          servicesWithUsage = services.map(service => {
            const planCount = service.planServices?.length || 0;
            const totalCreditsAllocated = service.planServices?.reduce((sum, ps) => sum + Number(ps.credits), 0) || 0;
            const averageCreditsPerPlan = planCount > 0 ? Math.round(totalCreditsAllocated / planCount) : 0;

            return {
              ...service,
              usage: {
                totalPlans: planCount,
                totalCreditsAllocated,
                averageCreditsPerPlan
              },
              // Remove the raw relations to clean up response
              planServices: undefined,
              creditTransactions: undefined
            };
          });
        }

        // Get categories with counts
        const categories = await fastify.prisma.service.groupBy({
          by: ['category'],
          _count: {
            category: true
          },
          where: { isActive: true }
        });

        const categoriesWithMetadata = categories.map(cat => ({
          name: cat.category,
          displayName: getCategoryDisplayName(cat.category),
          description: getCategoryDescription(cat.category),
          serviceCount: cat._count.category
        }));

        return reply.send({
          success: true,
          data: {
            services: servicesWithUsage,
            categories: categoriesWithMetadata,
            totalServices: await fastify.prisma.service.count(),
            filteredCount: services.length
          }
        });

      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch services",
        });
      }
    }
  );

  /**
   * GET /services/:serviceId
   * Get a specific service by ID
   */
  fastify.get(
    "/services/:serviceId",
    {
      schema: getServiceByIdSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { serviceId } = request.params;
        const { includeUsage = false } = request.query;

        // Fetch service from database
        const service = await fastify.prisma.service.findUnique({
          where: { 
            name: serviceId // serviceId is the ServiceNameEnum value
          },
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            },
            ...(includeUsage && {
              planServices: {
                include: {
                  plan: {
                    select: {
                      id: true,
                      name: true,
                      isActive: true
                    }
                  }
                },
                select: {
                  credits: true,
                  plan: true
                }
              },
              creditTransactions: {
                select: {
                  amount: true,
                  transactionType: true,
                  createdAt: true
                },
                orderBy: {
                  createdAt: 'desc'
                },
                take: 10 // Last 10 transactions
              }
            })
          }
        });
        
        if (!service) {
          return reply.status(404).send({
            success: false,
            error: "Service not found",
          });
        }

        let serviceData = { ...service };

        // Add usage statistics if requested
        if (includeUsage) {
          const planCount = service.planServices?.length || 0;
          const totalCreditsAllocated = service.planServices?.reduce((sum, ps) => sum + Number(ps.credits), 0) || 0;
          const averageCreditsPerPlan = planCount > 0 ? Math.round(totalCreditsAllocated / planCount) : 0;

          serviceData.usage = {
            totalPlans: planCount,
            totalCreditsAllocated,
            averageCreditsPerPlan,
            plansUsingService: service.planServices?.map(ps => ps.plan) || [],
            recentTransactions: service.creditTransactions || []
          };

          // Clean up the response
          delete serviceData.planServices;
          delete serviceData.creditTransactions;
        }

        return reply.send({
          success: true,
          data: serviceData
        });

      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch service",
        });
      }
    }
  );

  /**
   * POST /services
   * Create a new service
   */
  fastify.post(
    "/services",
    {
      schema: createServiceSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { name, displayName, description, category, isCore, defaultCredits, unitCost, features, metadata } = request.body;
        const adminId = request.user.id;

        // Check if service already exists
        const existingService = await fastify.prisma.service.findUnique({
          where: { name }
        });

        if (existingService) {
          return reply.status(409).send({
            success: false,
            error: "Service with this name already exists",
          });
        }

        // Create new service
        const newService = await fastify.prisma.service.create({
          data: {
            name,
            displayName,
            description,
            category,
            isCore: isCore || false,
            defaultCredits,
            unitCost,
            features,
            metadata,
            createdBy: adminId
          },
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        });

        return reply.status(201).send({
          success: true,
          data: newService,
          message: "Service created successfully"
        });

      } catch (error) {
        fastify.log.error(error);
        
        // Handle Prisma enum validation errors
        if (error.code === 'P2002') {
          return reply.status(409).send({
            success: false,
            error: "Service with this name already exists",
          });
        }
        
        return reply.status(500).send({
          success: false,
          error: "Failed to create service",
        });
      }
    }
  );

  /**
   * PUT /services/:serviceId
   * Update an existing service
   */
  fastify.put(
    "/services/:serviceId",
    {
      schema: updateServiceSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { serviceId } = request.params;
        const updateData = request.body;
        const adminId = request.user.id;

        // Check if service exists
        const existingService = await fastify.prisma.service.findUnique({
          where: { name: serviceId }
        });

        if (!existingService) {
          return reply.status(404).send({
            success: false,
            error: "Service not found",
          });
        }

        // Check if service is being used in active plans (if name is being changed)
        if (updateData.name && updateData.name !== serviceId) {
          const activeUsage = await fastify.prisma.billingPlanService.count({
            where: {
              serviceName: serviceId,
              plan: {
                isActive: true
              }
            }
          });

          if (activeUsage > 0) {
            return reply.status(400).send({
              success: false,
              error: "Cannot change service name - service is currently used in active billing plans",
            });
          }
        }

        // Update service
        const updatedService = await fastify.prisma.service.update({
          where: { name: serviceId },
          data: {
            ...updateData,
            updatedAt: new Date()
          },
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        });

        return reply.send({
          success: true,
          data: updatedService,
          message: "Service updated successfully"
        });

      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          success: false,
          error: "Failed to update service",
        });
      }
    }
  );

  /**
   * DELETE /services/:serviceId
   * Delete a service (soft delete)
   */
  fastify.delete(
    "/services/:serviceId",
    {
      schema: deleteServiceSchema,
      preValidation: [fastify.authenticate, fastify.checkAdmin],
    },
    async (request, reply) => {
      try {
        const { serviceId } = request.params;
        const adminId = request.user.id;

        // Check if service exists
        const existingService = await fastify.prisma.service.findUnique({
          where: { name: serviceId }
        });

        if (!existingService) {
          return reply.status(404).send({
            success: false,
            error: "Service not found",
          });
        }

        // Check if service is being used in any plans
        const [planUsage, creditTransactions] = await Promise.all([
          fastify.prisma.billingPlanService.count({
            where: { serviceName: serviceId }
          }),
          fastify.prisma.creditTransaction.count({
            where: { serviceName: serviceId }
          })
        ]);

        if (planUsage > 0 || creditTransactions > 0) {
          // Soft delete - just mark as inactive
          const deactivatedService = await fastify.prisma.service.update({
            where: { name: serviceId },
            data: {
              isActive: false,
              updatedAt: new Date()
            }
          });

          return reply.send({
            success: true,
            message: "Service deactivated (soft delete) - service is being used in existing plans or transactions",
            data: deactivatedService
          });
        } else {
          // Hard delete - no usage found
          await fastify.prisma.service.delete({
            where: { name: serviceId }
          });

          return reply.send({
            success: true,
            message: "Service deleted successfully"
          });
        }

      } catch (error) {
        fastify.log.error(error);
        return reply.status(500).send({
          success: false,
          error: "Failed to delete service",
        });
      }
    }
  );
}

export default adminServicesRoutes;
