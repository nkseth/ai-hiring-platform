/**
 * Credit Management Service
 * Handles subscription credits, booster credits, and credit consumption
 */

// Define CoreServiceEnum manually for consistent validation
const CoreServiceEnum = {
  JOB_POSTING: 'JOB_POSTING',
  ASSESSMENT: 'ASSESSMENT',
  SOURCING: 'SOURCING', 
  SCREENING: 'SCREENING',
  INTERVIEW: 'INTERVIEW',
  HIRING: 'HIRING',
  OFFER: 'OFFER',
  INTERVIEW_SCHEDULING: 'INTERVIEW_SCHEDULING',
  BACKGROUND_CHECK: 'BACKGROUND_CHECK',
  REFERENCE_CHECK: 'REFERENCE_CHECK',
  DOCUMENT_VERIFICATION: 'DOCUMENT_VERIFICATION',
  OFFER_MANAGEMENT: 'OFFER_MANAGEMENT'
};

const CREDIT_TYPES = {
  SUBSCRIPTION: 'SUBSCRIPTION',
  BOOSTER: 'BOOSTER'
};

// CreditConsumptionRate.serviceName is ServiceNameEnum; org balances use CoreServiceEnum.
const SERVICE_TYPE_TO_RATE_NAME = {
  SOURCING: 'RESUME_PARSING',
  SCREENING: 'SCREENING',
  ASSESSMENT: 'SKILL_ASSESSMENT',
  INTERVIEW: 'VIDEO_INTERVIEW',
  OFFER: 'OFFER_MANAGEMENT',
  HIRING: 'JOB_POSTING',
};

const TRANSACTION_TYPES = {
  ADDED: 'ADDED',
  CONSUMED: 'CONSUMED',
  RESET: 'RESET',
  CLEARED: 'CLEARED'
};

// Use CoreServiceEnum values for validation
const VALID_SERVICE_TYPES = Object.values(CoreServiceEnum);

