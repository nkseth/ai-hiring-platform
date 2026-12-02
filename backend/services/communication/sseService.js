/**
 * Server-Sent Events (SSE) Service
 * 
 * This service manages SSE connections and broadcasts events to connected clients.
 * Enhanced with memory leak prevention and automatic cleanup.
 */

// Maps to store client connections
// jobId -> Map(clientId -> { response, organizationId, createdAt, lastPing })
const jobConnections = new Map();

// organizationId -> Set(clientId)
const organizationClients = new Map();

// clientId -> { jobId, organizationId, createdAt, lastPing }
const clientMappings = new Map();

// Configuration
const CONFIG = {
  KEEP_ALIVE_INTERVAL: 30000,        // 30 seconds
  CONNECTION_TIMEOUT: 300000,        // 5 minutes of inactivity
  MAX_CONNECTIONS_PER_JOB: 50,       // Limit connections per job
  CLEANUP_INTERVAL: 60000,           // 1 minute cleanup cycle
  MAX_TOTAL_CONNECTIONS: 500         // Global connection limit
};

// Statistics for monitoring
const stats = {
  totalConnections: 0,
  connectionsCreated: 0,
  connectionsRemoved: 0,
  cleanupRuns: 0,
  timeoutCleanups: 0
};

/**
 * Register a new SSE client connection
 * @param {string} clientId - Unique identifier for the client connection
 * @param {object} res - The response object to keep the connection open
 * @param {number} jobId - The job ID the client is interested in
 * @param {number} organizationId - The organization ID for access control
 */
function registerClient(clientId, res, jobId, organizationId) {
    const now = Date.now();
    
    // Check global connection limits
    if (stats.totalConnections >= CONFIG.MAX_TOTAL_CONNECTIONS) {
        console.warn(`[SSE] Global connection limit reached (${CONFIG.MAX_TOTAL_CONNECTIONS})`);
        return false;
    }
    
    // Check per-job connection limits
    const jobClients = jobConnections.get(jobId);
    if (jobClients && jobClients.size >= CONFIG.MAX_CONNECTIONS_PER_JOB) {
        console.warn(`[SSE] Per-job connection limit reached for job ${jobId} (${CONFIG.MAX_CONNECTIONS_PER_JOB})`);
        return false;
    }
    
    // Remove existing connection if client reconnects
    if (clientMappings.has(clientId)) {
        removeClient(clientId);
    }
    
    // Set up the response for SSE
    setupSSEHeaders(res);
    
    // Create client object with metadata
    const clientData = {
        response: res,
        organizationId,
        createdAt: now,
        lastPing: now
    };
    
    // Add to job connections
    if (!jobConnections.has(jobId)) {
        jobConnections.set(jobId, new Map());
    }
    jobConnections.get(jobId).set(clientId, clientData);
    
    // Add to organization clients
    if (!organizationClients.has(organizationId)) {
        organizationClients.set(organizationId, new Set());
    }
    organizationClients.get(organizationId).add(clientId);
    
    // Add client mapping
    clientMappings.set(clientId, { 
        jobId, 
        organizationId, 
        createdAt: now, 
        lastPing: now 
    });
    
    // Update statistics
    stats.totalConnections++;
    stats.connectionsCreated++;
    
    console.log(`[SSE] Client ${clientId} connected for job ${jobId} (org: ${organizationId}). Total: ${stats.totalConnections}`);
    
    // Set up disconnect handlers
    res.on('close', () => {
        removeClient(clientId);
    });
    
    res.on('error', (error) => {
        console.log(`[SSE] Connection error for client ${clientId}: ${error.message}`);
        removeClient(clientId);
    });
    
    return true;
}

/**
 * Remove a client connection when they disconnect
 * @param {string} clientId - The client ID to remove
 */
