# Configuration Module

## Overview

Centralized and validated environment configuration for the HireFlow backend application. This module provides type-safe access to all environment variables with automatic validation at startup.

## Benefits

✅ **Early Error Detection** - Configuration errors are caught at startup, not at runtime  
✅ **Type Safety** - Organized config object with proper types  
✅ **Self-Documenting** - Schema serves as documentation for required variables  
✅ **Better DX** - IDE autocomplete for all config values  
✅ **Validation** - Zod schema ensures all required variables are present and valid

## Usage

### Basic Usage

```javascript
import { config } from './config/env.config.js';

// Access configuration values
const port = config.app.port;
const jwtSecret = config.auth.jwtSecret;
const redisHost = config.redis.host;
```

### Check if Services are Configured

```javascript
import { isConfigured } from './config/env.config.js';

if (isConfigured.openai()) {
  // OpenAI is configured, use it
}

if (isConfigured.telephony()) {
  // Telephony service is configured
}
```

### Using Constants

```javascript
import { JOB_TYPES, HTTP_STATUS } from './config/constants.js';

// Type-safe constants
const jobType = JOB_TYPES.SCREENING;
const statusCode = HTTP_STATUS.OK;
```

## Configuration Structure

```javascript
config = {
  app: {
    env,              // 'development' | 'production' | 'test'
    port,             // number
    host,             // string
    frontendUrl,      // string | undefined
    isProduction,     // boolean
    isDevelopment,    // boolean
    isTest,           // boolean
  },
  database: {
    url,              // string (required)
  },
  auth: {
    jwtSecret,        // string (required)
  },
  redis: {
    host,             // string (required)
    port,             // number
    password,         // string | undefined
    url,              // string | undefined
    tls,              // boolean
    cluster,          // boolean
  },
  // ... and more organized sections
}
```

## Migration Guide

### Before (Old Way)
```javascript
const port = process.env.PORT || 4000;
const jwtSecret = process.env.JWT_SECRET;
const redisHost = process.env.REDIS_HOST;
```

### After (New Way)
```javascript
import { config } from './config/env.config.js';

const port = config.app.port;
const jwtSecret = config.auth.jwtSecret;
const redisHost = config.redis.host;
```

## Environment Variables

See `.env` file for all supported variables. Key requirements:

### Required Variables
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - At least 32 characters
- `REDIS_HOST` - Redis server hostname

### Optional but Recommended
- `OPENAI_API_KEY` - For AI features
- `ELEVENLABS_API_KEY` - For telephony features
- `STRIPE_SECRET_KEY` - For payments
- `SENTRY_DSN` - For error tracking

## Error Handling

If required environment variables are missing or invalid, the application will fail to start with a clear error message:

```
❌ Environment validation failed:
  - DATABASE_URL: Required
  - JWT_SECRET: String must contain at least 32 character(s)
  - REDIS_HOST: Required
```

## Adding New Configuration

1. Add to `.env` file:
```bash
NEW_SERVICE_API_KEY=your_key_here
```

2. Add to schema in `config/env.config.js`:
```javascript
const envSchema = z.object({
  // ... existing fields
  NEW_SERVICE_API_KEY: z.string().optional(),
});
```

3. Add to config object:
```javascript
export const config = {
  // ... existing sections
  services: {
    newService: {
      apiKey: env.NEW_SERVICE_API_KEY,
    },
  },
};
```

4. Use in your code:
```javascript
import { config } from './config/env.config.js';
const apiKey = config.services.newService.apiKey;
```

## Files

- `config/env.config.js` - Main configuration with validation
- `config/constants.js` - Application constants (not environment-specific)
- `config/README.md` - This file

## Status

✅ **Phase 1 Complete** - Configuration module created and tested  
✅ **Server Integration** - Main server.js updated to use config  
⏳ **Optional Migration** - Gradually migrate other files to use config (non-breaking)

## Next Steps

The configuration module is now available for use throughout the application. Migration is **optional** and **non-breaking**. Both approaches work:

```javascript
// Old way (still works)
const key = process.env.ELEVENLABS_API_KEY;

// New way (recommended)
const key = config.telephony.apiKey;
```

Migrate files to use `config` when modifying them, but there's no rush - the old way continues to work.
