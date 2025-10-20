/**
 * Graceful Shutdown Template for Microservices
 * 
 * Copy this to your service's index.ts file
 * Replace the placeholders with your service-specific logic
 */

import { Server } from 'http';

/**
 * Setup graceful shutdown handlers
 * This ensures the service cleanly closes all connections when stopped
 */
export const setupGracefulShutdown = (
  server: Server,
  cleanupCallbacks: Array<() => Promise<void>> = []
): void => {
  let isShuttingDown = false;

  const shutdown = async (signal: string) => {
    if (isShuttingDown) {
      console.log('⚠️  Shutdown already in progress...');
      return;
    }

    isShuttingDown = true;
    console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
    
    // Set a timeout to force shutdown if graceful shutdown takes too long
    const forceShutdownTimer = setTimeout(() => {
      console.log('⏰ Graceful shutdown timeout - forcing exit');
      process.exit(1);
    }, 5000); // 5 seconds timeout (reduced from 10s)

    try {
      // Step 1: Stop accepting new connections
      console.log('🔒 Closing HTTP server...');
      await new Promise<void>((resolve, reject) => {
        server.close((err) => {
          if (err) {
            console.error('❌ Error closing server:', err.message);
            reject(err);
          } else {
            console.log('✅ HTTP server closed');
            resolve();
          }
        });
      });

      // Step 2: Run cleanup callbacks (database, redis, etc.)
      for (const cleanup of cleanupCallbacks) {
        await cleanup();
      }

      // Clear the force shutdown timer
      clearTimeout(forceShutdownTimer);

      console.log('✅ Graceful shutdown completed');
      process.exit(0);

    } catch (error) {
      console.error('❌ Error during shutdown:', error);
      clearTimeout(forceShutdownTimer);
      process.exit(1);
    }
  };

  // Handle different shutdown signals
  process.on('SIGTERM', () => shutdown('SIGTERM')); // Docker/K8s shutdown
  process.on('SIGINT', () => shutdown('SIGINT'));   // Ctrl+C
  process.on('SIGUSR2', () => shutdown('SIGUSR2')); // nodemon restart
};

/**
 * Example Usage:
 * 
 * import { setupGracefulShutdown } from './graceful-shutdown';
 * 
 * const server = app.listen(PORT, () => {
 *   console.log(`Server running on port ${PORT}`);
 * });
 * 
 * setupGracefulShutdown(server, [
 *   async () => {
 *     console.log('🔌 Disconnecting database...');
 *     await prisma.$disconnect();
 *     console.log('✅ Database disconnected');
 *   },
 *   async () => {
 *     console.log('🔌 Closing Redis connection...');
 *     await redis.quit();
 *     console.log('✅ Redis closed');
 *   }
 * ]);
 */

/**
 * Handle uncaught errors
 */
export const setupErrorHandlers = (): void => {
  process.on('uncaughtException', (error: Error) => {
    console.error('💥 Uncaught Exception:', error);
    console.error('Stack:', error.stack);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
    console.error('💥 Unhandled Rejection at:', promise);
    console.error('Reason:', reason);
    process.exit(1);
  });
};

