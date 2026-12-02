/**
 * Standardized response handler utility for consistent API responses
 * This module provides unified response format across all routes
 */

/**
 * Send standardized success response
 * @param {Object} reply - Fastify reply object
 * @param {Object} options - Response options
 * @param {number} options.statusCode - HTTP status code (default: 200)
 * @param {string} options.message - Success message
 * @param {any} options.data - Response data (can be object, array, string, etc.)
 * @param {Object} options.pagination - Pagination information (optional)
 * @param {Object} options.meta - Additional metadata (optional)
 * @returns {Object} Fastify reply object
 */
export const successResponse = (reply, options = {}) => {
  const {
    statusCode = 200,
    message = "Operation completed successfully",
    data = null,
    pagination = null,
    meta = null
  } = options;

  const response = {
    success: true,
    message,
    ...(data !== null && { data }),
    ...(pagination && { pagination }),
    ...(meta && { meta }),
    timestamp: new Date().toISOString()
  };

  return reply.status(statusCode).send(response);
};

/**
 * Send standardized error response
 * @param {Object} reply - Fastify reply object
 * @param {Object} options - Error options
 * @param {number} options.statusCode - HTTP status code (default: 500)
 * @param {string} options.error - Error message
 * @param {string} options.code - Error code (optional)
 * @param {any} options.details - Error details (optional)
 * @param {Object} options.meta - Additional metadata (optional)
 * @param {Array} options.errors - Validation errors array (optional)
 * @returns {Object} Fastify reply object
 */
export const errorResponse = (reply, options = {}) => {
  const {
    statusCode = 500,
    error = "Internal server error",
    code = null,
    details = null,
    meta = null,
    errors = null
  } = options;

  const response = {
    success: false,
    error,
    ...(code && { code }),
    ...(details && { details }),
    ...(errors && { errors }),
    ...(meta && { meta }),
    timestamp: new Date().toISOString()
  };

  return reply.status(statusCode).send(response);
};

/**
 * Send standardized success response with data
 * Convenience method for successful operations with data
 * @param {Object} reply - Fastify reply object
 * @param {any} data - Response data
 * @param {string} message - Success message (optional)
 * @param {number} statusCode - HTTP status code (default: 200)
 * @param {Object} pagination - Pagination information (optional)
 * @returns {Object} Fastify reply object
 */
export const successWithData = (reply, data, message = "Data retrieved successfully", statusCode = 200, pagination = null) => {
  return successResponse(reply, {
    statusCode,
    message,
    data,
    pagination
  });
};

/**
 * Send standardized success response for creation
 * Convenience method for successful resource creation
 * @param {Object} reply - Fastify reply object
 * @param {any} data - Created resource data
 * @param {string} message - Success message (optional)
 * @returns {Object} Fastify reply object
 */
export const successCreated = (reply, data, message = "Resource created successfully") => {
  return successResponse(reply, {
    statusCode: 201,
    message,
    data
  });
};

/**
 * Send standardized success response for updates
 * Convenience method for successful resource updates
 * @param {Object} reply - Fastify reply object
 * @param {any} data - Updated resource data
 * @param {string} message - Success message (optional)
 * @returns {Object} Fastify reply object
 */
export const successUpdated = (reply, data, message = "Resource updated successfully") => {
  return successResponse(reply, {
    statusCode: 200,
    message,
    data
  });
};

/**
 * Send standardized success response for deletion
 * Convenience method for successful resource deletion
 * @param {Object} reply - Fastify reply object
 * @param {string} message - Success message (optional)
 * @returns {Object} Fastify reply object
 */
export const successDeleted = (reply, message = "Resource deleted successfully") => {
  return successResponse(reply, {
    statusCode: 200,
    message
  });
};

/**
 * Send standardized bad request error response
 * Convenience method for bad request errors
 * @param {Object} reply - Fastify reply object
 * @param {string} error - Error message (optional)
 * @param {any} details - Error details (optional)
 * @returns {Object} Fastify reply object
 */
export const badRequestError = (reply, error = "Bad request", details = null) => {
  return errorResponse(reply, {
    statusCode: 400,
    error,
    code: "BAD_REQUEST",
    details
  });
};

/**
 * Send standardized validation error response
 * Convenience method for validation errors
 * @param {Object} reply - Fastify reply object
 * @param {string} error - Error message (optional)
 * @param {Array} errors - Validation errors array (optional)
 * @returns {Object} Fastify reply object
 */
