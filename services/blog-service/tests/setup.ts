/**
 * Global Test Setup
 * 
 * Thiết lập môi trường test cho Blog Service
 * - Database connection
 * - Service integrations (Auth, User, Storage)
 * - Admin account authentication
 * - Global test utilities
 */

import { PrismaClient } from '../prisma/generated/client';
import axios from 'axios';

// Environment variables
process.env.NODE_ENV = 'test';
process.env.PORT = '7004';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/blogdb_test';
process.env.AUTH_SERVICE_URL = 'http://localhost:7001';
process.env.USER_SERVICE_URL = 'http://localhost:7002';
process.env.STORAGE_SERVICE_URL = 'http://localhost:7003';

// Global Prisma client for tests
export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});

// Global admin token cache
let adminToken: string | null = null;
let adminUser: any = null;

/**
 * Get admin JWT token for testing
 * Caches token để tránh multiple login calls
 */
export async function getAdminToken(): Promise<string> {
  if (adminToken) {
    return adminToken;
  }

  try {
    const response = await axios.post(`${process.env.AUTH_SERVICE_URL}/api/auth/login`, {
      email: 'hongochai10@icloud.com',
      password: 'Hai@2025'
    });

    adminToken = response.data.data.token;
    adminUser = response.data.data.user;
    
    return adminToken;
  } catch (error: any) {
    throw new Error(`Failed to get admin token: ${error.message}`);
  }
}

/**
 * Get admin user info
 */
export function getAdminUser() {
  return adminUser;
}

/**
 * Reset admin token cache
 */
export function resetAdminToken() {
  adminToken = null;
  adminUser = null;
}

// Global test setup
beforeAll(async () => {
  // Connect to test database
  await prisma.$connect();
  
  // Verify services are running
  try {
    await axios.get(`${process.env.AUTH_SERVICE_URL}/health`);
  } catch (error) {
    console.warn('⚠️  Auth Service not running on port 7001');
  }
  
  try {
    await axios.get(`${process.env.USER_SERVICE_URL}/health`);
  } catch (error) {
    console.warn('⚠️  User Service not running on port 7002');
  }
  
  try {
    await axios.get(`${process.env.STORAGE_SERVICE_URL}/health`);
  } catch (error) {
    console.warn('⚠️  Storage Service not running on port 7003');
  }
});

// Global test teardown
afterAll(async () => {
  // Disconnect from database
  await prisma.$disconnect();
});

// Reset mocks after each test
afterEach(() => {
  jest.clearAllMocks();
});
