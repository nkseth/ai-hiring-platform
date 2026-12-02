import { applyCouponSchema, createCouponSchema, deleteCouponSchema, getCouponByIdSchema, getCouponsSchema, getOrganizationOptionsSchema, updateCouponSchema } from "./schema.js";

async function couponRoutes(fastify, options) {
  // Middleware to check if user is admin
  const checkAdmin = async (request, reply) => {
    if (request.user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Access denied. Admin privileges required.' });
    }
  };

  // Get all coupons with pagination and filtering
  fastify.get('/', {
    preValidation: [fastify.authenticate,fastify.checkAdmin]
    ,schema:getCouponsSchema
  }, async (request, reply) => {
    try {
      const { 
        uniqueId, 
        isActive, 
        page = 1, 
        pageSize = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = request.query;
      
      // Build filter object
      const filter = {};
      if (uniqueId) {
        filter.uniqueId = {
          contains: uniqueId,
          mode: 'insensitive'
        };
      }
      
      if (isActive !== undefined) {
        filter.isActive = isActive === 'true';
      }
      
      // Calculate pagination
      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const take = parseInt(pageSize);
      
      // Get total count for pagination
      const [coupons, total] = await Promise.all([
        fastify.prisma.coupons.findMany({
          where: filter,
          orderBy: { [sortBy]: sortOrder },
          skip,
          take,
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            },
            organizationsUsed: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            forOrganizations: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        }),
        fastify.prisma.coupons.count({
          where: filter
        })
      ]);
      
      // Return with pagination metadata
      reply.send({
        data: coupons,
        pagination: {
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          totalPages: Math.ceil(total / parseInt(pageSize))
        }
      });
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to fetch coupons" });
    }
  });

  // Get coupon by ID
  fastify.get('/:id', {
    preValidation: [fastify.authenticate,fastify.checkAdmin],
    schema:getCouponByIdSchema
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      
      const coupon = await fastify.prisma.coupons.findUnique({
        where: { id: Number(id) },
        include: {
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          organizationsUsed: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          forOrganizations: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      
      if (!coupon) {
        return reply.status(404).send({ error: 'Coupon not found' });
      }
      
      reply.send(coupon);
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to fetch coupon" });
    }
  });



  // Create coupon
  fastify.post('/', {
    preValidation: [fastify.authenticate, fastify.checkAdmin]
    ,schema: createCouponSchema
  }, async (request, reply) => {
    try {
      const {  
        uniqueId, 
        redeemLimit, 
        amount, 
        creationReason, 
        description, 
        expiryDate, 
        forSpecificOrganizations,
        oneTime,
        forOrganizationIds
      } = request.body;
      
      // Validate required fields
      if (!uniqueId || !amount || !creationReason || !expiryDate) {
        return reply.status(400).send({ 
          error: 'Missing required fields: uniqueId, amount, creationReason, and expiryDate are required' 
        });
      }
      
      // Check if uniqueId already exists
      const existingCoupon = await fastify.prisma.coupons.findUnique({
        where: { uniqueId }
      });
      
      if (existingCoupon) {
        return reply.status(400).send({ error: 'Coupon with this uniqueId already exists' });
      }
      
      // Create coupon with connect to specific organizations if needed
      const couponData = {
        uniqueId,
        redeemLimit,
        amount: parseFloat(amount),
        createdBy: request.user.id,
        creationReason,
        description,
        expiryDate: new Date(expiryDate),
        forSpecificOrganizations: forSpecificOrganizations || false,
        oneTime: oneTime || false,
        isActive: true
      };
      
      // If specific organizations are provided, connect them
      if (forSpecificOrganizations && forOrganizationIds && forOrganizationIds.length > 0) {
        couponData.forOrganizations = {
          connect: forOrganizationIds.map(id => ({ id: Number(id) }))
        };
      }
      
      const coupon = await fastify.prisma.coupons.create({
        data: couponData,
        include: {
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          forOrganizations: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      
      reply.status(201).send(coupon);
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to create coupon" });
    }
  });

  // Update coupon
  fastify.put('/:id', {
    preValidation: [fastify.authenticate, checkAdmin],
    schema: updateCouponSchema
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { 
        redeemLimit, 
        amount, 
        description, 
        expiryDate, 
        isActive,
        forSpecificOrganizations,
        oneTime,
        forOrganizationIds
      } = request.body;
      
      // Check if coupon exists
      const existingCoupon = await fastify.prisma.coupons.findUnique({
        where: { id: Number(id) },
        include: {
          forOrganizations: true
        }
      });
      
      if (!existingCoupon) {
        return reply.status(404).send({ error: 'Coupon not found' });
      }
      
      // Prepare update data
      const updateData = {};
      
      if (redeemLimit !== undefined) updateData.redeemLimit = redeemLimit;
      if (amount !== undefined) updateData.amount = parseFloat(amount);
      if (description !== undefined) updateData.description = description;
      if (expiryDate !== undefined) updateData.expiryDate = new Date(expiryDate);
      if (isActive !== undefined) updateData.isActive = isActive;
      if (forSpecificOrganizations !== undefined) updateData.forSpecificOrganizations = forSpecificOrganizations;
      if (oneTime !== undefined) updateData.oneTime = oneTime;
      
      // Handle organization connections if needed
      if (forSpecificOrganizations && forOrganizationIds) {
        // Disconnect all existing organizations first
        await fastify.prisma.coupons.update({
          where: { id: Number(id) },
          data: {
            forOrganizations: {
              disconnect: existingCoupon.forOrganizations.map(org => ({ id: org.id }))
            }
          }
        });
        
        // Then connect new organizations
        updateData.forOrganizations = {
          connect: forOrganizationIds.map(orgId => ({ id: Number(orgId) }))
        };
      }
      
      const updatedCoupon = await fastify.prisma.coupons.update({
        where: { id: Number(id) },
        data: updateData,
        include: {
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          organizationsUsed: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          forOrganizations: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      
      reply.send(updatedCoupon);
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to update coupon" });
    }
  });

  // Delete coupon
  fastify.delete('/:id', {
    preValidation: [fastify.authenticate, checkAdmin],
    schema: deleteCouponSchema
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      
      // Check if coupon exists
      const coupon = await fastify.prisma.coupons.findUnique({
        where: { id: Number(id) },
        include: {
          organizationsUsed: true,
          transactions: true
        }
      });
      
      if (!coupon) {
        return reply.status(404).send({ error: 'Coupon not found' });
      }
      
      // Check if coupon has been used
      if (coupon.organizationsUsed.length > 0 || coupon.transactions.length > 0) {
        return reply.status(400).send({ 
          error: 'Cannot delete coupon as it has been used by organizations or in transactions' 
        });
      }
      
      // Delete coupon
      await fastify.prisma.coupons.delete({
        where: { id: Number(id) }
      });
      
      reply.status(204).send();
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to delete coupon" });
    }
  });

  // Apply coupon
  fastify.post('/apply', {
    preValidation: [fastify.authenticate],
    schema:applyCouponSchema
  }, async (request, reply) => {
    try {
      const { uniqueId, organizationId } = request.body;
      
      if (!uniqueId || !organizationId) {
        return reply.status(400).send({ 
          error: 'Missing required fields: uniqueId and organizationId are required' 
        });
      }
      
      // Get the organization
      const organization = await fastify.prisma.organizations.findUnique({
        where: { id: Number(organizationId) }
      });
      
      if (!organization) {
        return reply.status(404).send({ error: 'Organization not found' });
      }
      
      // Get the coupon
      const coupon = await fastify.prisma.coupons.findUnique({
        where: { uniqueId },
        include: {
          organizationsUsed: {
            where: { id: Number(organizationId) }
          },
          forOrganizations: true
        }
      });
      
      if (!coupon) {
        return reply.status(404).send({ error: 'Coupon not found' });
      }
      
      // Check if coupon is active
      if (!coupon.isActive) {
        return reply.status(400).send({ error: 'Coupon is not active' });
      }
      
      // Check if coupon has expired
      if (new Date() > new Date(coupon.expiryDate)) {
        return reply.status(400).send({ error: 'Coupon has expired' });
      }
      
      // Check if coupon is for specific organizations
      if (coupon.forSpecificOrganizations && coupon.forOrganizations.length > 0) {
        const isAllowed = coupon.forOrganizations.some(org => org.id === Number(organizationId));
        if (!isAllowed) {
          return reply.status(403).send({ error: 'This coupon is not valid for your organization' });
        }
      }
      
      // Check if organization has already used this coupon
      if (coupon.organizationsUsed.length > 0) {
        return reply.status(400).send({ error: 'This coupon has already been used by your organization' });
      }
      
      // Check if coupon has reached its redeem limit
      if (coupon.redeemLimit) {
        const usedCount = await fastify.prisma.organizations.count({
          where: {
            couponsUsed: {
              some: {
                id: coupon.id
              }
            }
          }
        });
        
        if (usedCount >= coupon.redeemLimit) {
          return reply.status(400).send({ error: 'Coupon redeem limit has been reached' });
        }
      }
      
      // Apply the coupon by connecting organization to the coupon
      const updatedCoupon = await fastify.prisma.coupons.update({
        where: { id: coupon.id },
        data: {
          organizationsUsed: {
            connect: { id: Number(organizationId) }
          }
        },
        include: {
          organizationsUsed: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      
      reply.send({
        message: 'Coupon applied successfully',
        coupon: updatedCoupon
      });
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to apply coupon" });
    }
  });
}

export default  couponRoutes;