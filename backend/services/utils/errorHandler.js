/**
 * Error Handling and Categorization Module
 * 
 * Provides comprehensive error categorization and user-friendly error messages
 * for all job types across the application.
 */

import { getLogger } from '../logging/logger.js';
import { UnrecoverableError } from 'bullmq';

const logger = getLogger('error-handler', 'errorHandler');

/**
 * Comprehensive Error Categories
 * Used to classify errors for better handling and reporting
 */
export const ErrorCategories = {
    // Input/Data Validation Errors
    VALIDATION: 'VALIDATION_ERROR',
    MISSING_DATA: 'MISSING_DATA_ERROR',
    INVALID_FORMAT: 'INVALID_FORMAT_ERROR',
    
    // File and Storage Related Errors
    FILE_ACCESS: 'FILE_ACCESS_ERROR',
    FILE_CORRUPTION: 'FILE_CORRUPTION_ERROR', 
    FILE_SIZE: 'FILE_SIZE_ERROR',
    STORAGE: 'STORAGE_ERROR',
    
    // Processing and Parsing Errors
    PARSING: 'PARSING_ERROR',
    CONTENT_EXTRACTION: 'CONTENT_EXTRACTION_ERROR',
    DATA_PROCESSING: 'DATA_PROCESSING_ERROR',
    
    // AI/ML Related Errors
    AI_PARSING_UNRECOVERABLE: 'AI_PARSING_UNRECOVERABLE_ERROR',
    AI_SERVICE_UNAVAILABLE: 'AI_SERVICE_UNAVAILABLE_ERROR',
    AI_QUOTA_EXCEEDED: 'AI_QUOTA_EXCEEDED_ERROR',
    AI_MODEL_ERROR: 'AI_MODEL_ERROR',
    
    // Database and Persistence Errors
    DATABASE: 'DATABASE_ERROR',
    DATABASE_CONNECTION: 'DATABASE_CONNECTION_ERROR',
    DATA_INTEGRITY: 'DATA_INTEGRITY_ERROR',
    TRANSACTION: 'TRANSACTION_ERROR',
    
    // External Service and API Errors
    EXTERNAL_API: 'EXTERNAL_API_ERROR',
    THIRD_PARTY_SERVICE: 'THIRD_PARTY_SERVICE_ERROR',
    API_RATE_LIMIT: 'API_RATE_LIMIT_ERROR',
    AUTHENTICATION: 'AUTHENTICATION_ERROR',
    AUTHORIZATION: 'AUTHORIZATION_ERROR',
    
    // Business Logic Errors
    DUPLICATE: 'DUPLICATE_ERROR',
    BUSINESS_RULE: 'BUSINESS_RULE_ERROR',
    WORKFLOW: 'WORKFLOW_ERROR',
    CONFIGURATION: 'CONFIGURATION_ERROR',
    
    // Validation Errors (Unrecoverable)
    VALIDATION_UNRECOVERABLE: 'VALIDATION_UNRECOVERABLE_ERROR',
    DUPLICATE_CANDIDATE_UNRECOVERABLE: 'DUPLICATE_CANDIDATE_UNRECOVERABLE_ERROR',
    MISSING_EMAIL_UNRECOVERABLE: 'MISSING_EMAIL_UNRECOVERABLE_ERROR',
    
    // System and Infrastructure Errors
    NETWORK: 'NETWORK_ERROR',
    TIMEOUT: 'TIMEOUT_ERROR',
    RESOURCE_EXHAUSTED: 'RESOURCE_EXHAUSTED_ERROR',
    SYSTEM: 'SYSTEM_ERROR',
    
    // Job-Specific Errors
    QUEUE: 'QUEUE_ERROR',
    CONCURRENT_PROCESSING: 'CONCURRENT_PROCESSING_ERROR',
    JOB_CANCELLED: 'JOB_CANCELLED_ERROR',
    
    // Credit and Billing Errors
    INSUFFICIENT_CREDITS: 'INSUFFICIENT_CREDITS_ERROR',
    BILLING: 'BILLING_ERROR',
    SUBSCRIPTION: 'SUBSCRIPTION_ERROR',
    
    // Communication Errors (for screening/interview jobs)
    COMMUNICATION: 'COMMUNICATION_ERROR',
    CALL_FAILED: 'CALL_FAILED_ERROR',
    RECORDING: 'RECORDING_ERROR',
    
    // Assessment-Specific Errors
    ASSESSMENT_CONFIG: 'ASSESSMENT_CONFIG_ERROR',
    QUESTION_LOADING: 'QUESTION_LOADING_ERROR',
    RESPONSE_PROCESSING: 'RESPONSE_PROCESSING_ERROR',
    
    // Fallback
    UNKNOWN: 'UNKNOWN_ERROR'
};

