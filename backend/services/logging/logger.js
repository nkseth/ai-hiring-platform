/**
 * Structured Logging Module
 * 
 * Provides centralized, structured logging with Pino for better observability,
 * debugging, and monitoring. Includes context-aware logging, log levels,
 * and integration with request tracking.
 * 
 * Features:
 * - Structured JSON logging for production
 * - Pretty-printed logs for development
 * - Request ID tracking
 * - Contextual logging (service, module, operation)
 * - Performance metrics
 * - Error serialization
 */

import pino from 'pino';
import { config } from '../../config/env.config.js';

/**
 * Log Levels:
 * - trace: Very detailed debugging information
 * - debug: Detailed debugging information
 * - info: General informational messages
 * - warn: Warning messages for potentially harmful situations
 * - error: Error messages for error events
 * - fatal: Very severe error events that might cause the application to abort
 */

const LOG_LEVEL = process.env.LOG_LEVEL || (config.app.isProduction ? 'info' : 'debug');

/**
 * Create base Pino logger configuration
 */
const pinoConfig = {
    level: LOG_LEVEL,
    
    // Production: Structured JSON logs
    // Development: Pretty-printed logs
    transport: config.app.isProduction ? undefined : {
        target: 'pino-pretty',
        options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
            singleLine: false,
            messageFormat: '{context} {msg}'
        }
    },

    // Base configuration
    formatters: {
        level: (label) => {
            return { level: label.toUpperCase() };
        }
    },

    // Timestamp format
    timestamp: () => `,"time":"${new Date().toISOString()}"`,

    // Redact sensitive information from logs
    redact: {
        paths: [
            'password',
            'token',
            'accessToken',
            'refreshToken',
            'apiKey',
            'secret',
            'authorization',
            'cookie',
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]'
        ],
        censor: '[REDACTED]'
    },

    // Serialize errors properly
    serializers: {
        err: pino.stdSerializers.err,
        error: pino.stdSerializers.err,
        req: (req) => ({
            id: req.id,
            method: req.method,
            url: req.url,
            query: req.query,
            params: req.params,
            remoteAddress: req.ip,
            userAgent: req.headers?.['user-agent']
        }),
        res: (res) => ({
            statusCode: res.statusCode
        })
    }
};

// Create base logger
const baseLogger = pino(pinoConfig);

/**
 * Create a child logger with context
 * 
 * @param {object} context - Contextual information (service, module, operation, requestId, etc.)
 * @returns {object} Pino child logger instance
 * 
 * @example
 * const logger = createLogger({ service: 'sourcing', module: 'resumeParser' });
 * logger.info('Parsing resume');
 */
export function createLogger(context = {}) {
    return baseLogger.child(context);
}

/**
 * Get logger for a specific service/module
 * 
 * @param {string} service - Service name (e.g., 'sourcing', 'assessment', 'screening')
 * @param {string} module - Module name (e.g., 'resumeParser', 'creditManager')
 * @returns {object} Contextual logger instance
 * 
 * @example
 * const logger = getLogger('sourcing', 'resumeParser');
 * logger.info({ candidateId: '123' }, 'Starting resume parsing');
 */
export function getLogger(service, module = null) {
    const context = { service };
    if (module) context.module = module;
    return createLogger(context);
}

/**
 * Create a request-scoped logger
 * 
 * @param {object} request - Fastify request object
 * @param {object} additionalContext - Additional context to include
 * @returns {object} Request-scoped logger
 * 
 * @example
 * const logger = getRequestLogger(request, { operation: 'createCandidate' });
 * logger.info('Processing request');
 */
export function getRequestLogger(request, additionalContext = {}) {
    return createLogger({
        requestId: request.id,
        method: request.method,
        url: request.url,
        userId: request.user?.id,
        organizationId: request.user?.organizationId,
        ...additionalContext
    });
}

/**
 * Log performance metrics
 * 
 * @param {object} logger - Logger instance
 * @param {string} operation - Operation name
 * @param {number} duration - Duration in milliseconds
 * @param {object} metadata - Additional metadata
 * 
 * @example
 * const start = Date.now();
 * await someOperation();
 * logPerformance(logger, 'resumeParsing', Date.now() - start, { candidateId });
 */
