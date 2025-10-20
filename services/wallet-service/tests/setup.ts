import dotenv from 'dotenv';

/**
 * Jest Test Setup
 * Global test configuration and setup for Wallet Service
 */

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Set test environment
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'error'; // Reduce noise in tests

// Mock external services for testing
jest.mock('../src/utils/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn()
  },
  loggerUtils: {
    logTransaction: jest.fn(),
    logPayment: jest.fn(),
    logSecurity: jest.fn(),
    logFraud: jest.fn(),
    logPerformance: jest.fn(),
    logExternalService: jest.fn(),
    logDatabase: jest.fn(),
    logIntegration: jest.fn(),
    logWallet: jest.fn()
  }
}));

// Global test timeout
jest.setTimeout(30000);

// Global beforeAll
beforeAll(async () => {
  // Setup test database if needed
  // Initialize test data
});

// Global afterAll
afterAll(async () => {
  // Cleanup test data
  // Close database connections
});

// Global beforeEach
beforeEach(() => {
  // Clear all mocks before each test
  jest.clearAllMocks();
});

// Global afterEach
afterEach(() => {
  // Additional cleanup after each test
});