/**
 * User-friendly error messages for each category
 * Provides contextual messages that can be shown to end users
 */
const ErrorMessages = {
    // Validation Errors
    [ErrorCategories.VALIDATION]: "The information provided could not be validated",
    [ErrorCategories.MISSING_DATA]: "Required information is missing",
    [ErrorCategories.INVALID_FORMAT]: "The information format is not valid",
    [ErrorCategories.VALIDATION_UNRECOVERABLE]: "Validation failed and cannot be retried automatically",
    [ErrorCategories.DUPLICATE_CANDIDATE_UNRECOVERABLE]: "A duplicate entry was detected",
    [ErrorCategories.MISSING_EMAIL_UNRECOVERABLE]: "Email address is required but missing",
    
    // File Errors
    [ErrorCategories.FILE_ACCESS]: "Unable to access the file",
    [ErrorCategories.FILE_CORRUPTION]: "The file appears to be corrupted",
    [ErrorCategories.FILE_SIZE]: "The file size exceeds the allowed limit",
    [ErrorCategories.STORAGE]: "Storage service is temporarily unavailable",
    
    // Processing Errors
    [ErrorCategories.PARSING]: "Unable to parse the content",
    [ErrorCategories.CONTENT_EXTRACTION]: "Failed to extract content from the document",
    [ErrorCategories.DATA_PROCESSING]: "An error occurred while processing the data",
    
    // AI Errors
    [ErrorCategories.AI_PARSING_UNRECOVERABLE]: "AI analysis failed and cannot be retried",
    [ErrorCategories.AI_SERVICE_UNAVAILABLE]: "AI service is currently unavailable",
    [ErrorCategories.AI_QUOTA_EXCEEDED]: "AI service quota has been exceeded",
    [ErrorCategories.AI_MODEL_ERROR]: "AI model encountered an error",
    
    // Database Errors
    [ErrorCategories.DATABASE]: "Database operation failed",
    [ErrorCategories.DATABASE_CONNECTION]: "Unable to connect to the database",
    [ErrorCategories.DATA_INTEGRITY]: "Data integrity constraint violated",
    [ErrorCategories.TRANSACTION]: "Database transaction failed",
    
    // External API Errors
    [ErrorCategories.EXTERNAL_API]: "External API request failed",
    [ErrorCategories.THIRD_PARTY_SERVICE]: "Third-party service is unavailable",
    [ErrorCategories.API_RATE_LIMIT]: "API rate limit exceeded",
    [ErrorCategories.AUTHENTICATION]: "Authentication failed",
    [ErrorCategories.AUTHORIZATION]: "Authorization failed - insufficient permissions",
    
    // Business Logic Errors
    [ErrorCategories.DUPLICATE]: "Duplicate entry detected",
    [ErrorCategories.BUSINESS_RULE]: "Business rule validation failed",
    [ErrorCategories.WORKFLOW]: "Workflow execution failed",
    [ErrorCategories.CONFIGURATION]: "System configuration error, please contact support",
    
    // System Errors
    [ErrorCategories.NETWORK]: "Network connection issue, please check your internet connection",
    [ErrorCategories.TIMEOUT]: "Operation timed out, please try again",
    [ErrorCategories.RESOURCE_EXHAUSTED]: "System resources are temporarily exhausted",
    [ErrorCategories.SYSTEM]: "System error occurred, please try again later",
    
    // Job-Specific Errors
    [ErrorCategories.QUEUE]: "Job queue is experiencing issues, processing may be delayed",
    [ErrorCategories.CONCURRENT_PROCESSING]: "Another process is already handling this request",
    [ErrorCategories.JOB_CANCELLED]: "Processing was cancelled by user or system",
    
    // Credit and Billing Errors
    [ErrorCategories.INSUFFICIENT_CREDITS]: "Insufficient credits to complete this operation",
    [ErrorCategories.BILLING]: "Billing service is temporarily unavailable",
    [ErrorCategories.SUBSCRIPTION]: "Subscription issue detected, please check your plan",
    
    // Communication Errors (for screening/interview jobs)
    [ErrorCategories.COMMUNICATION]: "Communication service is temporarily unavailable",
    [ErrorCategories.CALL_FAILED]: "Call could not be established or was interrupted",
    [ErrorCategories.RECORDING]: "Recording service failed or is unavailable",
    
    // Assessment-Specific Errors
    [ErrorCategories.ASSESSMENT_CONFIG]: "Assessment configuration error, please contact support",
    [ErrorCategories.QUESTION_LOADING]: "Unable to load assessment questions",
    [ErrorCategories.RESPONSE_PROCESSING]: "Failed to process assessment responses",
    
    // Fallback
    [ErrorCategories.UNKNOWN]: "An unexpected error occurred, please try again"
};

