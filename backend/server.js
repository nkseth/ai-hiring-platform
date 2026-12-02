import "./instrument.js";
import * as Sentry from "@sentry/node";
import fastifyJwt from "@fastify/jwt";
import underPressure from "@fastify/under-pressure";
import dotenv from "dotenv";
import Fastify from "fastify";
import { FastifySSEPlugin } from "fastify-sse-v2";
import process from "process";
import helmetPlugin from "./plugins/helmet.js";
import rateLimitPlugin from "./plugins/rateLimit.js";
import { categorizeError, getUserFriendlyErrorMessage } from "./services/utils/errorHandler.js";
import checkAdmin from "./plugins/checkAdmin.js";
import {
  checkAssessmentCredit,
  checkInterviewCredit,
  checkScreeningCredit,
  checkSourcingCredit,
} from "./plugins/checkCredit.js";
import checkOrganizationMembership from "./plugins/checkOrganizationMembership.js";
import checkUser from "./plugins/checkUser.js";
import checkRbac from "./plugins/checkRbac.js";
import prismaPlugin from "./plugins/prisma.js";
import { initializeQueryCacheService } from "./services/cache/QueryCacheService.js";
import adminRoutes from "./routers/admin/router.js";
import adminOrgRoutes from "./routers/adminOrg/router.js";
import aiRoutes from "./routers/ai/routes.js";
import authRoutes from "./routers/auth/routes.js";
import checkOauth from "./plugins/checkOauth.js";
import analyticsRoutes from "./routers/analytics/dashboard.js";
import billingRoutes from "./routers/billing/routes.js";
import creditAlertRoutes from "./routers/billing/creditAlerts.js";
import bulkActionRoutes from "./routers/bulkActions/routes.js";
import assessmentWebhookRouter from "./routers/candidates/assesmentRouter.js";
import conversationWebhookRouter from "./routers/candidates/conversationRouter.js";
import candidateRoutes from "./routers/candidates/routes.js";
import assessmentRoutes from "./routers/codex/assessments/routes.js";
import questionsRoutes from "./routers/codex/questions/routes.js";
import commonRoutes from "./routers/common/routes.js";
import couponRoutes from "./routers/coupons/routes.js";
import currentOrgRoutes from "./routers/currentOrg/routes.js";
import integrationRoutes from "./routers/integrations/routes.js";
import interviewRoutes from "./routers/interview/routes.js";
import jobRoutes from "./routers/jobs/routes.js";
import memberRoutes from "./routers/members/routes.js";
import organizationRoutes from "./routers/organizations/routes.js";
import publicRoutes from "./routers/public/routes.js";
import sseJobUpdatesRoutes from "./routers/sseJobUpdates/routes.js";
import templateRoutes from "./routers/templates/routes.js";
import emailTemplateRoutes from "./routers/email-templates/routes.js";
import adminEmailTemplateRoutes from "./routers/admin/emailTemplateRoutes.js";
import emailQueueRoutes from "./routers/admin/emailQueueRoutes.js";
import rbacRoutes from "./routers/rbac/routes.js";
import adminRbacRoutes from "./routers/admin/rbacRoutes.js";
import fairnessRoutes from "./routers/compliance/fairness.js";
import consentRoutes from "./routers/compliance/consent.js";
import userRoutes from "./routers/user/router.js";
import adminUserRoutes from "./routers/userOrg/router.js";
import { RbacService } from "./services/rbac/index.js";
import performanceRoutes from "./routers/performance/routes.js";
import auditLogRoutes from "./routers/admin/auditLogRoutes.js";
import organizationHealthRoutes from "./routers/admin/organizationHealthRoutes.js";
import queueRoutes from "./routers/admin/queueRoutes.js";
import bulkOperationsRoutes from "./routers/admin/bulkOperationsRoutes.js";
import candidateDebugRoutes from "./routers/admin/candidateDebugRoutes.js";
import performanceMonitor from "./services/monitoring/PerformanceMonitor.js";
import { swaggerOptions, swaggerUiOptions } from "./swagger.js";
import gracefulShutdownPlugin from "./plugins/gracefulShutdown.js";
import requestContextPlugin from "./plugins/requestContext.js";
import { config } from "./config/env.config.js";
import { logger } from "./services/logging/logger.js";
import { checkRedisHealth } from './lib/redis/connectionManager.js';
import { getQueueHealthStatus, getQueueHealthData } from './plugins/checkQueueHealth.js';

dotenv.config();

