/**
 * Unit Tests for AnalyticsService
 * 
 * Tests analytics and reporting operations:
 * - Storage stats
 * - Storage analytics với filters
 * - File type analytics
 * - User statistics
 * - Storage trends
 * - Performance metrics
 */

import { AnalyticsService } from '../../../../src/services/core/analytics.service';
import { AlibabaOSSProvider } from '../../../../src/services/alibaba-oss.provider';
import {
  generateTestUserId,
  createTestFile,
  cleanupAllTestData
} from '../../../utils/test-helpers';

describe('AnalyticsService', () => {
  let analyticsService: AnalyticsService;
  let ossProvider: AlibabaOSSProvider;
  let testUserId: string;

  beforeAll(() => {
    ossProvider = new AlibabaOSSProvider();
    analyticsService = new AnalyticsService(ossProvider);
  });

  beforeEach(() => {
    testUserId = generateTestUserId();
  });

  afterEach(async () => {
    await cleanupAllTestData(testUserId);
  });

  describe('Get Storage Stats', () => {
    it('should get storage stats successfully', async () => {
      await createTestFile(testUserId, { name: 'file1.txt', fileSize: 1000 });
      await createTestFile(testUserId, { name: 'file2.txt', fileSize: 2000 });
      
      const result = await analyticsService.getStorageStats();
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.storage).toBeDefined();
      expect(result.data!.database).toBeDefined();
    });

    it('should include storage info', async () => {
      const result = await analyticsService.getStorageStats();
      
      expect(result.success).toBe(true);
      expect(result.data!.storage).toHaveProperty('totalSpace');
      expect(result.data!.storage).toHaveProperty('usedSpace');
      expect(result.data!.storage).toHaveProperty('availableSpace');
    });
  });

  describe('Get Storage Analytics', () => {
    it('should get analytics without filters', async () => {
      await createTestFile(testUserId, { name: 'file.txt' });
      
      const result = await analyticsService.getStorageAnalytics();
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.overview).toBeDefined();
      expect(result.data!.usage).toBeDefined();
    });

    it('should filter analytics by user', async () => {
      await createTestFile(testUserId, { name: 'file.txt' });
      
      const result = await analyticsService.getStorageAnalytics({
        userId: testUserId
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should filter by date range', async () => {
      const result = await analyticsService.getStorageAnalytics({
        dateFrom: new Date('2024-01-01'),
        dateTo: new Date('2024-12-31')
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should include all analytics components', async () => {
      const result = await analyticsService.getStorageAnalytics();
      
      expect(result.success).toBe(true);
      expect(result.data!.overview).toBeDefined();
      expect(result.data!.usage).toBeDefined();
      expect(result.data!.fileTypes).toBeDefined();
      expect(result.data!.userStats).toBeDefined();
      expect(result.data!.trends).toBeDefined();
      expect(result.data!.performance).toBeDefined();
      expect(result.data!.health).toBeDefined();
    });
  });
});

