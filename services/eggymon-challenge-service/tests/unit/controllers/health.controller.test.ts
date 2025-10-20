/**
 * Unit Tests for Health Controller
 * 
 * Tests health check endpoints including:
 * - Basic health check
 * - Detailed health check
 * - Database status
 * - System information
 * - Service dependencies
 */

import request from 'supertest';
import { createApp } from '../../../src/app';

const app = createApp();

describe('HealthController', () => {
  describe('GET /health', () => {
    it('should return healthy status', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.service).toBe('eggymon-challenge-service');
      expect(response.body.status).toBe('healthy');
    });

    it('should include database status', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.body.database).toBeDefined();
      expect(response.body.database.status).toBe('connected');
      expect(response.body.database.responseTime).toBeDefined();
      expect(typeof response.body.database.responseTime).toBe('number');
    });

    it('should include system information', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.body.system).toBeDefined();
      expect(response.body.system.nodeVersion).toBeDefined();
      expect(response.body.system.platform).toBeDefined();
      expect(response.body.system.architecture).toBeDefined();
      expect(response.body.system.memoryUsage).toBeDefined();
    });

    it('should include service metadata', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.body.version).toBe('1.0.0');
      expect(response.body.environment).toBeDefined();
      expect(response.body.port).toBe(7011);
      expect(response.body.uptime).toBeDefined();
      expect(typeof response.body.uptime).toBe('number');
    });

    it('should include timestamp', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.body.timestamp).toBeDefined();
      expect(new Date(response.body.timestamp).toString()).not.toBe('Invalid Date');
    });
  });

  describe('GET /health/detailed', () => {
    it('should return detailed health information', async () => {
      const response = await request(app)
        .get('/health/detailed');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.service).toBe('eggymon-challenge-service');
    });

    it('should include database provider information', async () => {
      const response = await request(app)
        .get('/health/detailed');

      expect(response.body.database).toBeDefined();
      expect(response.body.database.provider).toBe('NeonDB PostgreSQL');
      expect(response.body.database.projectId).toBeDefined();
    });

    it('should include service dependencies', async () => {
      const response = await request(app)
        .get('/health/detailed');

      expect(response.body.dependencies).toBeDefined();
      expect(response.body.dependencies.authService).toBeDefined();
      expect(response.body.dependencies.userService).toBeDefined();
      expect(response.body.dependencies.storageService).toBeDefined();
    });

    it('should include configuration status', async () => {
      const response = await request(app)
        .get('/health/detailed');

      expect(response.body.configuration).toBeDefined();
      expect(response.body.configuration.environment).toBeDefined();
      expect(response.body.configuration.port).toBe(7011);
      expect(response.body.configuration.apiVersion).toBeDefined();
    });

    it('should include system resources', async () => {
      const response = await request(app)
        .get('/health/detailed');

      expect(response.body.system).toBeDefined();
      expect(response.body.system.cpuUsage).toBeDefined();
      expect(response.body.system.memoryUsage).toBeDefined();
      expect(response.body.system.uptime).toBeDefined();
      expect(response.body.system.loadAverage).toBeDefined();
    });

    it('should include features status', async () => {
      const response = await request(app)
        .get('/health/detailed');

      expect(response.body.features).toBeDefined();
      expect(typeof response.body.features.fileUpload).toBe('boolean');
      expect(typeof response.body.features.emailNotifications).toBe('boolean');
    });
  });
});

