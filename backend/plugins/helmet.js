import helmet from '@fastify/helmet';

/**
 * Helmet Security Plugin
 * Adds essential security headers automatically
 * 
 * Security headers added:
 * - Content-Security-Policy: Prevents XSS attacks
 * - X-Frame-Options: Prevents clickjacking  
 * - X-Content-Type-Options: Prevents MIME sniffing
 * - Referrer-Policy: Controls referrer information
 * - HSTS: Forces HTTPS connections
 * - X-DNS-Prefetch-Control: Controls DNS prefetching
 */

async function helmetPlugin(fastify, options) {
  await fastify.register(helmet, {
    // Content Security Policy - adjust based on your frontend needs
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        imgSrc: ["'self'", "data:", "https:", "blob:"],
        fontSrc: ["'self'", "https:", "data:"],
        connectSrc: ["'self'", "https:"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'self'"]
      }
    },

    // HTTP Strict Transport Security
    hsts: {
      maxAge: 31536000, // 1 year
      includeSubDomains: true,
      preload: true
    },

    // Hide X-Powered-By header
    hidePoweredBy: true,

    // Referrer Policy
    referrerPolicy: {
      policy: "strict-origin-when-cross-origin"
    },

    // X-Frame-Options  
    frameguard: {
      action: 'deny'
    },

    // X-Content-Type-Options
    noSniff: true,

    // X-XSS-Protection (for older browsers)
    xssFilter: true,

    // DNS prefetch control
    dnsPrefetchControl: {
      allow: false
    }
  });

  fastify.log.info('✅ Security headers configured with Helmet');
}

export default helmetPlugin;