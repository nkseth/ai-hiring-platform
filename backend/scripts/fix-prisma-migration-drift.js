#!/usr/bin/env node
/**
 * Fix Prisma migration drift WITHOUT resetting the database.
 *
 * Problem: Prisma Migrate says the database has a migration that the local
 * prisma/migrations directory does not contain:
 *   20260323000000_standardize_canceled_to_cancelled
 *
 * This script reconciles the _prisma_migrations table manually so you can
 * run `npx prisma migrate dev` again without being asked to reset.
 *
 * IMPORTANT:
 *   - This only edits the _prisma_migrations bookkeeping table.
 *     It does NOT drop tables, columns, or user data.
 *   - You should still back up your database before running the fix on
 *     production, because removing a migration record can confuse later
 *     migrations if the schema changes from that migration are still
 *     required by your current schema.prisma.
 *   - Default mode is DRY-RUN (--info). Pass --execute to actually change
 *     anything.
 *
 * Usage:
 *   # Inspect only (safe, default)
 *   node scripts/fix-prisma-migration-drift.js
 *   node scripts/fix-prisma-migration-drift.js --info
 *
 *   # Delete the orphan migration row from the MAIN database
 *   node scripts/fix-prisma-migration-drift.js --execute --target=main --yes
 *
 *   # Delete the orphan migration row from the SHADOW database
 *   node scripts/fix-prisma-migration-drift.js --execute --target=shadow --yes
 *
 *   # Mark the row as rolled back instead of deleting it
 *   node scripts/fix-prisma-migration-drift.js --mark-rolled-back --target=main --yes
 */

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { createRequire } from 'node:module';
import { readdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import pg from 'pg';

const { Pool } = pg;

const require = createRequire(import.meta.url);
const { PrismaClient } = require('../generated/prisma/index.js');

const __dirname = dirname(fileURLToPath(import.meta.url));

const ORPHAN_MIGRATION = '20260323000000_standardize_canceled_to_cancelled';
const MIGRATIONS_DIR = resolve(__dirname, '../prisma/migrations');

function parseArgs() {
  const args = process.argv.slice(2);
  const hasExecute = args.includes('--execute');
  const hasMarkRolledBack = args.includes('--mark-rolled-back');

  return {
    info: args.includes('--info') || (!hasExecute && !hasMarkRolledBack),
    execute: hasExecute,
    markRolledBack: hasMarkRolledBack,
    target: args.find(a => a.startsWith('--target='))?.split('=')[1]?.toLowerCase() || 'main',
    yes: args.includes('--yes'),
  };
}

function getDatabaseUrl(target) {
  if (target === 'shadow') {
    if (!process.env.SHADOW_DATABASE_URL) {
      throw new Error('SHADOW_DATABASE_URL is not set in the environment');
    }
    return process.env.SHADOW_DATABASE_URL;
  }
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set in the environment');
  }
  return process.env.DATABASE_URL;
}

function maskDatabaseUrl(url) {
  return url.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
}

async function getLocalMigrations() {
  const entries = await readdir(MIGRATIONS_DIR, { withFileTypes: true });
  return entries
    .filter(e => e.isDirectory() && /^\d{14}_/.test(e.name))
    .map(e => e.name)
    .sort();
}

async function getDbMigrations(prisma) {
  return prisma.$queryRaw`
    SELECT id,
           migration_name,
           checksum,
           started_at,
           finished_at,
           rolled_back_at,
           applied_steps_count
    FROM _prisma_migrations
    ORDER BY finished_at ASC NULLS FIRST, started_at ASC;
  `;
}

async function printDivergence(localMigrations, dbMigrations) {
  const dbMigrationNames = new Set(dbMigrations.map(m => m.migration_name));
  const localMigrationNames = new Set(localMigrations);

  const inDbNotLocal = [...dbMigrationNames]
    .filter(n => !localMigrationNames.has(n))
    .sort();
  const inLocalNotDb = [...localMigrationNames]
    .filter(n => !dbMigrationNames.has(n))
    .sort();

  console.log('--- Divergence report ---');
  if (inDbNotLocal.length) {
    console.log('Migrations recorded in the database but missing from prisma/migrations:');
    inDbNotLocal.forEach(n => {
      const marker = n === ORPHAN_MIGRATION ? '  <-- TARGET (will be removed/marked)' : '';
      console.log(`  - ${n}${marker}`);
    });
  } else {
    console.log('No database migrations are missing from the local directory.');
  }
  console.log('');

  if (inLocalNotDb.length) {
    console.log('Migrations present locally but not yet applied to the database:');
    inLocalNotDb.forEach(n => console.log(`  - ${n}`));
  } else {
    console.log('No local migrations are missing from the database.');
  }
  console.log('');

  return { inDbNotLocal, inLocalNotDb };
}

