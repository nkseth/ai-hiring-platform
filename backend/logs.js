#!/usr/bin/env node

/**
 * Server Log Viewer and Crash Investigator
 * Use this to examine logs and crash reports on the server
 */

import fs from 'fs';
import path from 'path';

const LOG_FILE = '/tmp/hireflow-server.log';
const CRASH_REPORT_FILE = '/tmp/hireflow-crash-report.json';

function displayHelp() {
  console.log(`
HireFlow Server Log Viewer
========================

Usage: node logs.js [command]

Commands:
  logs, log              - Show recent server logs
  tail                   - Follow logs in real-time
  crash, crash-report    - Show latest crash report
  clear                  - Clear all logs
  help                   - Show this help

Examples:
  node logs.js logs      - Show last 50 lines of logs
  node logs.js tail      - Follow logs in real-time
  node logs.js crash     - Show crash report if available
  `);
}

function showLogs(lines = 50) {
  try {
    if (!fs.existsSync(LOG_FILE)) {
      console.log('No log file found. Server may not have started yet.');
      return;
    }

    const logContent = fs.readFileSync(LOG_FILE, 'utf8');
    const logLines = logContent.split('\n').filter(line => line.trim());
    
    console.log(`\n📋 Showing last ${Math.min(lines, logLines.length)} log entries:\n`);
    
    const recentLines = logLines.slice(-lines);
    recentLines.forEach(line => {
      // Color code log levels
      if (line.includes('[SERVER-ERR]') || line.includes('[CRASH]') || line.includes('[FATAL]')) {
        console.log(`🔴 ${line}`);
      } else if (line.includes('[RESTART]') || line.includes('[STARTUP-ERROR]')) {
        console.log(`🟡 ${line}`);
      } else if (line.includes('[STARTUP]') || line.includes('[SERVER-OUT]')) {
        console.log(`🟢 ${line}`);
      } else {
        console.log(`⚪ ${line}`);
      }
    });
    
    console.log(`\n📁 Full log file: ${LOG_FILE}`);
    
  } catch (error) {
    console.error('Error reading logs:', error.message);
  }
}

function tailLogs() {
  try {
    if (!fs.existsSync(LOG_FILE)) {
      console.log('No log file found. Waiting for logs...');
    }

    console.log('📡 Following server logs (Press Ctrl+C to stop)\n');

    let lastSize = 0;
    const checkInterval = 1000; // Check every second

    setInterval(() => {
      try {
        if (fs.existsSync(LOG_FILE)) {
          const stats = fs.statSync(LOG_FILE);
          if (stats.size > lastSize) {
            const stream = fs.createReadStream(LOG_FILE, {
              start: lastSize,
              end: stats.size
            });
            
            stream.on('data', (chunk) => {
              const lines = chunk.toString().split('\n').filter(line => line.trim());
              lines.forEach(line => {
                if (line.includes('[SERVER-ERR]') || line.includes('[CRASH]')) {
                  console.log(`🔴 ${line}`);
                } else if (line.includes('[RESTART]')) {
                  console.log(`🟡 ${line}`);
                } else if (line.includes('[SERVER-OUT]')) {
                  console.log(`🟢 ${line}`);
                } else {
                  console.log(`⚪ ${line}`);
                }
              });
            });

            lastSize = stats.size;
          }
        }
      } catch (error) {
        console.error('Error tailing logs:', error.message);
      }
    }, checkInterval);

  } catch (error) {
    console.error('Error setting up log tail:', error.message);
  }
}

function showCrashReport() {
  try {
    if (!fs.existsSync(CRASH_REPORT_FILE)) {
      console.log('No crash report found. Server may not have crashed or crash reporting is not enabled.');
      return;
    }

    const crashData = JSON.parse(fs.readFileSync(CRASH_REPORT_FILE, 'utf8'));
    
    console.log('\n💥 CRASH REPORT\n');
    console.log(`🕒 Time: ${crashData.timestamp}`);
    console.log(`🔄 Total Restarts: ${crashData.totalRestarts}`);
    console.log(`❌ Exit Code: ${crashData.lastExitCode}`);
    console.log(`📡 Signal: ${crashData.lastSignal || 'N/A'}`);
    console.log(`⏱️  Uptime: ${crashData.uptime} seconds`);
    console.log(`🟢 Node Version: ${crashData.nodeVersion}`);
    console.log(`💻 Platform: ${crashData.platform} ${crashData.arch}`);
    
    if (crashData.memory) {
      console.log('\n🧠 Memory Usage at Crash:');
      console.log(`   Heap Used: ${Math.round(crashData.memory.heapUsed / 1024 / 1024)} MB`);
      console.log(`   Heap Total: ${Math.round(crashData.memory.heapTotal / 1024 / 1024)} MB`);
      console.log(`   External: ${Math.round(crashData.memory.external / 1024 / 1024)} MB`);
      console.log(`   RSS: ${Math.round(crashData.memory.rss / 1024 / 1024)} MB`);
    }
    
    console.log(`\n📁 Log File: ${crashData.logFile}`);
    console.log(`📁 Crash Report: ${CRASH_REPORT_FILE}`);
    
  } catch (error) {
    console.error('Error reading crash report:', error.message);
  }
}

function clearLogs() {
  try {
    if (fs.existsSync(LOG_FILE)) {
      fs.unlinkSync(LOG_FILE);
      console.log('✅ Server logs cleared');
    }
    
    if (fs.existsSync(CRASH_REPORT_FILE)) {
      fs.unlinkSync(CRASH_REPORT_FILE);
      console.log('✅ Crash report cleared');
    }
    
    console.log('🧹 All logs cleared');
    
  } catch (error) {
    console.error('Error clearing logs:', error.message);
  }
}

// Parse command line arguments
const command = process.argv[2] || 'help';

switch (command.toLowerCase()) {
  case 'logs':
  case 'log':
    showLogs(50);
    break;
    
  case 'tail':
    tailLogs();
    break;
    
  case 'crash':
  case 'crash-report':
    showCrashReport();
    break;
    
  case 'clear':
    clearLogs();
    break;
    
  case 'help':
  default:
    displayHelp();
    break;
}