const fastify = Fastify({
  requestTimeout: 300000  ,    // 5 minutes for long-running requests
  bodyLimit: 50 * 1024 * 1024, // 50MB
  connectionTimeout: 300000,  // 5 minutes connection timeout
  keepAliveTimeout: 65000,    // 65 seconds keep-alive
  serverTimeout: 300000,      // 5 minutes server timeout
  disableRequestLogging: config.app.isProduction,
  trustProxy: true,
  genReqId: function (req) {
    return Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9);
  }
});

fastify.register(import("@fastify/cors"), {
  origin: true,
  credentials: true,
});

fastify.register(helmetPlugin);
fastify.register(rateLimitPlugin);

fastify.register(underPressure, {
  maxEventLoopDelay: 1000,
  maxEventLoopUtilization: 0.98,
  maxHeapUsedBytes: 1500 * 1024 * 1024,
  maxRssBytes: 2000 * 1024 * 1024,
  pressureHandler: (request, reply, type, value) => {
    request.log.warn({ event: "under_pressure", type, value }, "Server under pressure, shedding request");
    reply.code(503).send({
      success: false,
      error: "Server is under heavy load, please retry shortly",
      errorCode: "SERVICE_UNAVAILABLE",
      requestId: request.id,
    });
  },
});

// Centralized error handler: consistent shape + user-friendly message for every uncaught error.
// NOTE: the frontend's serverFetch() (hireflow-frontend/src/lib/api.ts) reads the display
// message from `error` (falling back to `message` only if `error` isn't a string), matching
// the convention most hand-written routes already use (`{ error: "human readable text" }`).
// Keep that field human-readable here too - put the machine-readable code in `errorCode`.
fastify.setErrorHandler((error, request, reply) => {
  if (error.validation) {
    return reply.code(400).send({
      success: false,
      error: "Request validation failed",
      errorCode: "VALIDATION_ERROR",
      details: error.validation,
      requestId: request.id,
    });
  }

  const statusCode = error.statusCode || 500;

  // Report 5xx and upload-size rejections (413) to Sentry - this handler would otherwise swallow them
  if (statusCode >= 500 || statusCode === 413) {
    Sentry.captureException(error, {
      tags: { statusCode: String(statusCode), route: request.routeOptions?.url },
      extra: { requestId: request.id, method: request.method, url: request.url },
    });
  }

  // Known client errors (4xx) already carry a meaningful message - pass it through
  if (statusCode < 500) {
    return reply.code(statusCode).send({
      success: false,
      error: error.message,
      errorCode: error.code || "REQUEST_ERROR",
      requestId: request.id,
    });
  }

  // Unexpected server errors - translate to the same categorized, user-friendly
  // vocabulary the queue workers already use, and never leak internals.
  const category = categorizeError(error);
  const message = getUserFriendlyErrorMessage(error, category);

  return reply.code(statusCode).send({
    success: false,
    error: message,
    errorCode: category,
    requestId: request.id,
  });
});

// Register request context plugin for structured logging
fastify.register(requestContextPlugin);

fastify.register(gracefulShutdownPlugin);


fastify.register(FastifySSEPlugin);

fastify.register(import("@fastify/swagger"), swaggerOptions);
fastify.register(import("@fastify/swagger-ui"), swaggerUiOptions);

fastify.register(fastifyJwt, {
  secret: config.auth.jwtSecret,
});

fastify.decorate("authenticate", async (request, reply) => {
  try {
    await request.jwtVerify();
  } catch (err) {
    // Handle specific JWT errors
    let errorMessage = 'Invalid or expired token';
    let errorCode = 'AUTH_FAILED';
    
    if (err.code === 'FAST_JWT_INVALID_SIGNATURE') {
      errorMessage = 'Invalid token signature';
      errorCode = 'INVALID_SIGNATURE';
    } else if (err.code === 'FAST_JWT_EXPIRED') {
      errorMessage = 'Authorization token expired';
      errorCode = 'TOKEN_EXPIRED';
    } else if (err.code === 'FAST_JWT_MALFORMED') {
      errorMessage = 'Malformed token';
      errorCode = 'MALFORMED_TOKEN';
    }
    
    return reply.status(401).send({
      success: false,
      error: 'Authentication failed',
      message: errorMessage,
      code: errorCode
    });
  }
});

// Performance monitoring middleware
fastify.addHook('onRequest', async (request, reply) => {
  request.startTime = Date.now();
});

fastify.addHook('onResponse', async (request, reply) => {
  const duration = Date.now() - request.startTime;
  performanceMonitor.recordRequest(duration);
  
  // Log slow requests (>2000ms)
  if (duration > 2000) {
    fastify.log.warn(`Slow request: ${request.method} ${request.url} - ${duration}ms`);
  }
});

fastify.register(prismaPlugin);

