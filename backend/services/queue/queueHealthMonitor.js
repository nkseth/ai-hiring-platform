/**
 * Queue Health Check and Monitoring Service
 * Provides comprehensive monitoring, health checks, and metrics for BullMQ queues
 */

import { QueueEvents } from 'bullmq';

class QueueHealthMonitor {
  constructor() {
    this.queues = new Map();
    this.queueEvents = new Map();
    this.metrics = new Map();
    this.alerts = [];
    this.isMonitoring = false;
    
    // Alert thresholds
    this.thresholds = {
      waitingJobs: 100,        // Alert if more than 100 jobs waiting
      failedJobs: 10,          // Alert if more than 10 jobs failed
      activeJobsStalled: 5,    // Alert if active jobs haven't moved in 5 minutes
      jobProcessingTime: 300000, // Alert if job takes more than 5 minutes
      queueMemoryUsage: 1000,  // Alert if queue has more than 1000 total jobs
    };

    // Monitoring intervals
    this.monitoringInterval = null;
    this.metricsInterval = null;
    
    console.log('[QUEUE HEALTH] Queue Health Monitor initialized');
  }

  /**
   * Register a queue for monitoring
   * @param {string} queueName - Name of the queue
   * @param {Queue} queueInstance - BullMQ Queue instance
   * @param {Object} connection - Redis connection
   * @param {string} prefix - Queue prefix
   */
  registerQueue(queueName, queueInstance, connection, prefix = '{bullmq}:') {
    if (this.queues.has(queueName)) {
      console.warn(`[QUEUE HEALTH] Queue ${queueName} is already registered`);
      return;
    }

    // Store queue reference
    this.queues.set(queueName, queueInstance);
    
    // Initialize metrics for this queue
    this.metrics.set(queueName, {
      waiting: 0,
      active: 0,
      completed: 0,
      failed: 0,
      delayed: 0,
      paused: false,
      processingTimes: [],
      lastUpdate: new Date().toISOString(),
      totalProcessed: 0,
      totalFailed: 0,
      averageProcessingTime: 0,
      successRate: 100,
    });

    // Create queue events listener
    const queueEvents = new QueueEvents(queueName, { connection, prefix });
    this.queueEvents.set(queueName, queueEvents);

    // Set up event listeners
    this.setupQueueEventListeners(queueName, queueEvents);
    
    console.log(`[QUEUE HEALTH] Registered queue: ${queueName} for monitoring`);
  }

  /**
   * Setup event listeners for a queue
   * @param {string} queueName - Name of the queue
   * @param {QueueEvents} queueEvents - Queue events instance
   */
  setupQueueEventListeners(queueName, queueEvents) {
    // Job completed event
    queueEvents.on('completed', ({ jobId, returnvalue, prev }) => {
      this.updateMetricsOnJobComplete(queueName, jobId, prev);
    });

    // Job failed event
    queueEvents.on('failed', ({ jobId, failedReason, prev }) => {
      this.updateMetricsOnJobFailed(queueName, jobId, failedReason);
    });

    // Job active event
    queueEvents.on('active', ({ jobId, prev }) => {
      this.updateMetricsOnJobActive(queueName, jobId);
    });

    // Job stalled event
    queueEvents.on('stalled', ({ jobId }) => {
      this.handleJobStalled(queueName, jobId);
    });

    // Error handling
    queueEvents.on('error', (error) => {
      console.error(`[QUEUE HEALTH] Events error for ${queueName}:`, error);
      this.recordAlert({
        type: 'QUEUE_EVENTS_ERROR',
        severity: 'ERROR',
        queue: queueName,
        message: `Queue events error: ${error.message}`,
        timestamp: new Date().toISOString()
      });
    });
  }

  /**
   * Start monitoring all registered queues
   */
  startMonitoring() {
    if (this.isMonitoring) {
      console.warn('[QUEUE HEALTH] Monitoring is already running');
      return;
    }

    this.isMonitoring = true;

    // Update metrics every 30 seconds
    this.metricsInterval = setInterval(() => {
      this.updateAllMetrics();
    }, 30000);

    // Health check every minute
    this.monitoringInterval = setInterval(() => {
      this.performHealthCheck();
    }, 60000);

    // Log summary every 5 minutes
    setInterval(() => {
      this.logHealthSummary();
    }, 300000);

    console.log('[QUEUE HEALTH] Monitoring started for all registered queues');
  }

