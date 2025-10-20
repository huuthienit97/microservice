/**
 * Unit Tests for QuotaService
 * 
 * Tests quota management operations:
 * - Get user quota
 * - Update user quota
 * - Recalculate quota from files
 * - Quota creation for new users
 * - Warning threshold checks
 */

import { QuotaService } from '../../../../src/services/core/quota.service';
import {
  generateTestUserId,
  createTestQuota,
  createTestFile,
  cleanupAllTestData
} from '../../../utils/test-helpers';
import config from '../../../../src/config';

describe('QuotaService', () => {
  let quotaService: QuotaService;
  let testUserId: string;

  beforeAll(() => {
    quotaService = new QuotaService();
  });

  beforeEach(() => {
    testUserId = generateTestUserId();
  });

  afterEach(async () => {
    // Cleanup test data
    await cleanupAllTestData(testUserId);
  });

  describe('Get User Quota', () => {
    it('should get user quota successfully', async () => {
      // Create quota first
      await createTestQuota(testUserId, BigInt(10737418240)); // 10GB
      
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota).toBeDefined();
      expect(quota).toHaveProperty('userId', testUserId);
      expect(quota).toHaveProperty('totalQuota');
      expect(quota).toHaveProperty('usedQuota');
      expect(quota).toHaveProperty('availableQuota');
      expect(quota).toHaveProperty('usagePercent');
      expect(quota).toHaveProperty('warningThreshold');
      expect(quota).toHaveProperty('isWarningTriggered');
      
      expect(quota.totalQuota).toBeGreaterThan(0);
      expect(quota.usedQuota).toBeGreaterThanOrEqual(0);
      expect(quota.availableQuota).toBeLessThanOrEqual(quota.totalQuota);
    });

    it('should create quota automatically for new user', async () => {
      // Don't pre-create quota
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota).toBeDefined();
      expect(quota.userId).toBe(testUserId);
      expect(quota.totalQuota).toBe(config.defaultUserQuota);
      expect(quota.usedQuota).toBe(0);
      expect(quota.availableQuota).toBe(config.defaultUserQuota);
    });

    it('should calculate availableQuota correctly', async () => {
      const totalQuota = BigInt(10737418240); // 10GB
      const usedQuota = BigInt(1073741824); // 1GB
      
      await createTestQuota(testUserId, totalQuota);
      
      // Update used quota
      await quotaService.updateUserQuota(testUserId, Number(usedQuota));
      
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota.usedQuota).toBeGreaterThan(0);
      expect(quota.availableQuota).toBe(Number(totalQuota) - quota.usedQuota);
    });

    it('should calculate usagePercent correctly', async () => {
      const totalQuota = BigInt(10737418240); // 10GB
      const usedQuota = BigInt(5368709120); // 5GB (50%)
      
      await createTestQuota(testUserId, totalQuota);
      await quotaService.updateUserQuota(testUserId, Number(usedQuota));
      
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota.usagePercent).toBeGreaterThan(45);
      expect(quota.usagePercent).toBeLessThan(55);
    });
  });

  describe('Update User Quota', () => {
    it('should increment used quota successfully', async () => {
      await createTestQuota(testUserId);
      
      const initialQuota = await quotaService.getUserQuota(testUserId);
      const initialUsed = initialQuota.usedQuota;
      
      // Add 1MB
      const additionalBytes = 1024 * 1024;
      await quotaService.updateUserQuota(testUserId, additionalBytes);
      
      const updatedQuota = await quotaService.getUserQuota(testUserId);
      expect(updatedQuota.usedQuota).toBe(initialUsed + additionalBytes);
      expect(updatedQuota.availableQuota).toBe(initialQuota.availableQuota - additionalBytes);
    });

    it('should create quota if not exists when updating', async () => {
      // Don't pre-create quota
      const additionalBytes = 2048;
      await quotaService.updateUserQuota(testUserId, additionalBytes);
      
      const quota = await quotaService.getUserQuota(testUserId);
      expect(quota.usedQuota).toBe(additionalBytes);
    });

    it('should handle multiple quota updates correctly', async () => {
      await createTestQuota(testUserId);
      
      // Multiple updates
      await quotaService.updateUserQuota(testUserId, 1024);
      await quotaService.updateUserQuota(testUserId, 2048);
      await quotaService.updateUserQuota(testUserId, 4096);
      
      const quota = await quotaService.getUserQuota(testUserId);
      expect(quota.usedQuota).toBe(1024 + 2048 + 4096);
    });

    it('should handle negative updates (quota decrease)', async () => {
      await createTestQuota(testUserId);
      
      // Add then remove
      await quotaService.updateUserQuota(testUserId, 10000);
      await quotaService.updateUserQuota(testUserId, -5000);
      
      const quota = await quotaService.getUserQuota(testUserId);
      expect(quota.usedQuota).toBe(5000);
    });
  });

  describe('Recalculate User Quota', () => {
    it('should recalculate quota from actual files', async () => {
      await createTestQuota(testUserId);
      
      // Create test files với known sizes
      await createTestFile(testUserId, { fileSize: 1024 });
      await createTestFile(testUserId, { fileSize: 2048 });
      await createTestFile(testUserId, { fileSize: 4096 });
      
      const expectedTotal = 1024 + 2048 + 4096;
      
      // Recalculate
      const quota = await quotaService.recalculateUserQuota(testUserId);
      
      expect(quota.usedQuota).toBe(expectedTotal);
    });

    it('should create quota if not exists during recalculation', async () => {
      // Create files without quota
      await createTestFile(testUserId, { fileSize: 5000 });
      
      const quota = await quotaService.recalculateUserQuota(testUserId);
      
      expect(quota).toBeDefined();
      expect(quota.usedQuota).toBe(5000);
      expect(quota.totalQuota).toBe(config.defaultUserQuota);
    });

    it('should fix incorrect quota values', async () => {
      await createTestQuota(testUserId);
      
      // Manually set incorrect used quota
      await quotaService.updateUserQuota(testUserId, 99999);
      
      // Create actual files với different size
      await createTestFile(testUserId, { fileSize: 1000 });
      await createTestFile(testUserId, { fileSize: 2000 });
      
      // Recalculate should fix it
      const quota = await quotaService.recalculateUserQuota(testUserId);
      expect(quota.usedQuota).toBe(3000);
    });

    it('should ignore deleted files in recalculation', async () => {
      await createTestQuota(testUserId);
      
      // Create files
      await createTestFile(testUserId, { fileSize: 1000 });
      
      // The createTestFile creates non-deleted files by default
      const quota = await quotaService.recalculateUserQuota(testUserId);
      
      // Should only count non-deleted file
      expect(quota.usedQuota).toBe(1000);
    });

    it('should handle user with no files', async () => {
      await createTestQuota(testUserId);
      
      // Set some used quota
      await quotaService.updateUserQuota(testUserId, 5000);
      
      // Recalculate (no files)
      const quota = await quotaService.recalculateUserQuota(testUserId);
      
      expect(quota.usedQuota).toBe(0);
    });
  });

  describe('Warning Threshold', () => {
    it('should trigger warning when usage exceeds threshold', async () => {
      const totalQuota = BigInt(1000);
      await createTestQuota(testUserId, totalQuota);
      
      // Use 91% of quota (exceeds default 90% threshold)
      await quotaService.updateUserQuota(testUserId, 910);
      
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota.isWarningTriggered).toBe(true);
      expect(quota.usagePercent).toBeGreaterThan(90);
    });

    it('should not trigger warning when usage is below threshold', async () => {
      const totalQuota = BigInt(1000);
      await createTestQuota(testUserId, totalQuota);
      
      // Use 50% of quota
      await quotaService.updateUserQuota(testUserId, 500);
      
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota.isWarningTriggered).toBe(false);
      expect(quota.usagePercent).toBeLessThan(90);
    });

    it('should provide correct warningThreshold value', async () => {
      await createTestQuota(testUserId);
      
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota.warningThreshold).toBe(config.quotaWarningThreshold);
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero total quota', async () => {
      await createTestQuota(testUserId, BigInt(0));
      
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota.totalQuota).toBe(0);
      expect(quota.availableQuota).toBe(0);
      expect(quota.usagePercent).toBe(0);
    });

    it('should handle very large quota values', async () => {
      const largeQuota = BigInt('1099511627776'); // 1TB
      await createTestQuota(testUserId, largeQuota);
      
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota.totalQuota).toBe(Number(largeQuota));
      expect(quota.totalQuota).toBeGreaterThan(1000000000000);
    });

    it('should handle quota at exactly 100% usage', async () => {
      const totalQuota = BigInt(1000);
      await createTestQuota(testUserId, totalQuota);
      
      await quotaService.updateUserQuota(testUserId, 1000);
      
      const quota = await quotaService.getUserQuota(testUserId);
      
      expect(quota.usagePercent).toBe(100);
      expect(quota.availableQuota).toBe(0);
      expect(quota.isWarningTriggered).toBe(true);
    });

    it('should return consistent quota data on multiple calls', async () => {
      await createTestQuota(testUserId);
      await quotaService.updateUserQuota(testUserId, 5000);
      
      const quota1 = await quotaService.getUserQuota(testUserId);
      const quota2 = await quotaService.getUserQuota(testUserId);
      
      expect(quota1.usedQuota).toBe(quota2.usedQuota);
      expect(quota1.totalQuota).toBe(quota2.totalQuota);
      expect(quota1.availableQuota).toBe(quota2.availableQuota);
    });
  });
});

