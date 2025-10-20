// Database Configuration and Prisma Client Setup
import { PrismaClient } from '../../prisma/generated/client';
import config from './index';

class DatabaseService {
  private static instance: DatabaseService;
  private prisma: PrismaClient;

  private constructor() {
    this.prisma = new PrismaClient({
      datasources: {
        db: {
          url: config.DATABASE_URL,
        },
      },
      log: config.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
      errorFormat: 'pretty',
    });

    // Connection event handlers
    this.setupEventHandlers();
  }

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  public getClient(): PrismaClient {
    return this.prisma;
  }

  private setupEventHandlers(): void {
    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      console.log('📦 Disconnecting from database...');
      await this.disconnect();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      console.log('📦 Disconnecting from database...');
      await this.disconnect();
      process.exit(0);
    });
  }

  public async connect(): Promise<void> {
    try {
      await this.prisma.$connect();
      console.log('🗄️ Database connected successfully');
    } catch (error) {
      console.error('❌ Database connection failed:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await this.prisma.$disconnect();
      console.log('📦 Database disconnected successfully');
    } catch (error) {
      console.error('❌ Database disconnection failed:', error);
      throw error;
    }
  }

  public async healthCheck(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      console.error('❌ Database health check failed:', error);
      return false;
    }
  }

  // Database utility methods
  public async getStats(): Promise<{
    nftsCount: number;
    collectionsCount: number;
    transactionsCount: number;
    activeListingsCount: number;
  }> {
    try {
      const [nftsCount, collectionsCount, transactionsCount, activeListingsCount] = await Promise.all([
        this.prisma.nft.count(),
        this.prisma.collection.count(),
        this.prisma.transaction.count(),
        this.prisma.marketplaceListing.count({
          where: { status: 'active' }
        })
      ]);

      return {
        nftsCount,
        collectionsCount,
        transactionsCount,
        activeListingsCount
      };
    } catch (error) {
      console.error('❌ Failed to get database stats:', error);
      throw error;
    }
  }

  // Clean up old data (optional maintenance)
  public async cleanup(): Promise<void> {
    try {
      // Clean up old analytics data (older than 90 days)
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

      await this.prisma.analytics.deleteMany({
        where: {
          createdAt: {
            lt: ninetyDaysAgo
          },
          periodType: 'daily'
        }
      });

      // Clean up old activities (older than 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      await this.prisma.activity.deleteMany({
        where: {
          createdAt: {
            lt: thirtyDaysAgo
          }
        }
      });

      console.log('🧹 Database cleanup completed');
    } catch (error) {
      console.error('❌ Database cleanup failed:', error);
      throw error;
    }
  }
}

// Export singleton instance
const databaseService = DatabaseService.getInstance();
export default databaseService;

// Export Prisma client for direct use
export const prisma = databaseService.getClient();

// Export types
export type { PrismaClient } from '../../prisma/generated/client';
export * from '../../prisma/generated/client';