  /**
   * Stop monitoring
   */
  async stopMonitoring() {
    this.isMonitoring = false;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    if (this.metricsInterval) {
      clearInterval(this.metricsInterval);
      this.metricsInterval = null;
    }

    // Close all queue events
    const closePromises = Array.from(this.queueEvents.values()).map(events => 
      events.close().catch(err => console.error('Error closing queue events:', err))
    );
    
    await Promise.allSettled(closePromises);
    
    console.log('[QUEUE HEALTH] Monitoring stopped and queue events closed');
  }

  /**
   * Update metrics for all queues
   */
  async updateAllMetrics() {
    const updatePromises = Array.from(this.queues.entries()).map(([queueName, queue]) => 
      this.updateQueueMetrics(queueName, queue)
    );

    await Promise.allSettled(updatePromises);
  }

  /**
   * Update metrics for a specific queue
   * @param {string} queueName - Queue name
   * @param {Queue} queue - Queue instance
   */
  async updateQueueMetrics(queueName, queue) {
    try {
      const [waiting, active, completed, failed, delayed] = await Promise.all([
        queue.getWaiting(),
        queue.getActive(),
        queue.getCompleted(),
        queue.getFailed(),
        queue.getDelayed(),
      ]);

      const isPaused = await queue.isPaused();
      const currentMetrics = this.metrics.get(queueName);
      
      // Calculate success rate
      const totalProcessed = completed.length + failed.length;
      const successRate = totalProcessed > 0 ? (completed.length / totalProcessed) * 100 : 100;

      // Update metrics
      const updatedMetrics = {
        ...currentMetrics,
        waiting: waiting.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length,
        delayed: delayed.length,
        paused: isPaused,
        totalProcessed: totalProcessed,
        totalFailed: failed.length,
        successRate: successRate,
        lastUpdate: new Date().toISOString(),
      };

      this.metrics.set(queueName, updatedMetrics);

    } catch (error) {
      console.error(`[QUEUE HEALTH] Failed to update metrics for ${queueName}:`, error);
    }
  }

  /**
   * Perform health check on all queues
   */
  async performHealthCheck() {
    const healthResults = {
      timestamp: new Date().toISOString(),
      overallStatus: 'HEALTHY',
      queues: {},
      alerts: []
    };

    for (const [queueName, metrics] of this.metrics.entries()) {
      const queueHealth = this.analyzeQueueHealth(queueName, metrics);
      healthResults.queues[queueName] = queueHealth;

      if (queueHealth.alerts.length > 0) {
        healthResults.alerts.push(...queueHealth.alerts);
        if (queueHealth.status === 'UNHEALTHY') {
          healthResults.overallStatus = 'UNHEALTHY';
        } else if (queueHealth.status === 'WARNING' && healthResults.overallStatus === 'HEALTHY') {
          healthResults.overallStatus = 'WARNING';
        }
      }
    }

    // Record new alerts
    healthResults.alerts.forEach(alert => this.recordAlert(alert));

    return healthResults;
  }

