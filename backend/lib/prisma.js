/**
 * Prisma Client Singleton with Connection Pooling
 * Based on Prisma official best practices for Node.js applications
 * https://www.prisma.io/docs/guides/database/troubleshooting-orm/help-articles/nextjs-prisma-client-dev-practices
 */

import { PrismaPg } from '@prisma/adapter-pg';
import { createRequire } from 'node:module';
import pg from 'pg';

const { Pool } = pg;
const require = createRequire(import.meta.url);
const { PrismaClient } = require('../generated/prisma/index.js');

function createAdapter() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }

  const max = parseInt(process.env.DATABASE_CONNECTION_LIMIT || '10', 10);
  const url = new URL(connectionString);
  const sslMode = url.searchParams.get('sslmode');
  url.searchParams.delete('sslmode');

  const pool = new Pool({
    connectionString: url.toString(),
    max,
    ssl: sslMode && sslMode !== 'disable' ? { rejectUnauthorized: false } : undefined,
  });

  return new PrismaPg(pool);
}

const prismaClientSingleton = () => {
  return new PrismaClient({
    adapter: createAdapter(),
    log: process.env.NODE_ENV === 'development'
      ? [
          { emit: 'event', level: 'query' },
          { emit: 'event', level: 'error' },
          { emit: 'event', level: 'info' },
          { emit: 'event', level: 'warn' },
        ]
      : [
          { emit: 'event', level: 'error' },
        ],
  });
};

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma;