export const validationError = (reply, error = "Validation failed", errors = null) => {
  return errorResponse(reply, {
    statusCode: 400,
    error,
    code: "VALIDATION_ERROR",
    errors
  });
};

/**
 * Send standardized not found error response
 * Convenience method for resource not found errors
 * @param {Object} reply - Fastify reply object
 * @param {string} error - Error message (optional)
 * @returns {Object} Fastify reply object
 */
export const notFoundError = (reply, error = "Resource not found") => {
  return errorResponse(reply, {
    statusCode: 404,
    error,
    code: "NOT_FOUND"
  });
};

/**
 * Send standardized authorization error response
 * Convenience method for authorization errors
 * @param {Object} reply - Fastify reply object
 * @param {string} error - Error message (optional)
 * @returns {Object} Fastify reply object
 */
export const unauthorizedError = (reply, error = "Unauthorized access") => {
  return errorResponse(reply, {
    statusCode: 401,
    error,
    code: "UNAUTHORIZED"
  });
};

/**
 * Send standardized forbidden error response
 * Convenience method for forbidden errors
 * @param {Object} reply - Fastify reply object
 * @param {string} error - Error message (optional)
 * @returns {Object} Fastify reply object
 */
export const forbiddenError = (reply, error = "Access forbidden") => {
  return errorResponse(reply, {
    statusCode: 403,
    error,
    code: "FORBIDDEN"
  });
};

/**
 * Send standardized conflict error response
 * Convenience method for conflict errors
 * @param {Object} reply - Fastify reply object
 * @param {string} error - Error message (optional)
 * @returns {Object} Fastify reply object
 */
export const conflictError = (reply, error = "Resource conflict") => {
  return errorResponse(reply, {
    statusCode: 409,
    error,
    code: "CONFLICT"
  });
};

/**
 * Send standardized internal server error response
 * Convenience method for internal server errors
 * @param {Object} reply - Fastify reply object
 * @param {string} error - Error message (optional)
 * @param {any} details - Error details (optional)
 * @returns {Object} Fastify reply object
 */
export const internalServerError = (reply, error = "Internal server error", details = null) => {
  return errorResponse(reply, {
    statusCode: 500,
    error,
    code: "INTERNAL_SERVER_ERROR",
    details
  });
};

/**
 * Send standardized service unavailable error response
 * Convenience method for service unavailable errors
 * @param {Object} reply - Fastify reply object
 * @param {string} error - Error message (optional)
 * @returns {Object} Fastify reply object
 */
export const serviceUnavailableError = (reply, error = "Service temporarily unavailable") => {
  return errorResponse(reply, {
    statusCode: 503,
    error,
    code: "SERVICE_UNAVAILABLE"
  });
};

/**
 * Send paginated response with standardized format
 * Convenience method for paginated data responses
 * @param {Object} reply - Fastify reply object
 * @param {Object} options - Response options
 * @param {any} options.data - Response data array
 * @param {number} options.total - Total number of records
 * @param {number} options.page - Current page number
 * @param {number} options.pageSize - Number of records per page
 * @param {string} options.message - Success message (optional)
 * @param {string} options.nextCursor - Next cursor for cursor-based pagination (optional)
 * @param {string} options.previousCursor - Previous cursor for cursor-based pagination (optional)
 * @returns {Object} Fastify reply object
 */
export const paginatedResponse = (reply, options = {}) => {
  const {
    data = [],
    total = 0,
    page = 1,
    pageSize = 10,
    message = "Data retrieved successfully",
    nextCursor = null,
    previousCursor = null
  } = options;

  const pagination = {
    total,
    page: parseInt(page),
    pageSize: parseInt(pageSize),
    totalPages: Math.ceil(total / parseInt(pageSize)),
    ...(nextCursor && { nextCursor }),
    ...(previousCursor && { previousCursor })
  };

  return successResponse(reply, {
    statusCode: 200,
    message,
    data,
    pagination
  });
};

// Export all functions as default object for easier importing
export default {
  successResponse,
  errorResponse,
  successWithData,
  successCreated,
  successUpdated,
  successDeleted,
  badRequestError,
  validationError,
  notFoundError,
  unauthorizedError,
  forbiddenError,
  conflictError,
  internalServerError,
  serviceUnavailableError,
  paginatedResponse
};
