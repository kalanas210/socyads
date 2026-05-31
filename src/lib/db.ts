/**
 * Prisma client singleton. Reuses one instance across hot reloads in dev to
 * avoid exhausting the connection pool.
 */
import { PrismaClient } from '@prisma/client';
import { env, isProd } from './env';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: isProd ? ['error'] : ['error', 'warn'],
    datasources: { db: { url: env.DATABASE_URL } },
  });

if (!isProd) globalForPrisma.prisma = db;

export type { Prisma } from '@prisma/client';