// Initialize cache service with custom Redis and register routes after Prisma is ready
fastify.after(async () => {
  initializeQueryCacheService(fastify);
  console.log('✅ Query cache service initialized with custom Redis');
  
  // Check job queue health at startup (non-blocking with timeout)
  Promise.race([
    checkRedisHealth(),
    new Promise(resolve => setTimeout(() => resolve(false), 5000))
  ]).then(isHealthy => {
    if (isHealthy) {
      console.log('✅ Job queue connection healthy');
    } else {
      console.warn('⚠️  Job queue health check timed out or unhealthy');
    }
  }).catch(error => {
    console.error('❌ Job queue health check error:', error.message);
  });
  
  // Register all plugins that depend on Prisma
  fastify.register(checkOrganizationMembership);
  fastify.register(checkSourcingCredit);
  fastify.register(checkScreeningCredit);
  fastify.register(checkAssessmentCredit);
  fastify.register(checkInterviewCredit);
  fastify.register(checkUser);
  fastify.register(checkAdmin);
  fastify.register(checkOauth);
  fastify.register(checkRbac);

  // Seed default global RBAC roles (Creator, Maintainer, Member, etc.) if they don't exist
  try {
    const rbacService = new RbacService(fastify.prisma);
    const seeded = await rbacService.seedDefaultRoles();
    if (seeded.length > 0) {
      console.log(`✅ Seeded ${seeded.length} default global RBAC roles: ${seeded.map(r => r.name).join(', ')}`);
    } else {
      console.log('✅ Default global RBAC roles already exist');
    }
  } catch (seedErr) {
    console.error('⚠️  Failed to seed default RBAC roles:', seedErr.message);
  }

  // Register all routes after Prisma is ready
  fastify.register(authRoutes, {
    prefix: "/api/auth",
    swagger: { tags: ["auth"] },
  });

  fastify.register(userRoutes, {
    prefix: "/api/users",
    swagger: { tags: ["user"] },
  });

  fastify.register(currentOrgRoutes, {
    prefix: "/api/current-organization",
    swagger: { tags: ["current-organization"] },
  });

  fastify.register(jobRoutes, {
    prefix: "/api",
    swagger: { tags: ["jobs"] },
  });

  fastify.register(templateRoutes, {
    prefix: "/api/templates",
    swagger: { tags: ["templates"] },
  });

  fastify.register(emailTemplateRoutes, {
    prefix: "/api/email-templates",
    swagger: { tags: ["email-templates"] },
  });

  fastify.register(adminEmailTemplateRoutes, {
    prefix: "/api/admin",
    swagger: { tags: ["admin-email-templates"] },
  });

  fastify.register(emailQueueRoutes, {
    prefix: "/api/admin/emails/queue",
    swagger: { tags: ["admin-email-queue"] },
  });

  fastify.register(organizationRoutes, {
    prefix: "/api",
    swagger: { tags: ["organizations"] },
  });

  fastify.register(memberRoutes, {
    prefix: "/api/members",
    swagger: { tags: ["members"] },
  });
  
  fastify.register(candidateRoutes, {
    prefix: "/api/candidates",
    swagger: { tags: ["candidates"] },
  });

  fastify.register(adminRoutes, {
    prefix: "/api/admin",
    swagger: { tags: ["admin"] },
  });

  fastify.register(adminOrgRoutes, {
    prefix: "/api/admin/organizations",
    swagger: { tags: ["admin-organizations"] },
  });

  fastify.register(adminUserRoutes, {
    prefix: "/api/admin/users",
    swagger: { tags: ["admin-users"] },
  });

  fastify.register(auditLogRoutes, {
    prefix: "/api/admin/audit-logs",
    swagger: { tags: ["admin-audit-logs"] },
  });

  fastify.register(organizationHealthRoutes, {
    prefix: "/api/admin/organizations",
    swagger: { tags: ["admin-organization-health"] },
  });

  fastify.register(queueRoutes, {
    prefix: "/api/admin/queues",
    swagger: { tags: ["admin-queues"] },
  });

  fastify.register(bulkOperationsRoutes, {
    prefix: "/api/admin/bulk-operations",
    swagger: { tags: ["admin-bulk-operations"] },
  });

  fastify.register(candidateDebugRoutes, {
    prefix: "/api/admin/candidates",
    swagger: { tags: ["admin-candidate-debug"] },
  });

  fastify.register(couponRoutes, {
    prefix: "/api/coupons",
    swagger: { tags: ["coupons"] },
  });

  fastify.register(aiRoutes, {
    prefix: "/api/ai",
    swagger: { tags: ["ai"] },
  });

  fastify.register(commonRoutes, {
    prefix: "/api/common",
    swagger: { tags: ["common"] },
  });

  fastify.register(conversationWebhookRouter, {
    prefix: "/api/candidates/screening",
    swagger: { tags: ["candidates-screening"] },
  });

  fastify.register(assessmentWebhookRouter, {
    prefix: "/api/candidates/assessment",
    swagger: { tags: ["candidates-assessment"] },
  });

  fastify.register(performanceRoutes, {
    prefix: "/api/performance", 
    swagger: { tags: ["performance"] },
  });

  fastify.register(assessmentRoutes, {
    prefix: "/api/candidates",
    swagger: { tags: ["codex-assessments"] },
  });

  fastify.register(questionsRoutes, {
    prefix: "/api/assessments",
    swagger: { tags: ["questions"] },
  });

  fastify.register(publicRoutes, {
    prefix: "/api/public",
    swagger: { tags: ["public"] },
  });

  fastify.register(integrationRoutes, {
    prefix: "/api/integrations",
    swagger: { tags: ["integrations"] },
  });
  
  fastify.register(interviewRoutes, {
    prefix: "/api/candidates/interview",
    swagger: { tags: ["interview"] },
  });
  
  fastify.register(analyticsRoutes, {
    prefix: "/api/analytics",
    swagger: { tags: ["analytics"] },
  });
  
  fastify.register(billingRoutes, {
    prefix: "/api/billing",
    swagger: { tags: ["billing"] },
  });

  fastify.register(creditAlertRoutes, {
    prefix: "/api/billing",
    swagger: { tags: ["billing-credit-alerts"] },
  });

  fastify.register(bulkActionRoutes, {
    prefix: "/api/bulk-actions",
    swagger: { tags: ["bulk-actions"] },
  });

  fastify.register(analyticsRoutes, {
    prefix: "/api/dashboard",
    swagger: { tags: ["dashboard"] },
  });

  fastify.register(sseJobUpdatesRoutes, {
    prefix: "/api/sse",
    swagger: { tags: ["sse"] },
  });

  fastify.register(fairnessRoutes, {
    prefix: "/api/compliance/fairness",
    swagger: { tags: ["compliance-fairness"] },
  });

  fastify.register(consentRoutes, {
    prefix: "/api/compliance",
    swagger: { tags: ["compliance-consent"] },
  });

  fastify.register(rbacRoutes, {
    prefix: "/api/rbac",
    swagger: { tags: ["rbac"] },
  });

  fastify.register(adminRbacRoutes, {
    prefix: "/api/admin/rbac",
    swagger: { tags: ["admin-rbac"] },
  });
  
  // Health check endpoints (no auth required)
  fastify.get('/health', async (request, reply) => {
    return reply.send({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: config.app.environment
    });
  });
  
  fastify.get('/health/queue', getQueueHealthStatus);
  
  fastify.get('/health/detailed', async (request, reply) => {
    try {
      const queueStatus = await getQueueHealthData();
      
      // Check database
      let dbHealthy = false;
      try {
        await fastify.prisma.$queryRaw`SELECT 1`;
        dbHealthy = true;
      } catch (error) {
        console.error('[HEALTH] Database check failed:', error);
      }
      
      const isHealthy = queueStatus.healthy && dbHealthy;
      
      return reply.code(isHealthy ? 200 : 503).send({
        status: isHealthy ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString(),
        services: {
          api: 'operational',
          database: dbHealthy ? 'operational' : 'down',
          queue: queueStatus.healthy ? 'operational' : 'down',
          redis: queueStatus.redis
        },
        uptime: process.uptime(),
        environment: config.app.environment
      });
    } catch (error) {
      return reply.code(503).send({
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  });
});



const start = async () => {
  try {
    await fastify.listen({
      port: config.app.port,
      host: '0.0.0.0',
    });
    
    logger.info({
      event: 'server_start',
      port: config.app.port,
      environment: config.app.environment,
      redis: config.redis.host,
      services: {
        azure: !!config.azure?.endpoint,
        openai: !!config.openai?.apiKey,
        telephony: !!config.telephony?.bland?.apiKey || !!config.telephony?.vapi?.apiKey,
        razorpay: !!config.payment?.razorpay?.keyId,
        stripe: !!config.payment?.stripe?.secretKey
      }
    }, '✅ Server started successfully');
    
    logger.info({ documentation: `http://localhost:${config.app.port}/documentation` }, '📚 Swagger documentation available');
  } catch (err) {
    logger.fatal({ err, stack: err.stack }, 'Fatal error during server startup');
    process.exit(1);
  }
};

console.log(
  "Initializing SSE Redis subscriber for cross-server communication..."
);

start();