import fp from 'fastify-plugin';
import CreditManagementService from '../services/billing/creditManagementService.js';

// One credit-check plugin per service type, generated from this config instead of
// four hand-duplicated files. Sourcing alone uses 429 + a softer message.
const SERVICE_CONFIG = {
  ASSESSMENT: {
    decorator: 'checkAssessmentCredit',
    requestKey: 'assessmentCreditInfo',
    insufficientStatus: 402,
    insufficientBody: { error: 'Insufficient Credits', message: 'Not enough assessment credits available to perform this operation' },
  },
  INTERVIEW: {
    decorator: 'checkInterviewCredit',
    requestKey: 'interviewCreditInfo',
    insufficientStatus: 402,
    insufficientBody: { error: 'Insufficient Credits', message: 'Not enough interview credits available to perform this operation' },
  },
  SCREENING: {
    decorator: 'checkScreeningCredit',
    requestKey: 'screeningCreditInfo',
    insufficientStatus: 402,
    insufficientBody: { error: 'Insufficient Credits', message: 'Not enough screening credits available to perform this operation' },
  },
  SOURCING: {
    decorator: 'checkSourcingCredit',
    requestKey: 'sourcingCreditInfo',
    insufficientStatus: 429,
    insufficientBody: { error: 'Insufficient credits', message: 'This job is not accepting right now. Please try again in some time.' },
  },
};

function createCreditCheckPlugin(serviceType) {
  const cfg = SERVICE_CONFIG[serviceType];

  return fp(async function checkCredit(fastify) {
    fastify.decorate(cfg.decorator, async function (request, reply) {
      if (request.method === 'OPTIONS' || reply.sent || reply.raw.headersSent) {
        return;
      }

      try {
        if (!request.user || !request.user.organizationId) {
          fastify.log.warn(`${cfg.decorator}: User authentication missing`);
          return reply.status(401).send({
            error: 'Unauthorized',
            message: 'User authentication required for credit validation',
          });
        }

        const organizationId = request.user.organizationId;
        fastify.log.info(`${cfg.decorator}: Validating ${serviceType.toLowerCase()} credits for organization ${organizationId}`);

        const creditService = new CreditManagementService(fastify.prisma);
        const requiredCredits = await creditService.getCreditsRequired(serviceType);
        const creditCheck = await creditService.checkCreditAvailability(organizationId, serviceType, requiredCredits);

        if (!creditCheck.hasCredits) {
          fastify.log.warn(`${cfg.decorator}: Insufficient credits for organization ${organizationId}. Available: ${creditCheck.availableCredits}, Required: ${requiredCredits}`);
          return reply.status(cfg.insufficientStatus).send({
            ...cfg.insufficientBody,
            details: {
              serviceType,
              availableCredits: creditCheck.availableCredits,
              requiredCredits: creditCheck.requiredCredits,
              shortfall: creditCheck.shortfall,
            },
            code: `${serviceType}_CREDITS_INSUFFICIENT`,
          });
        }

        request[cfg.requestKey] = {
          availableCredits: creditCheck.availableCredits,
          requiredCredits: creditCheck.requiredCredits,
          hasCredits: creditCheck.hasCredits,
        };

        fastify.log.info(`${cfg.decorator}: Credit validation passed for organization ${organizationId}. Available: ${creditCheck.availableCredits}`);
      } catch (error) {
        fastify.log.error(`${cfg.decorator}: Error checking ${serviceType.toLowerCase()} credits:`, error);
        return reply.status(500).send({
          error: 'Credit Validation Error',
          message: `Failed to validate ${serviceType.toLowerCase()} credits`,
          details: error.message,
        });
      }
    });
  }, { name: cfg.decorator });
}

export const checkAssessmentCredit = createCreditCheckPlugin('ASSESSMENT');
export const checkInterviewCredit = createCreditCheckPlugin('INTERVIEW');
export const checkScreeningCredit = createCreditCheckPlugin('SCREENING');
export const checkSourcingCredit = createCreditCheckPlugin('SOURCING');