/**
 * Categorize errors based on error message, type, and context
 * 
 * @param {Error} error - The error object to categorize
 * @param {string} jobType - Optional job type for context-specific categorization
 * @returns {string} Error category from ErrorCategories
 */
export function categorizeError(error, jobType = null) {
    // Defensive: Extract string if jobType is an object
    if (jobType && typeof jobType === 'object') {
        console.warn('[ERROR HANDLER] jobType is an object, extracting type', jobType);
        jobType = null; // Reset to null rather than try to extract, to avoid issues
    }
    
    const message = (error?.message || error?.toString() || 'Unknown error').toLowerCase();
    
    logger.debug({ error: error.message, jobType, message }, 'Categorizing error');
    const errorName = error?.name?.toLowerCase() || '';
    const errorCode = error?.code?.toString().toLowerCase() || '';
    
    // AI/ML Related Errors — ALL schema/parsing errors are retryable.
    // generateAiResponseObject (services/ai/aiService.js) makes a single AI call and
    // re-throws on failure — it has no internal retry loop of its own. The real safety
    // net is step checkpointing (services/utils/stepCheckpoint.js): each AI_ANALYSIS/
    // FETCHING_DETAILS step is cached per LevelAttempt, so a BullMQ retry re-runs only
    // the failed AI call in isolation, not the whole pipeline. AI_PARSING_UNRECOVERABLE
    // is intentionally NOT used for schema failures to prevent the UNRECOVERABLE
    // category check in workers from killing the job permanently.
    if (message.includes('no object generated') ||
        message.includes('response did not match schema') ||
        message.includes('ai generation failed after') ||
        message.includes('schema validation failed') ||
        message.includes('failed to generate ai response') ||
        message.includes('ai parsing failed') ||
        message.includes('model response invalid')) {
        return ErrorCategories.AI_MODEL_ERROR; // Retryable
    }
    
    if (message.includes('ai service unavailable') ||
        message.includes('openai') && message.includes('unavailable') ||
        message.includes('azure') && message.includes('unavailable')) {
        return ErrorCategories.AI_SERVICE_UNAVAILABLE;
    }
    
    if (message.includes('quota exceeded') || message.includes('rate limit') && message.includes('ai')) {
        return ErrorCategories.AI_QUOTA_EXCEEDED;
    }
    
    if (message.includes('model error') || message.includes('ai model')) {
        return ErrorCategories.AI_MODEL_ERROR;
    }
    
    // Credit and Billing Errors (High priority)
    if (message.includes('insufficient credits') || message.includes('not enough credits')) {
        return ErrorCategories.INSUFFICIENT_CREDITS;
    }
    
    if (message.includes('billing') || message.includes('payment')) {
        return ErrorCategories.BILLING;
    }
    
    if (message.includes('subscription')) {
        return ErrorCategories.SUBSCRIPTION;
    }
    
    // Unrecoverable Validation Errors
    if (error instanceof Error && error.name === 'UnrecoverableError') {
        if (message.includes('email') && (message.includes('missing') || message.includes('required'))) {
            return ErrorCategories.MISSING_EMAIL_UNRECOVERABLE;
        }
        if (message.includes('duplicate')) {
            return ErrorCategories.DUPLICATE_CANDIDATE_UNRECOVERABLE;
        }
        return ErrorCategories.VALIDATION_UNRECOVERABLE;
    }
    
    // File Related Errors
    if (message.includes('file not found') || message.includes('cannot find file')) {
        return ErrorCategories.FILE_ACCESS;
    }
    
    if (message.includes('file corrupted') || message.includes('invalid file')) {
        return ErrorCategories.FILE_CORRUPTION;
    }
    
    if (message.includes('file too large') || message.includes('file size')) {
        return ErrorCategories.FILE_SIZE;
    }
    
    if (message.includes('storage') || message.includes('blob') || message.includes('s3')) {
        return ErrorCategories.STORAGE;
    }
    
    // Database Errors
    if (message.includes('prisma') || message.includes('database') || message.includes('sql')) {
        if (message.includes('connection')) {
            return ErrorCategories.DATABASE_CONNECTION;
        }
        if (message.includes('unique constraint') || message.includes('foreign key')) {
            return ErrorCategories.DATA_INTEGRITY;
        }
        if (message.includes('transaction')) {
            return ErrorCategories.TRANSACTION;
        }
        return ErrorCategories.DATABASE;
    }
    
    // Network and Connection Errors
    if (message.includes('network') || message.includes('connection refused') || 
        message.includes('econnrefused') || errorCode === 'econnrefused') {
        return ErrorCategories.NETWORK;
    }
    
    if (message.includes('timeout') || message.includes('timed out') || errorCode === 'etimedout') {
        return ErrorCategories.TIMEOUT;
    }
    
    // External API Errors
    if (message.includes('api') && (message.includes('failed') || message.includes('error'))) {
        return ErrorCategories.EXTERNAL_API;
    }
    
    if (message.includes('rate limit')) {
        return ErrorCategories.API_RATE_LIMIT;
    }
    
    // Authentication/Authorization
    if (message.includes('unauthorized') || message.includes('authentication')) {
        return ErrorCategories.AUTHENTICATION;
    }
    
    if (message.includes('forbidden') || message.includes('permission denied')) {
        return ErrorCategories.AUTHORIZATION;
    }
    
    // Job Processing Errors
    if (message.includes('queue') || message.includes('bullmq')) {
        return ErrorCategories.QUEUE;
    }
    
    if (message.includes('already processing') || message.includes('concurrent')) {
        return ErrorCategories.CONCURRENT_PROCESSING;
    }
    
    if (message.includes('cancelled') || message.includes('aborted')) {
        return ErrorCategories.JOB_CANCELLED;
    }
    
    // Job Type Specific Errors
    if (jobType === 'ASSESSMENT') {
        if (message.includes('question') || message.includes('assessment config')) {
            return ErrorCategories.ASSESSMENT_CONFIG;
        }
        if (message.includes('load questions')) {
            return ErrorCategories.QUESTION_LOADING;
        }
        if (message.includes('response processing')) {
            return ErrorCategories.RESPONSE_PROCESSING;
        }
    }
    
    if (jobType === 'SCREENING' || jobType === 'INTERVIEW') {
        if (message.includes('call') || message.includes('phone')) {
            return ErrorCategories.CALL_FAILED;
        }
        if (message.includes('recording') || message.includes('transcript')) {
            return ErrorCategories.RECORDING;
        }
        if (message.includes('communication')) {
            return ErrorCategories.COMMUNICATION;
        }
    }
    
    // Processing Errors
    if (message.includes('parsing') || message.includes('parse error')) {
        return ErrorCategories.PARSING;
    }
    
    if (message.includes('extraction') || message.includes('extract')) {
        return ErrorCategories.CONTENT_EXTRACTION;
    }
    
    // Validation Errors
    if (message.includes('validation') || message.includes('invalid')) {
        return ErrorCategories.VALIDATION;
    }
    
    if (message.includes('missing') || message.includes('required')) {
        return ErrorCategories.MISSING_DATA;
    }
    
    // Business Logic Errors
    if (message.includes('duplicate')) {
        return ErrorCategories.DUPLICATE;
    }
    
    if (message.includes('business rule')) {
        return ErrorCategories.BUSINESS_RULE;
    }
    
    if (message.includes('workflow')) {
        return ErrorCategories.WORKFLOW;
    }
    
    if (message.includes('configuration')) {
        return ErrorCategories.CONFIGURATION;
    }
    
    // System Errors
    if (message.includes('resource exhausted') || message.includes('out of memory')) {
        return ErrorCategories.RESOURCE_EXHAUSTED;
    }
    
    if (message.includes('system error') || message.includes('internal error')) {
        return ErrorCategories.SYSTEM;
    }
    
    // Fallback for common file-related terms
    if (message.includes('file') || message.includes('attachment') || message.includes('document')) {
        return ErrorCategories.FILE_ACCESS;
    }
    
    return ErrorCategories.UNKNOWN;
}

