import request from 'supertest';
import { config } from '../src/config';

/**
 * Health Endpoint Tests
 * Test suite for health check and monitoring endpoints
 */

describe('Health Endpoints', () => {
  let app: any;

  beforeAll(async () => {
    // Import app after environment is set
    const { default: walletService } = await import('../src/index');
    app = walletService.getApp();
  });

  describe('GET /health', () => {
    it('should return service health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('service', config.service.name);
      expect(response.body).toHaveProperty('version', config.service.version);
      expect(response.body).toHaveProperty('environment', 'test');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('dependencies');
      expect(response.body).toHaveProperty('performance');
      expect(response.body).toHaveProperty('features');
    });

    it('should include dependency status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.dependencies).toHaveProperty('database');
      expect(response.body.dependencies).toHaveProperty('redis');
      expect(response.body.dependencies.database).toHaveProperty('status');
      expect(response.body.dependencies.database).toHaveProperty('responseTime');
    });

    it('should include performance metrics', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.performance).toHaveProperty('responseTime');
      expect(response.body.performance).toHaveProperty('memoryUsage');
      expect(response.body.performance.memoryUsage).toHaveProperty('used');
      expect(response.body.performance.memoryUsage).toHaveProperty('total');
      expect(response.body.performance.memoryUsage).toHaveProperty('unit');
    });

    it('should include service features', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.features).toHaveProperty('multiCurrency', true);
      expect(response.body.features).toHaveProperty('paymentGateways');
      expect(response.body.features).toHaveProperty('supportedCurrencies');
      expect(response.body.features).toHaveProperty('integrations');
      
      expect(Array.isArray(response.body.features.paymentGateways)).toBe(true);
      expect(Array.isArray(response.body.features.supportedCurrencies)).toBe(true);
      expect(Array.isArray(response.body.features.integrations)).toBe(true);
    });
  });

  describe('GET /', () => {
    it('should return welcome message and service info', async () => {
      const response = await request(app)
        .get('/')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('service', config.service.name);
      expect(response.body).toHaveProperty('version', config.service.version);
      expect(response.body).toHaveProperty('environment', 'test');
      expect(response.body).toHaveProperty('description');
      expect(response.body).toHaveProperty('features');
      expect(response.body).toHaveProperty('endpoints');
      expect(response.body).toHaveProperty('timestamp');
    });

    it('should include service features list', async () => {
      const response = await request(app)
        .get('/')
        .expect(200);

      expect(Array.isArray(response.body.features)).toBe(true);
      expect(response.body.features.length).toBeGreaterThan(0);
      
      // Check for key features
      const featuresText = response.body.features.join(' ');
      expect(featuresText).toContain('Multi-Currency');
      expect(featuresText).toContain('PCI DSS');
      expect(featuresText).toContain('Real-time');
    });

    it('should include endpoint information', async () => {
      const response = await request(app)
        .get('/')
        .expect(200);

      expect(response.body.endpoints).toHaveProperty('health');
      expect(response.body.endpoints).toHaveProperty('info');
      expect(response.body.endpoints.health).toBe('/health');
      expect(response.body.endpoints.info).toBe('/info');
    });
  });

  describe('GET /metrics', () => {
    it('should return service metrics', async () => {
      const response = await request(app)
        .get('/metrics')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('metrics');
      expect(response.body).toHaveProperty('timestamp');
    });

    it('should include service metrics', async () => {
      const response = await request(app)
        .get('/metrics')
        .expect(200);

      expect(response.body.metrics).toHaveProperty('service');
      expect(response.body.metrics.service).toHaveProperty('name', config.service.name);
      expect(response.body.metrics.service).toHaveProperty('version', config.service.version);
      expect(response.body.metrics.service).toHaveProperty('environment', 'test');
      expect(response.body.metrics.service).toHaveProperty('uptime');
      expect(response.body.metrics.service).toHaveProperty('startTime');
    });

    it('should include system metrics', async () => {
      const response = await request(app)
        .get('/metrics')
        .expect(200);

      expect(response.body.metrics).toHaveProperty('system');
      expect(response.body.metrics.system).toHaveProperty('memory');
      expect(response.body.metrics.system).toHaveProperty('cpu');
      expect(response.body.metrics.system).toHaveProperty('platform');
      expect(response.body.metrics.system).toHaveProperty('nodeVersion');
    });

    it('should include application metrics', async () => {
      const response = await request(app)
        .get('/metrics')
        .expect(200);

      expect(response.body.metrics).toHaveProperty('application');
      expect(response.body.metrics.application).toHaveProperty('totalWallets');
      expect(response.body.metrics.application).toHaveProperty('totalTransactions');
      expect(response.body.metrics.application).toHaveProperty('dailyVolume');
      expect(response.body.metrics.application).toHaveProperty('averageResponseTime');
      expect(response.body.metrics.application).toHaveProperty('successRate');
    });

    it('should include configuration metrics', async () => {
      const response = await request(app)
        .get('/metrics')
        .expect(200);

      expect(response.body.metrics).toHaveProperty('configuration');
      expect(response.body.metrics.configuration).toHaveProperty('rateLimitEnabled');
      expect(response.body.metrics.configuration).toHaveProperty('swaggerEnabled');
      expect(response.body.metrics.configuration).toHaveProperty('metricsEnabled');
      expect(response.body.metrics.configuration).toHaveProperty('logLevel');
    });
  });

  describe('GET /ready', () => {
    it('should return readiness status', async () => {
      const response = await request(app)
        .get('/ready');

      expect([200, 503]).toContain(response.status);
      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('checks');
      expect(response.body).toHaveProperty('timestamp');
      expect(Array.isArray(response.body.checks)).toBe(true);
    });

    it('should include dependency checks', async () => {
      const response = await request(app)
        .get('/ready');

      expect(response.body.checks.length).toBeGreaterThan(0);
      
      const databaseCheck = response.body.checks.find((check: any) => check.name === 'database');
      expect(databaseCheck).toBeDefined();
      expect(databaseCheck).toHaveProperty('status');
    });
  });

  describe('GET /info', () => {
    it('should return detailed service information', async () => {
      const response = await request(app)
        .get('/info')
        .expect(200);

      expect(response.body).toHaveProperty('service', config.service.name);
      expect(response.body).toHaveProperty('version', config.service.version);
      expect(response.body).toHaveProperty('environment', 'test');
      expect(response.body).toHaveProperty('port', config.service.port);
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('endpoints');
      expect(response.body).toHaveProperty('features');
    });

    it('should include feature information', async () => {
      const response = await request(app)
        .get('/info')
        .expect(200);

      expect(response.body.features).toHaveProperty('multiCurrency', true);
      expect(response.body.features).toHaveProperty('paymentGateways');
      expect(response.body.features).toHaveProperty('supportedCurrencies');
      expect(response.body.features).toHaveProperty('integrations');
    });
  });

  describe('Rate Limiting', () => {
    it('should allow multiple health check requests', async () => {
      // Make multiple requests quickly
      const promises = Array.from({ length: 10 }, () =>
        request(app).get('/health')
      );

      const responses = await Promise.all(promises);
      
      // All should succeed (health endpoints have relaxed rate limiting)
      responses.forEach(response => {
        expect(response.status).toBe(200);
      });
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for non-existent routes', async () => {
      const response = await request(app)
        .get('/non-existent-route')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code', 'ROUTE_NOT_FOUND');
      expect(response.body.error).toHaveProperty('message');
      expect(response.body.error).toHaveProperty('suggestion');
    });
  });
});