/**
 * Queue Monitoring and Management Service
 * Provides health monitoring, metrics, and management for BullMQ queues
 */

import queueHealthMonitor from './queueHealthMonitor.js';

class QueueMonitoringService {
  constructor() {
    this.alertThresholds = {
      waitingJobs: 100,        // Alert if more than 100 jobs waiting
      failedJobs: 10,          // Alert if more than 10 jobs failed
      activeJobsStalled: 5,    // Alert if active jobs haven't moved in 5 minutes
      memoryUsage: 80,         // Alert if memory usage > 80%
    };

    this.lastMetrics = null;
    this.alertHistory = [];
    
    // Start monitoring
    this.startMonitoring();
  }

  startMonitoring() {
    // Check queue health every 30 seconds
    setInterval(async () => {
      await this.checkQueueHealth();
    }, 30000);

    // Generate daily summary
    setInterval(() => {
      this.generateDailySummary();
    }, 24 * 60 * 60 * 1000); // Once per day

    console.log('[QUEUE MONITOR] Queue monitoring started');
  }

  async checkQueueHealth() {
    try {
      const health = await queueHealthMonitor.performHealthCheck();
      const alerts = this.analyzeHealth(health);

      if (alerts.length > 0) {
        console.warn('[QUEUE MONITOR] Health alerts:', alerts);
        this.recordAlerts(alerts);
      }

      this.lastMetrics = health;
    } catch (error) {
      console.error('[QUEUE MONITOR] Failed to check queue health:', error);
    }
  }

  analyzeHealth(health) {
    const alerts = [];

    if (health.connection !== 'ready') {
      alerts.push({
        type: 'CONNECTION_ISSUE',
        severity: 'CRITICAL',
        message: `Redis connection status: ${health.connection}`,
        timestamp: new Date().toISOString()
      });
    }

    for (const [queueName, stats] of Object.entries(health.queues)) {
      // Check waiting jobs
      if (stats.waiting > this.alertThresholds.waitingJobs) {
        alerts.push({
          type: 'HIGH_QUEUE_BACKLOG',
          severity: 'WARNING',
          queue: queueName,
          message: `${stats.waiting} jobs waiting in ${queueName} queue`,
          timestamp: new Date().toISOString()
        });
      }

      // Check failed jobs
      if (stats.failed > this.alertThresholds.failedJobs) {
        alerts.push({
          type: 'HIGH_FAILURE_RATE',
          severity: 'WARNING',
          queue: queueName,
          message: `${stats.failed} failed jobs in ${queueName} queue`,
          timestamp: new Date().toISOString()
        });
      }

      // Check if queue is paused
      if (stats.isPaused) {
        alerts.push({
          type: 'QUEUE_PAUSED',
          severity: 'WARNING',
          queue: queueName,
          message: `Queue ${queueName} is paused`,
          timestamp: new Date().toISOString()
        });
      }
    }

    return alerts;
  }

  recordAlerts(alerts) {
    this.alertHistory.push(...alerts);
    
    // Keep only last 100 alerts
    if (this.alertHistory.length > 100) {
      this.alertHistory = this.alertHistory.slice(-100);
    }

    // For critical alerts, you could integrate with external monitoring
    const criticalAlerts = alerts.filter(alert => alert.severity === 'CRITICAL');
    if (criticalAlerts.length > 0) {
      this.handleCriticalAlerts(criticalAlerts);
    }
  }

  handleCriticalAlerts(criticalAlerts) {
    // Here you could integrate with:
    // - Slack notifications
    // - Email alerts
    // - PagerDuty
    // - Custom webhook notifications
    
    console.error('[QUEUE MONITOR] CRITICAL ALERTS DETECTED:', criticalAlerts);
    
    // Example: Log to error tracking service
    // errorTrackingService.captureException(new Error('Critical queue alerts'), {
    //   extra: { alerts: criticalAlerts }
    // });
  }

  generateDailySummary() {
    if (!this.lastMetrics) return;

    const summary = {
      date: new Date().toISOString().split('T')[0],
      totalJobsProcessed: 0,
      totalJobsFailed: 0,
      averageProcessingTime: 0,
      alertCount: this.alertHistory.length,
      queues: {}
    };

    // Calculate summary statistics
    for (const [queueName, stats] of Object.entries(this.lastMetrics.queues)) {
      summary.totalJobsProcessed += stats.completed;
      summary.totalJobsFailed += stats.failed;
      
      summary.queues[queueName] = {
        completed: stats.completed,
        failed: stats.failed,
        successRate: stats.completed / (stats.completed + stats.failed) * 100,
        currentBacklog: stats.waiting
      };
    }

    console.log('[QUEUE MONITOR] Daily Summary:', JSON.stringify(summary, null, 2));
    
    // Clear old alerts after summary
    this.alertHistory = [];
    
    return summary;
  }

  // API methods for external monitoring
  getHealthStatus() {
    return {
      lastCheck: this.lastMetrics?.timestamp,
      status: this.lastMetrics?.connection || 'unknown',
      alerts: this.alertHistory.slice(-10), // Last 10 alerts
      queues: this.lastMetrics?.queues || {}
    };
  }

  getMetrics() {
    return queueHealthMonitor.getAllMetrics();
  }

  async getDetailedQueueInfo(queueName) {
    try {
      const health = await queueHealthMonitor.performHealthCheck();
      return health.queues[queueName] || null;
    } catch (error) {
      console.error(`[QUEUE MONITOR] Failed to get ${queueName} info:`, error);
      return null;
    }
  }

  // Maintenance operations
  async cleanupCompletedJobs(queueName, keepLast = 50) {
    try {
      // This would need to be implemented with actual queue instances
      console.log(`[QUEUE MONITOR] Cleaning up completed jobs in ${queueName}, keeping last ${keepLast}`);
      // Implementation would call queue.clean('completed', 0, keepLast)
    } catch (error) {
      console.error(`[QUEUE MONITOR] Failed to cleanup ${queueName}:`, error);
    }
  }

  async retryFailedJobs(queueName, maxAge = 24 * 60 * 60 * 1000) {
    try {
      console.log(`[QUEUE MONITOR] Retrying failed jobs in ${queueName} newer than ${maxAge}ms`);
      // Implementation would get failed jobs and retry them
    } catch (error) {
      console.error(`[QUEUE MONITOR] Failed to retry jobs in ${queueName}:`, error);
    }
  }
}

// Export singleton instance
export default new QueueMonitoringService();

// Export class for testing
export { QueueMonitoringService };