  /**
   * Analyze health of a specific queue
   * @param {string} queueName - Queue name
   * @param {Object} metrics - Queue metrics
   * @returns {Object} Health analysis result
   */
  analyzeQueueHealth(queueName, metrics) {
    const alerts = [];
    let status = 'HEALTHY';

    // Check waiting jobs threshold
    if (metrics.waiting > this.thresholds.waitingJobs) {
      alerts.push({
        type: 'HIGH_QUEUE_BACKLOG',
        severity: 'WARNING',
        queue: queueName,
        message: `High backlog: ${metrics.waiting} jobs waiting (threshold: ${this.thresholds.waitingJobs})`,
        timestamp: new Date().toISOString(),
        value: metrics.waiting,
        threshold: this.thresholds.waitingJobs
      });
      status = 'WARNING';
    }

    // Check failed jobs threshold
    if (metrics.failed > this.thresholds.failedJobs) {
      alerts.push({
        type: 'HIGH_FAILURE_RATE',
        severity: 'ERROR',
        queue: queueName,
        message: `High failure rate: ${metrics.failed} failed jobs (threshold: ${this.thresholds.failedJobs})`,
        timestamp: new Date().toISOString(),
        value: metrics.failed,
        threshold: this.thresholds.failedJobs
      });
      status = 'UNHEALTHY';
    }

    // Check if queue is paused unexpectedly
    if (metrics.paused && metrics.waiting > 0) {
      alerts.push({
        type: 'QUEUE_PAUSED',
        severity: 'WARNING',
        queue: queueName,
        message: `Queue is paused with ${metrics.waiting} waiting jobs`,
        timestamp: new Date().toISOString()
      });
      status = status === 'HEALTHY' ? 'WARNING' : status;
    }

    // Check memory usage (total jobs in queue)
    const totalJobs = metrics.waiting + metrics.active + metrics.completed + metrics.failed + metrics.delayed;
    if (totalJobs > this.thresholds.queueMemoryUsage) {
      alerts.push({
        type: 'HIGH_MEMORY_USAGE',
        severity: 'WARNING',
        queue: queueName,
        message: `High memory usage: ${totalJobs} total jobs (threshold: ${this.thresholds.queueMemoryUsage})`,
        timestamp: new Date().toISOString(),
        value: totalJobs,
        threshold: this.thresholds.queueMemoryUsage
      });
      status = status === 'HEALTHY' ? 'WARNING' : status;
    }

    // Check success rate
    if (metrics.successRate < 90 && metrics.totalProcessed > 10) {
      alerts.push({
        type: 'LOW_SUCCESS_RATE',
        severity: 'ERROR',
        queue: queueName,
        message: `Low success rate: ${metrics.successRate.toFixed(1)}% (processed: ${metrics.totalProcessed})`,
        timestamp: new Date().toISOString(),
        value: metrics.successRate,
        threshold: 90
      });
      status = 'UNHEALTHY';
    }

    return {
      queueName,
      status,
      metrics: {
        waiting: metrics.waiting,
        active: metrics.active,
        completed: metrics.completed,
        failed: metrics.failed,
        delayed: metrics.delayed,
        paused: metrics.paused,
        successRate: metrics.successRate,
        totalProcessed: metrics.totalProcessed,
        averageProcessingTime: metrics.averageProcessingTime
      },
      alerts,
      lastChecked: new Date().toISOString()
    };
  }

  /**
   * Handle job completion metrics update
   */
  updateMetricsOnJobComplete(queueName, jobId, prev) {
    const metrics = this.metrics.get(queueName);
    if (metrics && prev === 'active') {
      // Job completed successfully
      metrics.totalProcessed++;
      
      // Update success rate
      const totalJobs = metrics.totalProcessed + metrics.totalFailed;
      metrics.successRate = totalJobs > 0 ? ((metrics.totalProcessed) / totalJobs) * 100 : 100;
    }
  }

  /**
   * Handle job failure metrics update
   */
  updateMetricsOnJobFailed(queueName, jobId, failedReason) {
    const metrics = this.metrics.get(queueName);
    if (metrics) {
      metrics.totalFailed++;
      
      // Update success rate
      const totalJobs = metrics.totalProcessed + metrics.totalFailed;
      metrics.successRate = totalJobs > 0 ? ((metrics.totalProcessed) / totalJobs) * 100 : 100;

      // Record failure alert for critical failures
      this.recordAlert({
        type: 'JOB_FAILED',
        severity: 'INFO',
        queue: queueName,
        message: `Job ${jobId} failed: ${failedReason}`,
        timestamp: new Date().toISOString(),
        jobId
      });
    }
  }

  /**
   * Handle job becoming active
   */
  updateMetricsOnJobActive(queueName, jobId) {
    // Track job start times for processing time calculation
    const metrics = this.metrics.get(queueName);
    if (metrics) {
      // Could implement job timing tracking here if needed
    }
  }

  /**
   * Handle stalled job
   */
  handleJobStalled(queueName, jobId) {
    this.recordAlert({
      type: 'JOB_STALLED',
      severity: 'WARNING',
      queue: queueName,
      message: `Job ${jobId} has stalled and will be retried`,
      timestamp: new Date().toISOString(),
      jobId
    });
  }

  /**
   * Record an alert
   * @param {Object} alert - Alert object
   */
  recordAlert(alert) {
    this.alerts.push(alert);
    
    // Keep only last 100 alerts
    if (this.alerts.length > 100) {
      this.alerts = this.alerts.slice(-100);
    }

    // Log critical alerts immediately
    if (alert.severity === 'ERROR' || alert.severity === 'CRITICAL') {
      console.error(`[QUEUE HEALTH] ${alert.severity} ALERT:`, alert);
    } else {
      console.warn(`[QUEUE HEALTH] ${alert.severity} ALERT:`, alert.message);
    }
  }