/**
 * Get user-friendly error message based on category
 * 
 * @param {Error} error - The error object
 * @param {string} category - Error category from categorizeError()
 * @param {string} jobType - Job type for context
 * @param {string} customContext - Custom context like 'resume', 'PDF', 'recording', etc.
 * @returns {string} User-friendly error message
 */
export function getUserFriendlyErrorMessage(error, category, jobType = null, customContext = null) {
    const baseMessage = ErrorMessages[category] || ErrorMessages[ErrorCategories.UNKNOWN];
    
    // Add context for file-related errors
    if (customContext && (
        category === ErrorCategories.FILE_ACCESS ||
        category === ErrorCategories.FILE_CORRUPTION ||
        category === ErrorCategories.PARSING
    )) {
        return baseMessage.replace('file', customContext);
    }
    
    // Add job type context
    if (jobType && typeof jobType === 'string') {
        const jobTypeNames = {
            'SOURCING': 'resume',
            'ASSESSMENT': 'assessment',
            'SCREENING': 'screening call',
            'INTERVIEW': 'interview'
        };
        
        const contextName = jobTypeNames[jobType] || jobType.toLowerCase();
        
        if (category === ErrorCategories.PROCESSING || 
            category === ErrorCategories.DATA_PROCESSING) {
            return `Unable to process ${contextName}`;
        }
    }
    
    return baseMessage;
}

