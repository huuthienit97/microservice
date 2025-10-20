import { PrismaClient } from '@prisma/client';

// Singleton Prisma Client for Challenge Service
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  errorFormat: 'pretty',
}) as any;

// Database connection handler
export const connectChallengeDatabase = async (): Promise<void> => {
  try {
    await prisma.$connect();
    console.log('✅ Challenge Database connected successfully');
  } catch (error) {
    console.error('❌ Challenge Database connection failed:', error);
    process.exit(1);
  }
};

// Graceful shutdown
export const disconnectChallengeDatabase = async (): Promise<void> => {
  await prisma.$disconnect();
  console.log('🔌 Challenge Database disconnected');
};

// Health check
export const checkChallengeDatabaseHealth = async (): Promise<boolean> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Challenge Database health check failed:', error);
    return false;
  }
};

export default prisma;
