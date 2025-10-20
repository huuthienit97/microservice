/**
 * Global Test Setup for Eggymon Challenge Service
 * 
 * This file runs before all tests to:
 * - Initialize database connection
 * - Setup test environment variables
 * - Configure global test utilities
 */

import { PrismaClient } from '@prisma/client';
import axios from 'axios';

// Initialize Prisma Client for tests
export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});

// Auth Service URL
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:7001';
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:7002';
const STORAGE_SERVICE_URL = process.env.STORAGE_SERVICE_URL || 'http://localhost:7003';

// Admin credentials for testing
export const ADMIN_CREDENTIALS = {
  email: 'hongochai10@icloud.com',
  password: 'Hai@2025'
};

// Global admin token cache
let adminTokenCache: string | null = null;

/**
 * Get admin JWT token from Auth Service
 * Caches token to avoid multiple login calls
 */
export async function getAdminToken(): Promise<string> {
  if (adminTokenCache) {
    return adminTokenCache;
  }

  try {
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/auth/login`, ADMIN_CREDENTIALS);
    adminTokenCache = response.data.data.token;
    return adminTokenCache;
  } catch (error: any) {
    console.error('Failed to get admin token:', error.response?.data || error.message);
    throw new Error('Cannot authenticate admin user for tests');
  }
}

/**
 * Clear admin token cache (use between test suites if needed)
 */
export function clearAdminTokenCache(): void {
  adminTokenCache = null;
}

// Global setup
beforeAll(async () => {
  // Test database connection
  try {
    await prisma.$connect();
    console.log('✅ Test database connected');
  } catch (error) {
    console.error('❌ Failed to connect to test database:', error);
    throw error;
  }

  // Verify Auth Service is running
  try {
    await axios.get(`${AUTH_SERVICE_URL}/api/v1/health`);
    console.log('✅ Auth Service (7001) is accessible');
  } catch (error) {
    console.warn('⚠️  Auth Service (7001) not accessible - some tests may fail');
  }

  // Verify User Service is running
  try {
    await axios.get(`${USER_SERVICE_URL}/api/v1/health`);
    console.log('✅ User Service (7002) is accessible');
  } catch (error) {
    console.warn('⚠️  User Service (7002) not accessible - some tests may fail');
  }

  // Verify Storage Service is running
  try {
    await axios.get(`${STORAGE_SERVICE_URL}/api/v1/health`);
    console.log('✅ Storage Service (7003) is accessible');
  } catch (error) {
    console.warn('⚠️  Storage Service (7003) not accessible - some tests may fail');
  }
});

// Global teardown
afterAll(async () => {
  await prisma.$disconnect();
  console.log('✅ Test database disconnected');
});

// Export service URLs for use in tests
export { AUTH_SERVICE_URL, USER_SERVICE_URL, STORAGE_SERVICE_URL };


