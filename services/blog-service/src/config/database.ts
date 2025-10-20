import { PrismaClient } from '../../prisma/generated/client';

// Global Prisma client instance
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

// Database configuration
export const databaseConfig = {
  url: process.env.DATABASE_URL,
  poolSize: parseInt(process.env.DB_POOL_SIZE || '10'),
  connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '60000'),
  queryTimeout: parseInt(process.env.DB_QUERY_TIMEOUT || '30000'),
  logLevel: process.env.NODE_ENV === 'development' ? 'query' : 'error',
};

// Create Prisma client with optimized configuration
const createPrismaClient = () => {
  return new PrismaClient({
    datasources: {
      db: {
        url: databaseConfig.url
      }
    },
    log: [
      {
        emit: 'event',
        level: 'query',
      },
      {
        emit: 'event',
        level: 'error',
      },
      {
        emit: 'event',
        level: 'info',
      },
      {
        emit: 'event',
        level: 'warn',
      },
    ],
    errorFormat: 'pretty'
  });
};

// Singleton pattern for Prisma client
export const prisma = global.__prisma || createPrismaClient();

// Log queries in development
if (process.env.NODE_ENV === 'development') {
  prisma.$on('query', (e) => {
    console.log('Query: ' + e.query);
    console.log('Duration: ' + e.duration + 'ms');
    console.log('---');
  });
}

// Log errors
prisma.$on('error', (e) => {
  console.error('Database Error:', e);
});

// Prevent multiple instances in development
if (process.env.NODE_ENV === 'development') {
  global.__prisma = prisma;
}

// Database connection health check
export const checkDatabaseConnection = async (): Promise<boolean> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
};

// Graceful disconnect
export const disconnectDatabase = async (): Promise<void> => {
  try {
    await prisma.$disconnect();
    console.log('Database disconnected successfully');
  } catch (error) {
    console.error('Error disconnecting from database:', error);
  }
};

// Database metrics for monitoring
export const getDatabaseMetrics = async () => {
  try {
    const metrics = await prisma.$metrics.json();
    return metrics;
  } catch (error) {
    console.error('Failed to get database metrics:', error);
    return null;
  }
};

// Transaction helper
export const withTransaction = async <T>(
  callback: (tx: PrismaClient) => Promise<T>
): Promise<T> => {
  return await prisma.$transaction(callback, {
    maxWait: 5000, // 5 seconds
    timeout: 10000, // 10 seconds
  });
};

// Clean up on process exit
process.on('beforeExit', async () => {
  await disconnectDatabase();
});

export default prisma;