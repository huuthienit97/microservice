// ============================================================================
// CENTRALIZED PRISMA CLIENT - Ensures correct DATABASE_URL
// ============================================================================

import { PrismaClient } from '../../prisma/generated/client';
import dotenv from 'dotenv';
import path from 'path';

// Force load .env from user-service directory
const envPath = path.resolve(__dirname, '../../.env');
dotenv.config({ path: envPath });

console.log('🔍 PRISMA CLIENT: Creating with DATABASE_URL:', process.env.DATABASE_URL?.substring(0, 80) + '...');

// Create single instance
export const prisma = new PrismaClient({
  log: ['query', 'error', 'warn'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});

// Log connection info
prisma.$connect().then(() => {
  console.log('✅ PRISMA CLIENT: Connected to database');
}).catch((error) => {
  console.error('❌ PRISMA CLIENT: Connection failed:', error);
});

export default prisma; 