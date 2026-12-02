/**
 * Environment Configuration with Validation
 * 
 * This module validates all environment variables at startup and provides
 * type-safe access to configuration throughout the application.
 * 
 * Usage:
 *   import { config } from './config/env.config.js';
 *   console.log(config.database.url);
 */

import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Environment variable schema with validation rules
 */
const envSchema = z.object({
  // Core Application
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('4000'),
  HOST: z.string().default('localhost'),
  FRONTEND_URL: z.string().url().optional(),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // Authentication
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),

  // Redis Configuration
  REDIS_HOST: z.string().min(1, 'REDIS_HOST is required'),
  REDIS_PORT: z.string().default('6379'),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_URL: z.string().optional(),
  REDIS_TLS: z.string().default('false'),
  REDIS_TLS_REJECT_UNAUTHORIZED: z.string().default('true'),
  REDIS_CLUSTER: z.string().default('false'),

  // Worker Configuration
  WORKER_CONCURRENCY: z.string().default('10'),

  // Brevo (email)
  BREVO_API_KEY: z.string().optional(),
  BREVO_SENDER_EMAIL: z.string().email().optional(),
  OPENROUTER_API_KEY: z.string().optional(),

  // DigitalOcean Spaces (S3-compatible object storage for resumes, logos and other uploads)
  SPACES_ENDPOINT: z.string().url().optional(),
  SPACES_REGION: z.string().default('nyc3'),
  SPACES_KEY: z.string().optional(),
  SPACES_SECRET: z.string().optional(),
  SPACES_BUCKET: z.string().optional(),

  // Azure OAuth
  AZURE_TENANT_ID: z.string().optional(),
  AZURE_CLIENT_ID: z.string().optional(),
  AZURE_CLIENT_SECRET: z.string().optional(),
  AZURE_REDIRECT_URL: z.string().url().optional(),

  // Microsoft 365
  M365_CLIENT_ID: z.string().optional(),
  M365_CLIENT_SECRET: z.string().optional(),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URL: z.string().url().optional(),

  // OpenAI
  OPENAI_API_KEY: z.string().optional(),

  // ElevenLabs (Telephony)
  ELEVENLABS_WEBHOOK_SECRET: z.string().optional(),
  ELEVENLABS_API_KEY: z.string().optional(),
  ELEVENLABS_PHONE_NUMBER_ID: z.string().optional(),
  ELEVENLABS_AGENT_ID: z.string().optional(),

  // Payment Gateways
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  // SMS Service
  FAST2SMS_API_KEY: z.string().optional(),
  FAST2SMS_SENDER_ID: z.string().optional(),
  FAST2SMS_URL: z.string().url().optional(),

  // External Services
  UNSTRUCTURED_API_KEY: z.string().optional(),
  RESUME_PARSER_URL: z.string().url().optional(),
  // Fallback resume parser (LlamaParse). Used automatically when Unstructured fails; unset = no fallback.
  LLAMA_CLOUD_API_KEY: z.string().optional(),
  LLAMAPARSE_TIER: z.enum(['fast', 'cost_effective', 'agentic', 'agentic_plus']).default('cost_effective'),
  COUNTRY_API_KEY: z.string().optional(),

  // Presign Upload Security
  HMAC_SECRET: z.string().min(32).optional().describe('HMAC secret for presign/confirm upload token binding. Required in production.'),
  DEFAULT_COUNTRY: z.string().default('United States'),

  // Codex Integration
  CODEX_URL: z.string().url().optional(),
  CODEX_TOKEN: z.string().optional(),
  CODEX_API_KEY: z.string().optional(),
  CODEX_WEBHOOK_SECRET: z.string().optional(),

  // Recall AI (Interview)
  RECALL_AI_REGION: z.string().optional(),
  RECALL_AI_KEY: z.string().optional(),
  RECALL_VERSION: z.string().optional(),
  RECALL_WEBHOOK_URL: z.string().url().optional(),
  RECALL_WEBHOOK_SECRET: z.string().optional(),

  // Monitoring
  SENTRY_DSN: z.string().url().optional(),
  SENTRY_RELEASE: z.string().optional(),

  // CDN
  MAILI_CDN_URL: z.string().url().optional(),
  ENV_NAME: z.string().optional(),
});

/**
 * Validate and parse environment variables
 */
function validateEnv() {
  try {
    const parsed = envSchema.parse(process.env);
    return parsed;
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('❌ Environment validation failed:');
      error.errors.forEach((err) => {
        console.error(`  - ${err.path.join('.')}: ${err.message}`);
      });
      throw new Error('Invalid environment configuration. Please check your .env file.');
    }
    throw error;
  }
}

