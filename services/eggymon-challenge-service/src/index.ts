import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from '@/config/database.config';
import { validateEnvironment, SERVER_CONFIG } from '@/config/server.config';

/**
 * Eggymon Challenge Service - NFT Contest Management Platform
 * Port: 7011
 * Workflow: Users → Submit → Pay (Optional) → Round 1,2,3,4 → Reward → Result → Mint NFT
 */

// Service banner
const displayBanner = (): void => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                 🥚 EGGYMON CHALLENGE SERVICE 🏆                ║
║                                                               ║
║  🔹 NFT Contest Management Platform                           ║
║  🔹 Multi-Round Competition System                            ║
║  🔹 Optional Payment Integration                              ║
║  🔹 Break Periods Between Rounds                              ║
║  🔹 Results → NFT Minting Workflow                            ║
║                                                               ║
║  Port: ${SERVER_CONFIG.PORT}                                              ║
║  Environment: ${SERVER_CONFIG.NODE_ENV.toUpperCase()}                                  ║
║  Database: NeonDB PostgreSQL                                  ║
╚═══════════════════════════════════════════════════════════════╝
  `);
};

// Graceful shutdown handler
const setupGracefulShutdown = (server: any): void => {
  const shutdown = async (signal: string) => {
    console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
    
    // Close server
    server.close(async () => {
      console.log('🔒 HTTP server closed');
      
      try {
        // Disconnect database
        await disconnectDatabase();
        console.log('✅ Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        console.error('❌ Error during shutdown:', error);
        process.exit(1);
      }
    });

    // Force close after timeout (reduced to 5s for faster recovery)
    setTimeout(() => {
      console.log('⏰ Graceful shutdown timeout - forcing exit');
      process.exit(1);
    }, 5000);
  };

  // Handle shutdown signals
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGUSR2', () => shutdown('SIGUSR2')); // nodemon restart
};

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Main startup function
const startServer = async (): Promise<void> => {
  try {
    // Display banner
    displayBanner();

    // 1. Validate environment variables
    console.log('🔍 Validating environment variables...');
    validateEnvironment();

    // 2. Connect to database
    console.log('🔗 Connecting to database...');
    await connectDatabase();

    // 3. Create Express app
    console.log('⚙️  Creating Express application...');
    const app = createApp();

    // 4. Start HTTP server
    console.log('🚀 Starting HTTP server...');
    const server = app.listen(SERVER_CONFIG.PORT, () => {
      console.log(`
✅ Eggymon Challenge Service is running!

📡 Server Details:
   • URL: http://localhost:${SERVER_CONFIG.PORT}
   • Environment: ${SERVER_CONFIG.NODE_ENV}
   • API Version: ${SERVER_CONFIG.API_VERSION}
   • Process ID: ${process.pid}

🔗 Available Endpoints:
   • Health Check: http://localhost:${SERVER_CONFIG.PORT}/api/${SERVER_CONFIG.API_VERSION}/health
   • API Info: http://localhost:${SERVER_CONFIG.PORT}/api/${SERVER_CONFIG.API_VERSION}
   • Service Info: http://localhost:${SERVER_CONFIG.PORT}

🎯 Workflow Supported:
   Users → Submit → Pay (Optional) → Round 1,2,3,4 → Reward → Result → Mint NFT

🗄️  Database: Connected to NeonDB PostgreSQL
📊 Total Tables: 16 (13 Core + 3 Admin)
🔐 Auth Integration: Via User Service (Port 7002) + Auth Service (Port 7001)

Ready to handle NFT contest management! 🏆
      `);
    });

    // 5. Setup graceful shutdown
    setupGracefulShutdown(server);

    // 6. Health check log
    setInterval(async () => {
      try {
        const response = await fetch(`http://localhost:${SERVER_CONFIG.PORT}/api/${SERVER_CONFIG.API_VERSION}/health`);
        if (!response.ok) {
          console.warn('⚠️  Health check failed');
        }
      } catch (error) {
        // Ignore health check errors in development
      }
    }, 300000); // 5 minutes

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
if (require.main === module) {
  startServer().catch((error) => {
    console.error('💥 Server startup failed:', error);
    process.exit(1);
  });
}

export { startServer };
export default startServer;