/**
 * Create a contextual error handler for a specific job type
 * 
 * @param {string} jobType - Job type from JOB_TYPES
 * @returns {Object} Error handler with handleError method
 */
export function createContextualErrorHandler(jobType) {
    return {
        handleError: (error, customContext = null) => {
            const category = categorizeError(error, jobType);
            const message = getUserFriendlyErrorMessage(error, category, jobType, customContext);
            
            return {
                category,
                message,
                originalError: error,
                jobType
            };
        }
    };
}

/**
 * Quick error handling helper
 * 
 * @param {Error} error - Error to handle
 * @param {string} jobType - Job type
 * @param {string} customContext - Custom context
 * @returns {Object} Categorized error info
 */
export function handleErrorQuick(error, jobType, customContext = null) {
    // Defensive: Ensure jobType is a string
    if (jobType && typeof jobType !== 'string') {
        console.warn('[ERROR HANDLER] Invalid jobType received in handleErrorQuick:', typeof jobType);
        jobType = null;
    }
    
    const category = categorizeError(error, jobType);
    const message = getUserFriendlyErrorMessage(error, category, jobType, customContext);
    
    return { category, message };
}

/**
 * Whether an error (possibly wrapped by executeWithProgress's
 * "enhanced error" — see services/utils/progressTracker.js) originated
 * as a BullMQ UnrecoverableError. Centralizes a check that used to be
 * duplicated across workerManager.js, sourcingInterface.js, and
 * SourcingJob.js.
 *
 * @param {Error} error
 * @returns {boolean}
 */
export function isUnrecoverableError(error) {
    return Boolean(
        error instanceof UnrecoverableError ||
        error?.name === 'UnrecoverableError' ||
        error?.originalError instanceof UnrecoverableError ||
        error?.originalError?.name === 'UnrecoverableError' ||
        error?.message?.includes('UNRECOVERABLE') ||
        error?.category?.includes('UNRECOVERABLE')
    );
}

/**
 * The underlying message to re-throw a fresh UnrecoverableError with,
 * unwrapping executeWithProgress's wrapper if present.
 *
 * @param {Error} error
 * @returns {string}
 */
export function getUnrecoverableErrorMessage(error) {
    return error?.originalError?.message || error?.message;
}

export default {
    ErrorCategories,
    categorizeError,
    getUserFriendlyErrorMessage,
    createContextualErrorHandler,
    handleErrorQuick,
    isUnrecoverableError,
    getUnrecoverableErrorMessage
};