  /**
   * Log health summary
   */
  logHealthSummary() {
    const summary = {
      timestamp: new Date().toISOString(),
      queues: {},
      totalAlerts: this.alerts.length,
      recentAlerts: this.alerts.slice(-5)
    };

    for (const [queueName, metrics] of this.metrics.entries()) {
      summary.queues[queueName] = {
        waiting: metrics.waiting,
        active: metrics.active,
        failed: metrics.failed,
        successRate: `${metrics.successRate.toFixed(1)}%`,
        totalProcessed: metrics.totalProcessed,
        status: metrics.paused ? 'PAUSED' : 'ACTIVE'
      };
    }

    console.log('[QUEUE HEALTH] Summary:', JSON.stringify(summary, null, 2));
  }

  /**
   * Get current health status
   * @returns {Object} Current health status
   */
  getHealthStatus() {
    return {
      isMonitoring: this.isMonitoring,
      queues: Object.fromEntries(this.metrics),
      recentAlerts: this.alerts.slice(-10),
      totalQueues: this.queues.size,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get metrics for all queues
   * @returns {Object} All queue metrics
   */
  getAllMetrics() {
    return Object.fromEntries(this.metrics);
  }

  /**
   * Get metrics for a specific queue
   * @param {string} queueName - Queue name
   * @returns {Object|null} Queue metrics
   */
  getQueueMetrics(queueName) {
    return this.metrics.get(queueName) || null;
  }

  /**
   * Get recent alerts
   * @param {number} limit - Number of alerts to return
   * @returns {Array} Recent alerts
   */
  getRecentAlerts(limit = 10) {
    return this.alerts.slice(-limit);
  }

  /**
   * Clear old alerts
   * @param {number} olderThanHours - Clear alerts older than X hours
   */
  clearOldAlerts(olderThanHours = 24) {
    const cutoffTime = new Date(Date.now() - (olderThanHours * 60 * 60 * 1000));
    
    this.alerts = this.alerts.filter(alert => 
      new Date(alert.timestamp) > cutoffTime
    );

    console.log(`[QUEUE HEALTH] Cleared alerts older than ${olderThanHours} hours`);
  }

  /**
   * Update alert thresholds
   * @param {Object} newThresholds - New threshold values
   */
  updateThresholds(newThresholds) {
    this.thresholds = { ...this.thresholds, ...newThresholds };
    console.log('[QUEUE HEALTH] Thresholds updated:', this.thresholds);
  }

  /**
   * Get queue statistics dashboard data
   * @returns {Object} Dashboard data
   */
  getDashboardData() {
    const dashboard = {
      overview: {
        totalQueues: this.queues.size,
        isMonitoring: this.isMonitoring,
        totalWaitingJobs: 0,
        totalActiveJobs: 0,
        totalFailedJobs: 0,
        overallSuccessRate: 0,
        systemStatus: 'HEALTHY'
      },
      queues: {},
      alerts: this.alerts.slice(-5),
      timestamp: new Date().toISOString()
    };

    let totalProcessed = 0;
    let totalFailed = 0;

    for (const [queueName, metrics] of this.metrics.entries()) {
      dashboard.overview.totalWaitingJobs += metrics.waiting;
      dashboard.overview.totalActiveJobs += metrics.active;
      dashboard.overview.totalFailedJobs += metrics.failed;
      totalProcessed += metrics.totalProcessed;
      totalFailed += metrics.totalFailed;

      dashboard.queues[queueName] = {
        ...metrics,
        healthStatus: metrics.failed > this.thresholds.failedJobs ? 'UNHEALTHY' : 
                     metrics.waiting > this.thresholds.waitingJobs ? 'WARNING' : 'HEALTHY'
      };
    }

    // Calculate overall success rate
    const totalJobs = totalProcessed + totalFailed;
    dashboard.overview.overallSuccessRate = totalJobs > 0 ? 
      ((totalProcessed / totalJobs) * 100) : 100;

    // Determine system status
    const hasErrors = this.alerts.some(alert => 
      alert.severity === 'ERROR' && 
      new Date(alert.timestamp) > new Date(Date.now() - 300000) // Last 5 minutes
    );
    
    if (hasErrors) {
      dashboard.overview.systemStatus = 'UNHEALTHY';
    } else if (dashboard.overview.totalFailedJobs > this.thresholds.failedJobs) {
      dashboard.overview.systemStatus = 'WARNING';
    }

    return dashboard;
  }
}

// Export singleton instance
const queueHealthMonitor = new QueueHealthMonitor();

export default queueHealthMonitor;

// Export class for testing
export { QueueHealthMonitor };