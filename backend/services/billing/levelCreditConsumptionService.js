/**
 * Level Credit Consumption Service
 * Handles credit consumption for level completions in the hiring flow
 */

import CreditManagementService from './creditManagementService.js';

/**
 * Maps hiring stage types to CoreServiceEnum values for credit consumption
 */
const STAGE_TYPE_TO_SERVICE_TYPE = {
  SOURCING: 'SOURCING',
  SCREENING: 'SCREENING', 
  ASSESSMENT: 'ASSESSMENT',
  INTERVIEW: 'INTERVIEW',
  HIRING: 'HIRING',
  OFFER: 'OFFER'
};

class LevelCreditConsumptionService {
  constructor(prisma) {
    this.prisma = prisma;
    this.creditService = new CreditManagementService(prisma);
  }

  /**
   * Map stage type to service type for credit consumption
   * @param {string} stageType - Stage type from HiringStageType enum
   * @returns {string} - Corresponding CoreServiceEnum value
   */
  mapStageTypeToServiceType(stageType) {
    const serviceType = STAGE_TYPE_TO_SERVICE_TYPE[stageType];
    if (!serviceType) {
      throw new Error(`Unknown stage type: ${stageType}. Cannot map to service type for credit consumption.`);
    }
    return serviceType;
  }

  async creditsFor(stageType) {
    return this.creditService.getCreditsRequired(this.mapStageTypeToServiceType(stageType));
  }

  /**
   * Check if organization has sufficient credits for level completion
   * @param {number} organizationId - Organization ID
   * @param {string} stageType - Stage type
   * @returns {Promise<boolean>} - True if sufficient credits available
   */
  async checkCreditAvailability(organizationId, stageType) {
    try {
      const serviceType = this.mapStageTypeToServiceType(stageType);
      const required = await this.creditService.getCreditsRequired(serviceType);
      const check = await this.creditService.checkCreditAvailability(organizationId, serviceType, required);
      return check.hasCredits;
    } catch (error) {
      console.error('Error checking credit availability:', error);
      return false;
    }
  }

  /**
   * Reserve credits for level completion (consumed but tracked for potential reversal)
   * @param {number} organizationId - Organization ID
   * @param {string} stageType - Stage type
   * @param {Object} levelData - Level information
   * @returns {Promise<Object>} - Transaction result with transaction ID for reversal
   */
  async reserveCreditsForLevel(organizationId, stageType, levelData) {
    try {
      const serviceType = this.mapStageTypeToServiceType(stageType);
      const creditAmount = await this.creditsFor(stageType);
      
      const result = await this.creditService.consumeCredits(
        organizationId,
        serviceType,
        creditAmount,
        `Stage processing started: ${levelData.name || levelData.stageType || 'Stage ' + (levelData.stageProgressId || levelData.levelId)}`,
        {
          levelId: levelData.levelId,
          stageProgressId: levelData.stageProgressId,
          candidateId: levelData.candidateId,
          jobId: levelData.jobId,
          reservationType: 'STAGE_PROCESSING',
          creditAmount,
          reservedAt: new Date().toISOString()
        }
      );

      return {
        success: true,
        transactionId: result.creditRecord.id,
        creditConsumed: creditAmount,
        serviceType,
        metadata: result
      };
    } catch (error) {
      console.error('Error reserving credits for level:', error);
      throw new Error(`Failed to reserve credits for level completion: ${error.message}`);
    }
  }

  /**
   * Confirm credit consumption for successful level completion
   * @param {number} organizationId - Organization ID
   * @param {string} stageType - Stage type
   * @param {Object} levelData - Level information
   * @param {string} transactionId - Original transaction ID from reservation
   * @returns {Promise<Object>} - Confirmation result
   */
  async confirmLevelCreditConsumption(organizationId, stageType, levelData, transactionId) {
    try {
      const serviceType = this.mapStageTypeToServiceType(stageType);
      const creditAmount = await this.creditsFor(stageType);
      
      // Log the confirmation transaction
      await this.prisma.creditTransaction.create({
        data: {
          organizationId,
          serviceType,
          creditType: 'CONSUMPTION_CONFIRMED',
          amount: 0, // No additional credit change, just confirmation
          transactionType: 'CONFIRMED',
          description: `Stage completion confirmed: ${levelData.name || levelData.stageType || 'Stage ' + (levelData.stageProgressId || levelData.levelId)}`,
          metadata: JSON.stringify({
            levelId: levelData.levelId,
            stageProgressId: levelData.stageProgressId,
            candidateId: levelData.candidateId,
            jobId: levelData.jobId,
            originalTransactionId: transactionId,
            confirmedAt: new Date().toISOString()
          }),
          createdAt: new Date()
        }
      });

      return {
        success: true,
        message: 'Level credit consumption confirmed',
        creditConsumed: creditAmount,
        serviceType
      };
    } catch (error) {
      console.error('Error confirming level credit consumption:', error);
      throw new Error(`Failed to confirm level credit consumption: ${error.message}`);
    }
  }