export function logPerformance(logger, operation, duration, metadata = {}) {
    logger.info({
        type: 'performance',
        operation,
        duration,
        ...metadata
    }, `${operation} completed in ${duration}ms`);
}

/**
 * Log with timing - wraps an async function and logs execution time
 * 
 * @param {object} logger - Logger instance
 * @param {string} operation - Operation name
 * @param {function} fn - Async function to execute
 * @param {object} metadata - Additional metadata
 * @returns {Promise<any>} Result from the function
 * 
 * @example
 * const result = await logTiming(logger, 'parseResume', async () => {
 *   return await parseResumeFile(file);
 * }, { candidateId: '123' });
 */
export async function logTiming(logger, operation, fn, metadata = {}) {
    const start = Date.now();
    
    try {
        logger.debug({ operation, ...metadata }, `Starting ${operation}`);
        const result = await fn();
        const duration = Date.now() - start;
        
        logPerformance(logger, operation, duration, { ...metadata, success: true });
        return result;
    } catch (error) {
        const duration = Date.now() - start;
        logger.error({
            operation,
            duration,
            error: error.message,
            stack: error.stack,
            ...metadata
        }, `${operation} failed after ${duration}ms`);
        throw error;
    }
}

/**
 * Log structured error with context
 * 
 * @param {object} logger - Logger instance
 * @param {Error} error - Error object
 * @param {string} message - Error message
 * @param {object} context - Additional context
 * 
 * @example
 * logError(logger, error, 'Failed to parse resume', { candidateId: '123', fileType: 'pdf' });
 */
export function logError(logger, error, message, context = {}) {
    logger.error({
        err: error,
        errorMessage: error.message,
        errorCategory: error.category,
        errorCode: error.code,
        stack: error.stack,
        ...context
    }, message);
}

/**
 * Create operation logger - logs start, progress, and completion
 * 
 * @param {object} logger - Base logger instance
 * @param {string} operation - Operation name
 * @param {object} context - Operation context
 * @returns {object} Operation logger with start/progress/complete/fail methods
 * 
 * @example
 * const opLogger = createOperationLogger(logger, 'resumeParsing', { candidateId: '123' });
 * opLogger.start();
 * opLogger.progress('Extracted text', { pages: 3 });
 * opLogger.complete({ skills: 10, experience: 5 });
 */
export function createOperationLogger(logger, operation, context = {}) {
    const startTime = Date.now();
    const opContext = { operation, ...context };

    return {
        start: (message = `Starting ${operation}`) => {
            logger.info(opContext, message);
        },
        
        progress: (message, data = {}) => {
            const elapsed = Date.now() - startTime;
            logger.debug({ ...opContext, elapsed, ...data }, message);
        },
        
        complete: (data = {}, message = `${operation} completed`) => {
            const duration = Date.now() - startTime;
            logger.info({ ...opContext, duration, ...data }, message);
        },
        
        fail: (error, message = `${operation} failed`) => {
            const duration = Date.now() - startTime;
            logError(logger, error, message, { ...opContext, duration });
        }
    };
}

/**
 * Log with sampling - only log a percentage of messages (useful for high-volume logs)
 * 
 * @param {object} logger - Logger instance
 * @param {number} sampleRate - Sample rate (0-1, where 1 = 100%)
 * @param {function} logFn - Function to call for logging
 * 
 * @example
 * logWithSampling(logger, 0.1, () => logger.debug('High volume debug message'));
 */
export function logWithSampling(logger, sampleRate, logFn) {
    if (Math.random() < sampleRate) {
        logFn();
    }
}

// Export base logger for direct use if needed
export const logger = baseLogger;

// Export default logger instance
export default {
    createLogger,
    getLogger,
    getRequestLogger,
    logPerformance,
    logTiming,
    logError,
    createOperationLogger,
    logWithSampling,
    logger: baseLogger
};
