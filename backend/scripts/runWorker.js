import '../instrument.js';
import prisma from './prisma.js';
import { closeAllConnections } from '../lib/redis/connectionManager.js';
import { initializeWorker } from './bullQueueService.js';
import { startEmailWorker } from './emailWorker.js';
import os from 'os';

const ALL_WORKER_QUEUES = [
  'resume',
  'screening',
  'assessment',
  'call-initiation',
  'interview-transcript',
  'bulk-actions',
  'analytics-rollup',
];

// Simple system analyzer for auto-scaling
function analyzeSystem() {
    const cpuCores = os.cpus().length;
    const totalMemoryGB = Math.round(os.totalmem() / 1024 / 1024 / 1024);
    const freeMemoryGB = Math.round(os.freemem() / 1024 / 1024 / 1024);
    
    // Simple server classification
    let workerProcesses = 1;
    let concurrency = 2;
    
    if (cpuCores >= 16) {
        workerProcesses = Math.min(8, Math.floor(cpuCores / 2));
        concurrency = 8;
    } else if (cpuCores >= 8) {
        workerProcesses = Math.min(4, Math.floor(cpuCores / 2));
        concurrency = 6;
    } else if (cpuCores >= 4) {
        workerProcesses = 2;
        concurrency = 4;
    } else {
        workerProcesses = 1;
        concurrency = Math.max(2, cpuCores);
    }
    
    // Memory check - reduce if low memory
    if (totalMemoryGB < 4) {
        workerProcesses = 1;
        concurrency = 2;
    } else if (totalMemoryGB < 8) {
        workerProcesses = Math.min(workerProcesses, 2);
        concurrency = Math.min(concurrency, 4);
    }
    
    return {
        cpuCores,
        totalMemoryGB,
        freeMemoryGB,
        workerProcesses,
        concurrency,
        totalCapacity: workerProcesses * concurrency
    };
}

// Simple auto-scaling worker initialization (single process)
function initializeAutoScalingWorkers() {
    const config = analyzeSystem();
    
    console.log('🚀 HIREFLOW WORKER AUTO-SCALING');
    console.log('==============================');
    console.log(`🖥️  System: ${config.cpuCores} cores, ${config.totalMemoryGB}GB RAM, ${config.freeMemoryGB}GB free`);
    console.log(`⚡ Config: Single process × ${config.concurrency} concurrency = ${config.concurrency} total capacity`);
    
    // Set environment variables for BullMQ optimization if not already defined
    if (!process.env.WORKER_CONCURRENCY) {
      process.env.WORKER_CONCURRENCY = config.concurrency.toString();
    }
    
    console.log(`🎯 Worker process initializing with concurrency ${config.concurrency}...`);
    return true;
}

function normalizeQueueKey(queue) {
  switch (queue) {
    case 'resume-processing':
      return 'resume';
    case 'candidate-screening':
      return 'screening';
    case 'assessment-completion':
      return 'assessment';
    case 'interview-transcript-processing':
      return 'interview-transcript';
    default:
      return queue;
  }
}

function parseWorkerQueues() {
  const raw = (process.env.WORKER_QUEUES || 'all').trim();
  if (!raw || raw.toLowerCase() === 'all') return [...ALL_WORKER_QUEUES];
  return raw
    .split(',')
    .map((q) => normalizeQueueKey(q.trim()))
    .filter(Boolean);
}

function isAllQueuesMode(selectedQueues) {
  return selectedQueues.length === ALL_WORKER_QUEUES.length
    && ALL_WORKER_QUEUES.every((queue) => selectedQueues.includes(queue));
}


// Initialize auto-scaling workers
const shouldStartWorkers = initializeAutoScalingWorkers();