class CreditManagementService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  /**
   * Validate if service type is valid using CoreServiceEnum
   * @param {string} serviceType - Service type to validate
   * @returns {boolean} - True if valid
   */
  isValidServiceType(serviceType) {
    return VALID_SERVICE_TYPES.includes(serviceType.toUpperCase());
  }

  /**
   * Normalize service type to enum value
   * @param {string} serviceType - Service type to normalize
   * @returns {string} - Normalized service type
   */
  normalizeServiceType(serviceType) {
    // Defensive: Ensure serviceType is a string
    if (typeof serviceType !== 'string') {
      throw new Error(`Service type must be a string, received: ${typeof serviceType}`);
    }
    
    const normalized = serviceType.toUpperCase();
    if (!this.isValidServiceType(normalized)) {
      throw new Error(`Invalid service type: ${serviceType}. Valid types: ${VALID_SERVICE_TYPES.join(', ')}`);
    }
    return normalized;
  }

  /**
   * Credits to deduct for one use of this service type.
   * Each hiring-flow stage of that type (e.g. 2 INTERVIEW stages) bills this amount
   * from that type's organization credit pool.
   */
  async getCreditsRequired(serviceType) {
    const normalized = typeof serviceType === 'string' ? serviceType.toUpperCase() : serviceType;
    const rateName = SERVICE_TYPE_TO_RATE_NAME[normalized] || normalized;
    try {
      const rate = await this.prisma.creditConsumptionRate.findFirst({
        where: { serviceName: rateName },
        select: { credits: true },
      });
      const amount = Number(rate?.credits);
      return Number.isFinite(amount) && amount > 0 ? amount : 1;
    } catch {
      return 1;
    }
  }

  /**
   * Determine if a plan is a base subscription or booster
   * @param {string} statementDescriptor - Stripe statement descriptor
   * @returns {string} 'subscription' | 'booster'
   */
  getPlanType(statementDescriptor) {
    if (!statementDescriptor) return 'hireflow-subscription';
    
    const descriptor = statementDescriptor.toLowerCase();
    if (descriptor.includes('hireflow-booster')) {
      return 'hireflow-booster';
    }
    if (descriptor.includes('hireflow-subscription')) {
      return 'hireflow-subscription';
    }
    
    // Default to subscription if unclear
    return 'hireflow-subscription';
  }

  /**
   * Extract credit amounts from plan metadata
   * @param {Object} planMetadata - Plan metadata containing credit information
   * @returns {Object} Credit allocation by service type
   */
  extractCreditsFromMetadata(planMetadata) {
    const credits = {};
    
    // Parse credit metadata - expecting format like:
    // SCREENING_credits: "100", ASSESSMENT_credits: "50", etc.
    for (const [key, value] of Object.entries(planMetadata || {})) {
      if (key.endsWith('_credits')) {
        const serviceType = key.replace('_credits', '').toUpperCase();
        
        // Validate service type against CoreServiceEnum
        if (this.isValidServiceType(serviceType)) {
          credits[serviceType] = parseFloat(value) || 0;
        } else {
          console.warn(`Skipping invalid service type in metadata: ${serviceType}`);
        }
      }
    }

    return credits;
  }

  /**
   * Add subscription credits to organization
   * @param {number} organizationId - Organization ID
   * @param {Object} planMetadata - Plan metadata with credit information
   * @param {string} subscriptionId - Stripe subscription ID
   * @param {string} planType - 'subscription' | 'booster'
   */
  async addCreditsToOrganization(organizationId, planMetadata, subscriptionId, planType = 'subscription') {
    const credits = this.extractCreditsFromMetadata(planMetadata);
    const transactions = [];

    try {
      // Begin transaction
      await this.prisma.$transaction(async (prisma) => {
        // First, if this is a subscription renewal, clear existing subscription credits
        if (planType === 'subscription') {
          await this.clearSubscriptionCredits(organizationId, prisma);
        }

        // Add new credits for each service type
        for (const [serviceType, creditAmount] of Object.entries(credits)) {
          if (creditAmount > 0) {
            // Service type is already validated and normalized
            const normalizedServiceType = serviceType; // Already uppercase and validated

            const creditRecord = await prisma.organizationCredit.upsert({
              where: {
                organizationId_serviceType: {
                  organizationId,
                  serviceType: normalizedServiceType
                }
              },
              update: {
                subscriptionCredits: planType === 'subscription' ? creditAmount : undefined,
                boosterCredits: planType === 'booster' ? 
                  { increment: creditAmount } : undefined,
                lastUpdated: new Date(),
                subscriptionId: planType === 'subscription' ? subscriptionId : undefined
              },
              create: {
                organizationId,
                serviceType: normalizedServiceType,
                subscriptionCredits: planType === 'subscription' ? creditAmount : 0,
                boosterCredits: planType === 'booster' ? creditAmount : 0,
                consumedCredits: 0,
                lastUpdated: new Date(),
                subscriptionId: planType === 'subscription' ? subscriptionId : null
              }
            });

            transactions.push(creditRecord);

            // Log the credit addition
            await prisma.creditTransaction.create({
              data: {
                organizationId,
                serviceType: normalizedServiceType,
                creditType: planType.toUpperCase(),
                amount: creditAmount,
                transactionType: 'ADDED',
                description: `${planType === 'subscription' ? 'Subscription' : 'Booster'} credits added`,
                subscriptionId,
                createdAt: new Date()
              }
            });
          }
        }

        // Update organization billing status
        await prisma.organizations.update({
          where: { id: organizationId },
          data: {
            isPaid: true,
            lastPaymentDate: new Date(),
            paymentStatus: 'COMPLETED'
          }
        });
      });

      return {
        success: true,
        creditsAdded: credits,
        planType,
        transactions
      };

    } catch (error) {
      console.error('Error adding credits to organization:', error);
      throw new Error(`Failed to add credits: ${error.message}`);
    }
  }

  /**
   * Clear subscription credits (not booster credits)
   * @param {number} organizationId - Organization ID
   * @param {Object} prisma - Prisma transaction instance
   */
  async clearSubscriptionCredits(organizationId, prisma = this.prisma) {
    await prisma.organizationCredit.updateMany({
      where: { organizationId },
      data: {
        subscriptionCredits: 0,
        lastUpdated: new Date()
      }
    });

    // Log the credit clearing
    await prisma.creditTransaction.create({
      data: {
        organizationId,
        serviceType: 'ASSESSMENT', // Use valid CoreServiceEnum value instead of 'ALL'
        creditType: 'SUBSCRIPTION',
        amount: 0,
        transactionType: 'RESET',
        description: 'Subscription credits reset for renewal',
        createdAt: new Date()
      }
    });
  }

  /**
   * Clear all credits (subscription and booster) when subscription is cancelled
   * @param {number} organizationId - Organization ID
   * @param {string} subscriptionId - Stripe subscription ID
   */
  async clearAllCredits(organizationId, subscriptionId) {
    try {
      await this.prisma.$transaction(async (prisma) => {
        // Get current credits for logging
        const currentCredits = await prisma.organizationCredit.findMany({
          where: { organizationId }
        });

        // Clear all credits
        await prisma.organizationCredit.updateMany({
          where: { organizationId },
          data: {
            subscriptionCredits: 0,
            boosterCredits: 0,
            lastUpdated: new Date()
          }
        });

        // Log the credit clearing for each service type
        for (const credit of currentCredits) {
          await prisma.creditTransaction.create({
            data: {
              organizationId,
              serviceType: credit.serviceType,
              creditType: 'ALL',
              amount: -(credit.subscriptionCredits + credit.boosterCredits),
              transactionType: 'CONSUMED',
              description: 'All credits cleared due to subscription cancellation',
              subscriptionId,
              createdAt: new Date()
            }
          });
        }

        // Update organization billing status
        await prisma.organizations.update({
          where: { id: organizationId },
          data: {
            isPaid: false,
            paymentStatus: 'FAILED'
          }
        });
      });

      return { success: true };

    } catch (error) {
      console.error('Error clearing credits:', error);
      throw new Error(`Failed to clear credits: ${error.message}`);
    }
  }

  /**
   * Consume credits when organization uses a service
   * @param {number} organizationId - Organization ID
   * @param {string} serviceType - Service type from CoreServiceEnum
   * @param {number} creditAmount - Amount of credits to consume
   * @param {string} description - Description of the consumption
   * @param {Object} metadata - Additional metadata
   */
  async consumeCredits(organizationId, serviceType, creditAmount, description, metadata = {}) {
    // Validate and normalize service type
    const normalizedServiceType = this.normalizeServiceType(serviceType);

    try {
      return await this.prisma.$transaction(async (prisma) => {
        // Lock the row before reading the balance. Without this, two concurrent
        // requests for the same org+service can both read the same balance,
        // both pass the "sufficient credits" check below, and both consume -
        // overdrawing the org past its actual limit (classic check-then-write race).
        await prisma.$queryRaw`
          SELECT id FROM organization_credits
          WHERE organization_id = ${organizationId} AND service_type = ${normalizedServiceType}::"CoreServiceEnum"
          FOR UPDATE
        `;

        // Get current credit balance
        const creditRecord = await prisma.organizationCredit.findUnique({
          where: {
            organizationId_serviceType: {
              organizationId,
              serviceType: normalizedServiceType
            }
          }
        });

        if (!creditRecord) {
          throw new Error(`No credit record found for organization ${organizationId} and service ${normalizedServiceType}`);
        }

        const totalAvailable = Number(creditRecord.subscriptionCredits) + Number(creditRecord.boosterCredits);
        const totalConsumed = Number(creditRecord.consumedCredits);
        const availableCredits = totalAvailable - totalConsumed;

        if (availableCredits < creditAmount) {
          throw new Error(`Insufficient credits. Available: ${availableCredits}, Required: ${creditAmount}`);
        }

        // Update consumed credits
        const updatedRecord = await prisma.organizationCredit.update({
          where: {
            organizationId_serviceType: {
              organizationId,
              serviceType: normalizedServiceType
            }
          },
          data: {
            consumedCredits: { increment: creditAmount },
            lastUpdated: new Date()
          }
        });

        // Log the credit consumption
        const transaction = await prisma.creditTransaction.create({
          data: {
            organizationId,
            serviceType: normalizedServiceType,
            creditType: 'CONSUMPTION',
            amount: -creditAmount,
            transactionType: 'CONSUMED',
            description,
            metadata: JSON.stringify(metadata),
            createdAt: new Date()
          }
        });

        return {
          success: true,
          creditConsumed: creditAmount,
          remainingCredits: availableCredits - creditAmount,
          creditRecord: updatedRecord,
          transaction
        };
      });

    } catch (error) {
      console.error('Error consuming credits:', error);
      throw error;
    }
  }

  /**
   * Get organization credit balance
   * @param {number} organizationId - Organization ID
   * @param {string} serviceType - Optional service type filter
   */
  async getCreditBalance(organizationId, serviceType = null) {
    try {
      const where = { organizationId };
      if (serviceType) {
        where.serviceType = this.normalizeServiceType(serviceType);
      }

      const credits = await this.prisma.organizationCredit.findMany({
        where,
        include: {
          organization: {
            select: { name: true, orgId: true }
          }
        }
      });

      return credits.map(credit => ({
        serviceType: credit.serviceType,
        subscriptionCredits: credit.subscriptionCredits,
        boosterCredits: credit.boosterCredits,
        consumedCredits: credit.consumedCredits,
        availableCredits: (credit.subscriptionCredits + credit.boosterCredits) - credit.consumedCredits,
        lastUpdated: credit.lastUpdated,
        organization: credit.organization
      }));

    } catch (error) {
      console.error('Error getting credit balance:', error);
      throw new Error(`Failed to get credit balance: ${error.message}`);
    }
  }

  /**
   * Get credit transaction history
   * @param {number} organizationId - Organization ID
   * @param {Object} options - Query options (limit, offset, serviceType, etc.)
   */
  async getCreditHistory(organizationId, options = {}) {
    const {
      limit = 50,
      offset = 0,
      serviceType = null,
      transactionType = null,
      startDate = null,
      endDate = null
    } = options;

    try {
      const where = { organizationId };
      
      if (serviceType) where.serviceType = this.normalizeServiceType(serviceType);
      if (transactionType) where.transactionType = transactionType.toUpperCase();
      if (startDate) where.createdAt = { gte: new Date(startDate) };
      if (endDate) {
        where.createdAt = where.createdAt || {};
        where.createdAt.lte = new Date(endDate);
      }

      const [transactions, total] = await Promise.all([
        this.prisma.creditTransaction.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset,
          include: {
            organization: {
              select: { name: true, orgId: true }
            }
          }
        }),
        this.prisma.creditTransaction.count({ where })
      ]);

      return {
        transactions,
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      };

    } catch (error) {
      console.error('Error getting credit history:', error);
      throw new Error(`Failed to get credit history: ${error.message}`);
    }
  }

  /**
   * Check if organization has sufficient credits for a service
   * @param {number} organizationId - Organization ID
   * @param {string} serviceType - Service type
   * @param {number} requiredCredits - Required credit amount
   */
  async checkCreditAvailability(organizationId, serviceType, requiredCredits) {
    try {
      const normalizedServiceType = this.normalizeServiceType(serviceType);
      
      console.log(`[CREDIT CHECK] Org: ${organizationId}, Service: ${serviceType} -> ${normalizedServiceType}, Required: ${requiredCredits}`);
      
      const creditRecord = await this.prisma.organizationCredit.findUnique({
        where: {
          organizationId_serviceType: {
            organizationId,
            serviceType: normalizedServiceType
          }
        }
      });

      if (!creditRecord) {
        console.log(`[CREDIT CHECK] No credit record found for org ${organizationId}, service ${normalizedServiceType}`);
        return {
          hasCredits: false,
          availableCredits: 0,
          requiredCredits,
          message: 'No credit record found'
        };
      }

      const totalAvailable = Number(creditRecord.subscriptionCredits) + Number(creditRecord.boosterCredits);
      const availableCredits = totalAvailable - Number(creditRecord.consumedCredits);
      const hasCredits = availableCredits >= requiredCredits;

      console.log(`[CREDIT CHECK] Found record: Subscription=${creditRecord.subscriptionCredits}, Booster=${creditRecord.boosterCredits}, Consumed=${creditRecord.consumedCredits}, Available=${availableCredits}`);

      return {
        hasCredits,
        availableCredits,
        requiredCredits,
        shortfall: hasCredits ? 0 : requiredCredits - availableCredits,
        message: hasCredits ? 'Sufficient credits available' : 'Insufficient credits'
      };

    } catch (error) {
      console.error('Error checking credit availability:', error);
      throw new Error(`Failed to check credit availability: ${error.message}`);
    }
  }
}

export default CreditManagementService;