import todoRoutes from './todo.js';
import { registerOverviewRoutes } from './handlers/overview.js';
import { registerAdvancedRoutes } from './handlers/advancedRoutes.js';

// IMPORTANT: All analytics queries exclude candidates with riskStatus: "UNKNOWN" 
// to ensure data quality and accurate metrics. Only candidates with confirmed 
// risk assessments (LOW, MEDIUM, HIGH) are included in analytics.

async function analyticsRoutes(fastify, options) {
  // Register overview routes (main dashboard endpoints)
  registerOverviewRoutes(fastify);
  
  // Register advanced time-dependent analytics routes
  registerAdvancedRoutes(fastify);

  // Register TODO routes with /overview/todo prefix
  await fastify.register(todoRoutes, { prefix: '/overview/todo' });
}

export default analyticsRoutes;
