/**
 * Global Test Setup
 * 
 * Chạy trước tất cả tests để:
 * - Load environment variables từ service .env file
 * - Setup database connection
 * - Verify OSS connection
 * - Configure test environment
 */

import dotenv from 'dotenv';
import path from 'path';

// Load .env from storage-service directory (not workspace root)
dotenv.config({ path: path.join(__dirname, '../.env') });

// Disable OSS connection test trong constructor để avoid hanging promises
process.env.OSS_TEST_CONNECTION = 'false';

import { prisma } from '../src/utils/prisma';
import { AlibabaOSSProvider } from '../src/services/alibaba-oss.provider';

// Extend Jest timeout for integration tests
jest.setTimeout(30000);

// Global test setup
beforeAll(async () => {
  console.log('🧪 Starting test suite setup...');
  
  // Verify database connection
  try {
    await prisma.$connect();
    console.log('✅ Database connected successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }

  // Verify OSS connection
  try {
    const ossProvider = new AlibabaOSSProvider();
    await ossProvider.getStorageInfo();
    console.log('✅ OSS connection verified');
  } catch (error) {
    console.warn('⚠️  OSS connection test failed (will continue):', error);
  }

  console.log('✅ Test suite setup complete\n');
});

// Global test teardown
afterAll(async () => {
  console.log('\n🧹 Cleaning up test suite...');
  
  try {
    await prisma.$disconnect();
    console.log('✅ Database disconnected');
  } catch (error) {
    console.error('❌ Error disconnecting database:', error);
  }

  console.log('✅ Test suite cleanup complete');
});

// Suppress console logs in tests (optional)
// global.console = {
//   ...console,
//   log: jest.fn(),
//   debug: jest.fn(),
//   info: jest.fn(),
//   warn: jest.fn(),
// };