function removeClient(clientId) {
    const mapping = clientMappings.get(clientId);
    if (!mapping) return;

    const { jobId, organizationId } = mapping;
    
    // Remove from job connections
    const jobClients = jobConnections.get(jobId);
    if (jobClients) {
        jobClients.delete(clientId);
        if (jobClients.size === 0) {
            jobConnections.delete(jobId);
        }
    }

    // Remove from organization clients
    const orgClients = organizationClients.get(organizationId);
    if (orgClients) {
        orgClients.delete(clientId);
        if (orgClients.size === 0) {
            organizationClients.delete(organizationId);
        }
    }

    // Remove client mapping
    clientMappings.delete(clientId);
    
    // Update statistics
    stats.totalConnections = Math.max(0, stats.totalConnections - 1);
    stats.connectionsRemoved++;
    
    console.log(`[SSE] Client ${clientId} disconnected from job ${jobId}. Total: ${stats.totalConnections}`);
}

/**
 * Helper function to set up SSE headers on a response
 * @param {object} res - The response object
 */
function setupSSEHeaders(res) {
    // Don't use writeHead if headers have already been sent
    if (!res.headersSent) {
        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Connection': 'keep-alive',
            'X-Accel-Buffering': 'no', // Disable Nginx buffering
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Credentials': 'true'
        });
    }
}

/**
 * Send an SSE event to a client
 * @param {object} res - The response object
 * @param {string} event - The event name
 * @param {object} data - The data payload
 */
function sendEvent(res, event, data) {
    try {
        // Check if the response is still writable
        if (res.writable && !res.destroyed) {
            res.write(`event: ${event}\n`);
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        }
    } catch (error) {
        // Re-throw error to handle it in calling context
        throw error;
    }
}

/**
 * Notify all clients connected to a specific job
 * @param {number} jobId - The job ID to notify
 * @param {string} event - The event name
 * @param {object} data - The data payload
 */
function notifyJob(jobId, event, data) {
    const jobClients = jobConnections.get(jobId);
    if (!jobClients || jobClients.size === 0) {
        console.log(`[SSE] No clients connected to job ${jobId}`);
        return;
    }

    let successCount = 0;
    let errorCount = 0;
    const clientsToRemove = [];

    jobClients.forEach((client, clientId) => {
        try {
            sendEvent(client.response, event, data);
            successCount++;
        } catch (error) {
            console.log(`[SSE] Failed to notify client ${clientId} for job ${jobId}: ${error.message}`);
            clientsToRemove.push(clientId);
            errorCount++;
        }
    });

    // Remove clients that failed to receive the notification
    clientsToRemove.forEach(clientId => {
        removeClient(clientId);
    });

    console.log(`[SSE] Notified job ${jobId}: ${successCount} successful, ${errorCount} failed`);
}

/**
 * Notify all clients connected to a specific organization
 * @param {number} organizationId - The organization ID to notify
 * @param {string} event - The event name
 * @param {object} data - The data payload
 */
function notifyOrganization(organizationId, event, data) {
    const orgClients = organizationClients.get(organizationId);
    if (!orgClients || orgClients.size === 0) {
        console.log(`[SSE] No clients connected to organization ${organizationId}`);
        return;
    }

    let successCount = 0;
    let errorCount = 0;
    const clientsToRemove = [];

    orgClients.forEach(clientId => {
        const mapping = clientMappings.get(clientId);
        if (mapping) {
            const jobClients = jobConnections.get(mapping.jobId);
            if (jobClients && jobClients.has(clientId)) {
                const client = jobClients.get(clientId);
                try {
                    sendEvent(client.response, event, data);
                    successCount++;
                } catch (error) {
                    console.log(`[SSE] Failed to notify client ${clientId} for organization ${organizationId}: ${error.message}`);
                    clientsToRemove.push(clientId);
                    errorCount++;
                }
            } else {
                // Client mapping exists but no job connection - cleanup orphaned mapping
                clientsToRemove.push(clientId);
            }
        }
    });

    // Remove clients that failed to receive the notification
    clientsToRemove.forEach(clientId => {
        removeClient(clientId);
    });

    console.log(`[SSE] Notified organization ${organizationId}: ${successCount} successful, ${errorCount} failed`);
}

/**
 * Keep connections alive and cleanup stale connections
 */