// Validate environment on module load
const env = validateEnv();

/**
 * Typed configuration object with organized structure
 */
export const config = {
  // Application
  app: {
    env: env.NODE_ENV,
    port: parseInt(env.PORT, 10),
    host: env.HOST,
    frontendUrl: env.FRONTEND_URL,
    isProduction: env.NODE_ENV === 'production',
    isDevelopment: env.NODE_ENV === 'development',
    isTest: env.NODE_ENV === 'test',
  },

  // Database
  database: {
    url: env.DATABASE_URL,
  },

  // Authentication
  auth: {
    jwtSecret: env.JWT_SECRET,
  },

  // Redis
  redis: {
    host: env.REDIS_HOST,
    port: parseInt(env.REDIS_PORT, 10),
    password: env.REDIS_PASSWORD,
    url: env.REDIS_URL,
    tls: env.REDIS_TLS === 'true',
    tlsRejectUnauthorized: env.REDIS_TLS_REJECT_UNAUTHORIZED === 'true',
    cluster: env.REDIS_CLUSTER === 'true',
  },

  // Worker
  worker: {
    concurrency: parseInt(env.WORKER_CONCURRENCY, 10),
  },

  // Azure
  azure: {
    oauth: {
      tenantId: env.AZURE_TENANT_ID,
      clientId: env.AZURE_CLIENT_ID,
      clientSecret: env.AZURE_CLIENT_SECRET,
      redirectUrl: env.AZURE_REDIRECT_URL,
    },
  },

  // Google
  google: {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUrl: env.GOOGLE_REDIRECT_URL,
  },

  // AI Services
  ai: {
    openai: {
      apiKey: env.OPENAI_API_KEY,
    },
    openrouter: {
      apiKey: env.OPENROUTER_API_KEY,
    },
  },

  // Telephony (ElevenLabs)
  telephony: {
    webhookSecret: env.ELEVENLABS_WEBHOOK_SECRET,
    apiKey: env.ELEVENLABS_API_KEY,
    phoneNumberId: env.ELEVENLABS_PHONE_NUMBER_ID,
    agentId: env.ELEVENLABS_AGENT_ID,
  },

  // Payments
  payment: {
    razorpay: {
      keyId: env.RAZORPAY_KEY_ID,
      keySecret: env.RAZORPAY_KEY_SECRET,
      webhookSecret: env.RAZORPAY_WEBHOOK_SECRET,
    },
    stripe: {
      secretKey: env.STRIPE_SECRET_KEY,
      webhookSecret: env.STRIPE_WEBHOOK_SECRET,
    },
  },

  // External Services
  services: {
    codex: {
      url: env.CODEX_URL,
      token: env.CODEX_TOKEN,
      apiKey: env.CODEX_API_KEY,
      webhookSecret: env.CODEX_WEBHOOK_SECRET,
    },
    recallAi: {
      region: env.RECALL_AI_REGION,
      key: env.RECALL_AI_KEY,
      version: env.RECALL_VERSION,
      webhookUrl: env.RECALL_WEBHOOK_URL,
      webhookSecret: env.RECALL_WEBHOOK_SECRET,
    },
  },

  // Monitoring
  monitoring: {
    sentry: {
      dsn: env.SENTRY_DSN,
      release: env.SENTRY_RELEASE,
    },
  },
};

/**
 * Helper to check if a service is configured
 */
export const isConfigured = {
  openrouter: () => !!config.ai.openrouter.apiKey,
  openai: () => !!config.ai.openai.apiKey,
  telephony: () => !!config.telephony.apiKey,
  razorpay: () => !!config.payment.razorpay.keyId,
  stripe: () => !!config.payment.stripe.secretKey,
  sms: () => !!config.sms.apiKey,
  codex: () => !!config.services.codex.url,
  recallAi: () => !!config.services.recallAi.key,
  sentry: () => !!config.monitoring.sentry.dsn,
};

// Log startup configuration (without sensitive data)
console.log('✅ Environment configuration loaded:', {
  environment: config.app.env,
  port: config.app.port,
  redis: `${config.redis.host}:${config.redis.port}`,
  services: {
    openrouter: isConfigured.openrouter(),
    openai: isConfigured.openai(),
    telephony: isConfigured.telephony(),
    razorpay: isConfigured.razorpay(),
    stripe: isConfigured.stripe(),
    codex: isConfigured.codex(),
    recallAi: isConfigured.recallAi(),
  },
});

export default config;