let workers = null;
let emailWorker = null;
if (shouldStartWorkers) {
    const selectedQueues = parseWorkerQueues();
    const allQueuesMode = isAllQueuesMode(selectedQueues);

    console.log(`Starting workers for queues: ${allQueuesMode ? 'all' : selectedQueues.join(', ')}`);
    if (allQueuesMode) {
      console.log(`  → ${ALL_WORKER_QUEUES.join(', ')}`);
    }

    workers = initializeWorker(prisma, { queues: selectedQueues });

    const startedWorkers = Object.entries(workers)
      .filter(([, worker]) => Boolean(worker))
      .map(([name]) => name);
    console.log(`Active BullMQ workers: ${startedWorkers.length > 0 ? startedWorkers.join(', ') : 'none'}`);

    // Start the email worker when running all queues, or when explicitly enabled.
    const emailWorkerEnabled = process.env.ENABLE_EMAIL_WORKER === 'true'
      || (allQueuesMode && process.env.ENABLE_EMAIL_WORKER !== 'false');
    if (emailWorkerEnabled) {
      console.log('📧 Starting email queue worker...');
      emailWorker = startEmailWorker({ registerShutdownHandlers: false });
    }
}

// Add checks for successful worker start
if (workers) {
  const workerList = Object.values(workers).filter(Boolean);
  if (workerList.length > 0) {
    console.log('Workers started successfully and event listeners are attached.');
    let readyTimeout = setTimeout(() => {
      console.error('Workers did not emit any ready/active event within 10 seconds. Please check your queue and Redis connection.');
    }, 10000);

    workerList.forEach((worker) => {
      worker.on('active', () => {
        clearTimeout(readyTimeout);
        console.log('A worker is active and ready to process jobs.');
      });

      worker.on('error', (err) => {
        clearTimeout(readyTimeout);
        console.error('Worker encountered an error on startup:', err);
      });
    });
  } else {
    console.error('No workers were started (check WORKER_QUEUES configuration).');
  }
} else {
  console.error('Workers failed to start.');
}

// Enhanced graceful shutdown function for workers
async function gracefulWorkerShutdown(signal) {
  console.log(`[WORKER ${signal}] Received ${signal} signal, starting graceful shutdown...`);
  
  const shutdownTimeout = 30000; // 30 seconds timeout for workers (longer than main server)
  const startTime = Date.now();
  
  try {
    // Set a timeout to force exit if graceful shutdown takes too long
    const forceExitTimer = setTimeout(() => {
      console.error(`[WORKER ${signal}] Graceful shutdown timeout exceeded, forcing exit`);
      process.exit(1);
    }, shutdownTimeout);
    
    console.log(`[WORKER ${signal}] Step 1: Closing workers...`);
    // Close all workers gracefully
    const workerList = Object.values(workers || {}).filter(Boolean);
    for (const worker of workerList) {
      console.log(`[WORKER ${signal}] Closing worker ${worker.name}...`);
      await worker.close();
    }
    
    if (emailWorker) {
      console.log(`[WORKER ${signal}] Closing email worker...`);
      await emailWorker.close();
    }
    
    console.log(`[WORKER ${signal}] Step 2: Disconnecting from database...`);
    // Disconnect Prisma
    await prisma.$disconnect();
    console.log(`[WORKER ${signal}] Database disconnected`);
    
    console.log(`[WORKER ${signal}] Step 3: Closing all Redis connections...`);
    // Close all Redis connections from connection manager
    try {
      await closeAllConnections();
      console.log(`[WORKER ${signal}] All Redis connections closed`);
    } catch (redisError) {
      console.error(`[WORKER ${signal}] Redis cleanup error:`, redisError.message);
    }
    
    // Clear the force exit timer since we completed gracefully
    clearTimeout(forceExitTimer);
    
    const shutdownTime = Date.now() - startTime;
    console.log(`[WORKER ${signal}] Graceful shutdown completed in ${shutdownTime}ms`);
    
    // Exit successfully
    process.exit(0);
    
  } catch (error) {
    console.error(`[WORKER ${signal}] Error during graceful shutdown:`, error);
    
    // Log final memory state for debugging
    try {
      const memUsage = process.memoryUsage();
      console.error(`[WORKER ${signal}] Final memory state:`, {
        heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`,
        heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`,
        rss: `${Math.round(memUsage.rss / 1024 / 1024)}MB`
      });
    } catch (memError) {
      // Ignore memory logging errors during shutdown
    }
    
    // Exit with error code
    process.exit(1);
  }
}

// Handle process termination with enhanced graceful shutdown
process.on('SIGTERM', () => gracefulWorkerShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulWorkerShutdown('SIGINT'));