  /**
   * Revert credit consumption for failed level completion
   * @param {number} organizationId - Organization ID
   * @param {string} stageType - Stage type
   * @param {Object} levelData - Level information
   * @param {string} transactionId - Original transaction ID from reservation
   * @returns {Promise<Object>} - Reversal result
   */
  async revertLevelCreditConsumption(organizationId, stageType, levelData, transactionId) {
    try {
      const serviceType = this.mapStageTypeToServiceType(stageType);
      const creditAmount = await this.creditsFor(stageType);
      
      // Add credits back to organization
      await this.prisma.$transaction(async (prisma) => {
        // Update the credit record to reduce consumed credits
        await prisma.organizationCredit.update({
          where: {
            organizationId_serviceType: {
              organizationId,
              serviceType
            }
          },
          data: {
            consumedCredits: { decrement: creditAmount },
            lastUpdated: new Date()
          }
        });

        // Log the reversal transaction
        await prisma.creditTransaction.create({
          data: {
            organizationId,
            serviceType,
            creditType: 'CONSUMPTION_REVERTED',
            amount: creditAmount, // Positive amount indicates credit back
            transactionType: 'REVERTED',
            description: `Stage completion failed - credit reverted: ${levelData.name || levelData.stageType || 'Stage ' + (levelData.stageProgressId || levelData.levelId)}`,
            metadata: JSON.stringify({
              levelId: levelData.levelId,
              stageProgressId: levelData.stageProgressId,
              candidateId: levelData.candidateId,
              jobId: levelData.jobId,
              originalTransactionId: transactionId,
              revertedAt: new Date().toISOString()
            }),
            createdAt: new Date()
          }
        });
      });

      return {
        success: true,
        message: 'Level credit consumption reverted',
        creditReverted: creditAmount,
        serviceType
      };
    } catch (error) {
      console.error('Error reverting level credit consumption:', error);
      throw new Error(`Failed to revert level credit consumption: ${error.message}`);
    }
  }

  /**
   * Get credit consumption summary for a job or candidate
   * @param {number} organizationId - Organization ID
   * @param {number} jobId - Job ID (optional)
   * @param {number} candidateId - Candidate ID (optional)
   * @returns {Promise<Array>} - List of credit transactions
   */
  async getCreditConsumptionSummary(organizationId, jobId = null, candidateId = null) {
    try {
      const whereClause = {
        organizationId,
        transactionType: { in: ['CONSUMED', 'CONFIRMED', 'REVERTED'] }
      };

      // Add metadata filters for job/candidate if provided
      if (jobId || candidateId) {
        const metadataFilters = [];
        if (jobId) metadataFilters.push(`"jobId": ${jobId}`);
        if (candidateId) metadataFilters.push(`"candidateId": ${candidateId}`);
        
        // Use JSON filtering (adjust based on your PostgreSQL version)
        whereClause.metadata = {
          contains: metadataFilters.join(' AND ')
        };
      }

      const transactions = await this.prisma.creditTransaction.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        take: 100 // Limit to recent 100 transactions
      });

      return transactions.map(tx => ({
        id: tx.id,
        serviceType: tx.serviceType,
        creditType: tx.creditType,
        amount: tx.amount,
        transactionType: tx.transactionType,
        description: tx.description,
        metadata: typeof tx.metadata === 'string' ? JSON.parse(tx.metadata) : tx.metadata,
        createdAt: tx.createdAt
      }));
    } catch (error) {
      console.error('Error getting credit consumption summary:', error);
      throw new Error(`Failed to get credit consumption summary: ${error.message}`);
    }
  }
}

export { LevelCreditConsumptionService, STAGE_TYPE_TO_SERVICE_TYPE };