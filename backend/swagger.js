const swaggerUiOptions = {
  routePrefix: '/documentation',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: true,
    persistAuthorization: true
  },
  uiHooks: {
    onRequest: function (request, reply, next) { next() },
    preHandler: function (request, reply, next) { next() }
  },
  staticCSP: true,
  transformStaticCSP: (header) => header,
  transformSpecification: (swaggerObject, request, reply) => {
    // Add security requirement to all endpoints that need authentication
    swaggerObject.paths = Object.entries(swaggerObject.paths).reduce((acc, [path, methods]) => {
      acc[path] = Object.entries(methods).reduce((methodAcc, [method, config]) => {
        // Check if the route has authentication - exclude public routes and login/register
        const isPublicRoute = path.includes('/api/public') ||
          path.includes('/api/auth/login') ||
          path.includes('/api/auth/create-user') ||
          path.includes('/api/auth/register') ||
          path.includes('/webhooks') ||
          path.includes('/documentation');

        if (!isPublicRoute) {
          methodAcc[method] = {
            ...config,
            security: [{ bearerAuth: [] }]
          };
        } else {
          methodAcc[method] = config;
        }
        return methodAcc;
      }, {});
      return acc;
    }, {});
    return swaggerObject;
  },
  transformSpecificationClone: true,
}

const swaggerOptions = {
  swagger: {
    info: {
      title: 'hireflow.example.com API',
      description: `
# hireflow.example.com API Documentation

This is the comprehensive API documentation for the hireflow.example.com platform.

## Authentication
Most endpoints require authentication using a Bearer token. To authenticate:
1. Click the "Authorize" button below
2. Enter your JWT token in the format: \`Bearer your-jwt-token-here\`
3. The token will be automatically applied to all authenticated endpoints

## API Categories
- **Authentication**: User registration, login, and session management
- **Organizations**: Organization and membership management
- **Jobs**: Job posting and management
- **Candidates**: Candidate management and assessment
- **Templates**: Document and email templates
- **Assessments**: Codex assessment integration
- **AI Services**: AI-powered features and analysis

## Rate Limiting
API requests are rate-limited to ensure fair usage and platform stability.

For support, please contact the development team.
      `,
      version: '2.0.0',
      contact: {
        name: 'hireflow.example.com Development Team',
        email: 'dev@hireflow.example.com'
      },
      license: {
        name: 'Proprietary',
        url: 'https://hireflow.example.com/terms'
      }
    },
    externalDocs: {
      url: 'https://hireflow.example.com',
      description: 'Complete Documentation'
    },
    host: process.env.NODE_ENV === 'production' ? process.env.DEPLOYED_HOST : `${process.env.HOST}:${process.env.PORT}`,
    schemes: process.env.NODE_ENV === 'production' ? ['https'] : ['http'],
    consumes: ['application/json', 'multipart/form-data'],
    produces: ['application/json'],
    tags: [
      { name: 'auth', description: 'Authentication operations - login, registration, token management' },
      { name: 'user', description: 'User profile management and user-related operations' },
      { name: 'current-organization', description: 'Current organization context and settings' },
      { name: 'jobs', description: 'Job posting, management, and job-related operations' },
      { name: 'templates', description: 'Email and document template management' },
      { name: 'organizations', description: 'Organization creation, management, and settings' },
      { name: 'members', description: 'Organization member management and invitations' },
      { name: 'candidates', description: 'Candidate management, profiles, and candidate operations' },
      { name: 'admin', description: 'Administrative operations and system management' },
      { name: 'admin-organizations', description: 'Administrative organization management' },
      { name: 'admin-users', description: 'Administrative user management' },
      { name: 'coupons', description: 'Coupon and discount code management' },
      { name: 'ai', description: 'AI-powered features, job descriptions, and intelligent analysis' },
      { name: 'common', description: 'Common utilities, file uploads, and shared operations' },
      { name: 'candidates-screening', description: 'Candidate screening workflow and conversation management' },
      { name: 'candidates-assessment', description: 'Candidate assessment workflow and evaluation' },
      { name: 'codex-assessments', description: 'Codex integration for technical assessments' },
      { name: 'questions', description: 'Assessment questions and question bank management' },
      { name: 'public', description: 'Public endpoints accessible without authentication' },
      { name: 'integrations', description: 'Third-party integrations and external service connections' },
      { name: 'xframe', description: 'Cross-frame communication and embedded content' },
      { name: 'testing', description: 'Testing utilities and dummy data endpoints' },
      { name: 'sse', description: 'Server-sent events for real-time updates' },
      { name: 'webhooks', description: 'Webhook endpoints for external service notifications' }
    ],
    securityDefinitions: {
      bearerAuth: {
        type: 'apiKey',
        name: 'Authorization',
        in: 'header',
        description: 'Enter your JWT token in the format: Bearer your-jwt-token-here'
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  }
}

export { swaggerOptions, swaggerUiOptions }