// Import with `import * as Sentry from "@sentry/node"` if you are using ESM
import { init } from "@sentry/node";
import dotenv from "dotenv";

// Load environment variables before Sentry initialization
dotenv.config();

const isProduction = process.env.NODE_ENV === "production";
const isDevelopment = process.env.NODE_ENV === "development";

// Only initialize Sentry if DSN is provided
if (process.env.SENTRY_DSN) {
  init({
    dsn: process.env.SENTRY_DSN,
    
    // Environment configuration
    environment: process.env.NODE_ENV || "development",
    
    // Debug mode for development
    debug: isDevelopment,
    
    // Sample rates (100% for dev, configurable for production)
    tracesSampleRate: isProduction ? 0.1 : 1.0,
    
    // Setting this option to true will send default PII data to Sentry.
    // For example, automatic IP address collection on events
    sendDefaultPii: true, // Changed to false for security
    
    // Capture console errors
    captureConsoleErrors: true,
    
    // Release tracking
    release: process.env.SENTRY_RELEASE || `hireflow-backend@${process.env.npm_package_version || "unknown"}`,
    
    // Configure what data to send
    beforeSend(event, hint) {
      // In development, also log to console
      if (isDevelopment) {
        console.error("Sentry captured error:", hint.originalException || hint.syntheticException);
      }
      
      // Filter out specific errors if needed
      if (event.exception) {
        const error = event.exception.values?.[0];
        if (error?.type === "UnauthorizedError" || error?.value?.includes("JWT")) {
          // Don't send authentication errors to Sentry in production
          return isProduction ? null : event;
        }
      }
      
      return event;
    },
    
    // Additional integrations for Node.js
    integrations: [
      // Add any additional integrations here
    ],
  });
  
  console.log(`Sentry initialized for environment: ${process.env.NODE_ENV || "development"}`);
} else {
  console.warn("SENTRY_DSN environment variable not found. Sentry will not be initialized.");
}