async function main() {
  const opts = parseArgs();
  const dbUrl = getDatabaseUrl(opts.target);

  console.log('===========================================================');
  console.log('Prisma migration drift fix tool');
  console.log('===========================================================');
  console.log(`Target:      ${opts.target}`);
  console.log(`Database:    ${maskDatabaseUrl(dbUrl)}`);
  console.log(`Operation:   ${opts.info ? 'DRY RUN / INFO' : opts.markRolledBack ? 'MARK ROLLED BACK' : 'DELETE ORPHAN ROW'}`);
  console.log(`Migration:   ${ORPHAN_MIGRATION}`);
  console.log('===========================================================');
  console.log('');

  if (!opts.info && !opts.yes) {
    console.error('ERROR: This operation mutates the _prisma_migrations table.');
    console.error('       Re-run with --yes to confirm, or use --info to preview.');
    process.exit(1);
  }

  const poolUrl = new URL(dbUrl);
  const sslMode = poolUrl.searchParams.get('sslmode');
  poolUrl.searchParams.delete('sslmode');
  const prisma = new PrismaClient({
    adapter: new PrismaPg(new Pool({
      connectionString: poolUrl.toString(),
      max: 2,
      ssl: sslMode && sslMode !== 'disable' ? { rejectUnauthorized: false } : undefined,
    })),
    log: ['error', 'warn'],
  });

  try {
    // Quick connectivity + table check
    const tableCheck = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = '_prisma_migrations'
      ) AS exists;
    `;
    if (!tableCheck[0]?.exists) {
      throw new Error("The _prisma_migrations table does not exist in the 'public' schema.");
    }

    const [localMigrations, dbMigrations] = await Promise.all([
      getLocalMigrations(),
      getDbMigrations(prisma),
    ]);

    console.log(`Local migrations:  ${localMigrations.length}`);
    console.log(`Database migrations: ${dbMigrations.length}`);
    console.log('');

    const { inDbNotLocal } = await printDivergence(localMigrations, dbMigrations);

    const orphan = dbMigrations.find(m => m.migration_name === ORPHAN_MIGRATION);
    if (!orphan) {
      console.log(`Migration "${ORPHAN_MIGRATION}" was not found in _prisma_migrations.`);
      console.log('Nothing to do.');
      return;
    }

    console.log('--- Orphan migration record ---');
    console.log(JSON.stringify(orphan, null, 2));
    console.log('');

    const otherOrphans = inDbNotLocal.filter(n => n !== ORPHAN_MIGRATION);
    if (otherOrphans.length) {
      console.warn('WARNING: There are other database migrations missing from the local directory.');
      console.warn('         This script will only address the one listed above.');
      console.warn('         You must handle these manually:');
      otherOrphans.forEach(n => console.warn(`           - ${n}`));
      console.log('');
    }

    if (opts.info) {
      console.log('DRY RUN: No changes were made.');
      console.log('');
      console.log('To delete the orphan row from the database, run:');
      console.log(`  node scripts/fix-prisma-migration-drift.js --execute --target=${opts.target} --yes`);
      console.log('');
      console.log('To mark it as rolled back instead, run:');
      console.log(`  node scripts/fix-prisma-migration-drift.js --mark-rolled-back --target=${opts.target} --yes`);
      console.log('');
      console.log('If you prefer NOT to touch the database, you can create an empty');
      console.log('local migration folder named after the missing migration:');
      console.log(`  mkdir -p prisma/migrations/${ORPHAN_MIGRATION}`);
      console.log(`  echo '-- no-op: migration was previously applied' > prisma/migrations/${ORPHAN_MIGRATION}/migration.sql`);
      return;
    }

    if (opts.markRolledBack) {
      console.log(`Marking "${ORPHAN_MIGRATION}" as rolled back in _prisma_migrations...`);
      const result = await prisma.$executeRaw`
        UPDATE _prisma_migrations
        SET rolled_back_at = NOW()
        WHERE migration_name = ${ORPHAN_MIGRATION}
          AND rolled_back_at IS NULL;
      `;
      console.log(`Rows updated: ${result}`);
    } else {
      console.log(`Deleting "${ORPHAN_MIGRATION}" from _prisma_migrations...`);
      const result = await prisma.$executeRaw`
        DELETE FROM _prisma_migrations
        WHERE migration_name = ${ORPHAN_MIGRATION};
      `;
      console.log(`Rows deleted: ${result}`);
    }

    const after = await getDbMigrations(prisma);
    const stillOrphaned = after.find(m => m.migration_name === ORPHAN_MIGRATION);

    if (opts.markRolledBack) {
      if (!stillOrphaned?.rolled_back_at) {
        console.error('ERROR: Migration record was not marked as rolled back.');
        process.exit(1);
      }
      console.log(`Confirmed: "${ORPHAN_MIGRATION}" is now marked as rolled back.`);
    } else {
      if (stillOrphaned) {
        console.error('ERROR: Migration record still exists after delete attempt.');
        process.exit(1);
      }
      console.log(`Confirmed: "${ORPHAN_MIGRATION}" has been removed from _prisma_migrations.`);
    }

    console.log('');
    console.log('--- Database migrations after fix ---');
    after.forEach(m => console.log(`  ${m.migration_name}`));
    console.log('');
    console.log('Next step: run `npx prisma migrate dev` again.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(err => {
  console.error('');
  console.error('ERROR:', err.message || err);
  process.exit(1);
});