const keepAliveInterval = setInterval(() => {
    const now = Date.now();
    const clientsToRemove = [];

    clientMappings.forEach((mapping, clientId) => {
        const jobClients = jobConnections.get(mapping.jobId);
        if (jobClients && jobClients.has(clientId)) {
            const client = jobClients.get(clientId);
            
            // Check if connection is too old or hasn't been pinged recently
            const age = now - client.createdAt;
            const timeSinceLastPing = now - client.lastPing;
            
            if (timeSinceLastPing > CONFIG.CONNECTION_TIMEOUT) {
                console.log(`[SSE] Client ${clientId} timed out (${Math.round(timeSinceLastPing/1000)}s since last ping)`);
                clientsToRemove.push(clientId);
                return;
            }
            
            try {
                // Only send ping if connection is still alive
                if (client.response.writable && !client.response.destroyed) {
                    sendEvent(client.response, 'ping', { time: new Date().toISOString() });
                    client.lastPing = now;
                    mapping.lastPing = now;
                } else {
                    // Connection is no longer writable, mark for removal
                    clientsToRemove.push(clientId);
                }
            } catch (error) {
                // If there's an error, mark client for removal
                console.log(`[SSE] Ping error for client ${clientId}: ${error.code || error.message}`);
                clientsToRemove.push(clientId);
            }
        } else {
            // Client mapping exists but no job connection - cleanup orphaned mapping
            clientsToRemove.push(clientId);
        }
    });

    // Remove clients that failed ping or timed out
    if (clientsToRemove.length > 0) {
        stats.timeoutCleanups += clientsToRemove.length;
        clientsToRemove.forEach(clientId => {
            removeClient(clientId);
        });
    }
}, CONFIG.KEEP_ALIVE_INTERVAL);

/**
 * Cleanup stale connections and perform garbage collection
 */
const cleanupInterval = setInterval(() => {
    const now = Date.now();
    const clientsToRemove = [];
    stats.cleanupRuns++;
    
    // Find connections that are definitely stale
    clientMappings.forEach((mapping, clientId) => {
        const age = now - mapping.createdAt;
        const timeSinceLastPing = now - mapping.lastPing;
        
        // Remove very old connections or those that haven't responded
        if (age > CONFIG.CONNECTION_TIMEOUT * 2 || timeSinceLastPing > CONFIG.CONNECTION_TIMEOUT) {
            clientsToRemove.push(clientId);
        }
    });
    
    if (clientsToRemove.length > 0) {
        console.log(`[SSE] Cleanup removing ${clientsToRemove.length} stale connections`);
        clientsToRemove.forEach(clientId => {
            removeClient(clientId);
        });
    }
    
    // Log statistics periodically
    if (stats.cleanupRuns % 10 === 0) {
        console.log(`[SSE] Stats: Total=${stats.totalConnections}, Created=${stats.connectionsCreated}, Removed=${stats.connectionsRemoved}, Timeouts=${stats.timeoutCleanups}`);
    }
}, CONFIG.CLEANUP_INTERVAL);

/**
 * Get SSE service statistics for monitoring
 */
function getStats() {
    return {
        ...stats,
        totalJobs: jobConnections.size,
        totalOrganizations: organizationClients.size,
        config: CONFIG
    };
}

/**
 * Graceful shutdown function
 */
function gracefulShutdown() {
    console.log('[SSE] Starting graceful shutdown...');
    
    // Clear intervals
    if (keepAliveInterval) {
        clearInterval(keepAliveInterval);
    }
    if (cleanupInterval) {
        clearInterval(cleanupInterval);
    }
    
    // Close all client connections
    const totalClients = clientMappings.size;
    clientMappings.forEach((mapping, clientId) => {
        const jobClients = jobConnections.get(mapping.jobId);
        if (jobClients && jobClients.has(clientId)) {
            const client = jobClients.get(clientId);
            try {
                if (!client.response.destroyed) {
                    sendEvent(client.response, 'shutdown', { message: 'Server shutting down' });
                    client.response.end();
                }
            } catch (error) {
                // Ignore errors during shutdown
            }
        }
    });
    
    // Clear all data structures
    jobConnections.clear();
    organizationClients.clear();
    clientMappings.clear();
    
    console.log(`[SSE] Graceful shutdown complete. Closed ${totalClients} connections.`);
}

// Enhanced process exit handlers
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
process.on('exit', gracefulShutdown);

// Export functions
export default {
    registerClient,
    removeClient,
    notifyJob,
    notifyOrganization,
    getStats,
    gracefulShutdown
};
