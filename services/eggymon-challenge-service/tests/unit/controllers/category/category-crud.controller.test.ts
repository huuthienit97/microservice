/**
 * Unit Tests for Category CRUD Controller
 * 
 * Tests category HTTP endpoints including:
 * - Create category (POST)
 * - Get all categories (GET)
 * - Get active categories (GET)
 * - Get category by ID (GET)
 * - Update category (PUT)
 * - Delete category (DELETE)
 * - Request validation
 * - Response formatting
 */

import request from 'supertest';
import { createApp } from '../../../../src/app';
import { getAuthHeaders, cleanupTestData, createTestCategory, createTestChallenge } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const app = createApp();

describe('CategoryCrudController', () => {
  let authHeaders: any;

  beforeAll(async () => {
    authHeaders = await getAuthHeaders();
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('POST /api/v1/categories', () => {
    it('should create category successfully with authentication', async () => {
      const categoryData = {
        name: 'Test API Category',
        description: 'Test description',
        iconUrl: 'https://example.com/icon.png',
        color: '#FF5733'
      };

      const response = await request(app)
        .post('/api/v1/categories')
        .set(authHeaders)
        .send(categoryData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Test API Category');

      // Cleanup
      if (response.body.data?.id) {
        await prisma.challengeCategory.delete({
          where: { id: response.body.data.id }
        });
      }
    });

    it('should return validation error for missing required fields', async () => {
      const response = await request(app)
        .post('/api/v1/categories')
        .set(authHeaders)
        .send({}); // Missing name

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/v1/categories')
        .send({ name: 'Test' });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/categories', () => {
    it('should get all categories', async () => {
      const response = await request(app)
        .get('/api/v1/categories');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should work without authentication (public endpoint)', async () => {
      const response = await request(app)
        .get('/api/v1/categories');

      expect(response.status).toBe(200);
    });
  });

  describe('GET /api/v1/categories/active', () => {
    it('should get only active categories', async () => {
      const active = await createTestCategory({
        name: 'Test Active Controller',
        isActive: true
      });
      const inactive = await createTestCategory({
        name: 'Test Inactive Controller',
        isActive: false
      });

      const response = await request(app)
        .get('/api/v1/categories/active');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      const foundActive = response.body.data.find((c: any) => c.id === active.id);
      const foundInactive = response.body.data.find((c: any) => c.id === inactive.id);
      
      expect(foundActive).toBeDefined();
      expect(foundInactive).toBeUndefined();

      // Cleanup
      await prisma.challengeCategory.deleteMany({
        where: { id: { in: [active.id, inactive.id] } }
      });
    });
  });

  describe('GET /api/v1/categories/:id', () => {
    it('should get category by ID', async () => {
      const category = await createTestCategory({
        name: 'Test Get Category By ID'
      });

      const response = await request(app)
        .get(`/api/v1/categories/${category.id}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(category.id);
      expect(response.body.data.name).toBe('Test Get Category By ID');

      // Cleanup
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });

    it('should return 404 for non-existent category', async () => {
      const response = await request(app)
        .get('/api/v1/categories/non-existent-id');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/v1/categories/:id', () => {
    it('should update category with authentication', async () => {
      const category = await createTestCategory({
        name: 'Test Update Category',
        description: 'Original description'
      });

      const response = await request(app)
        .put(`/api/v1/categories/${category.id}`)
        .set(authHeaders)
        .send({
          name: 'Updated Category Name',
          description: 'Updated description'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Updated Category Name');
      expect(response.body.data.description).toBe('Updated description');

      // Cleanup
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });

    it('should return validation error for invalid data', async () => {
      const category = await createTestCategory({ name: 'Test Validation' });

      const response = await request(app)
        .put(`/api/v1/categories/${category.id}`)
        .set(authHeaders)
        .send({
          sortOrder: -1 // Invalid: should be non-negative
        });

      expect(response.status).toBe(400);

      // Cleanup
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });
  });

  describe('DELETE /api/v1/categories/:id', () => {
    it('should delete category with authentication', async () => {
      const category = await createTestCategory({
        name: 'Test Delete Category'
      });

      const response = await request(app)
        .delete(`/api/v1/categories/${category.id}`)
        .set(authHeaders);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify deletion
      const deleted = await prisma.challengeCategory.findUnique({
        where: { id: category.id }
      });
      expect(deleted).toBeNull();
    });

    it('should prevent deletion of category with challenges', async () => {
      const category = await createTestCategory({
        name: 'Test Category With Challenges'
      });
      const challenge = await createTestChallenge(category.id, {
        title: 'Test Challenge Preventing Deletion'
      });

      const response = await request(app)
        .delete(`/api/v1/categories/${category.id}`)
        .set(authHeaders);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Cannot delete');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });

    it('should return 401 without authentication', async () => {
      const category = await createTestCategory({ name: 'Test No Auth' });

      const response = await request(app)
        .delete(`/api/v1/categories/${category.id}`);

      expect(response.status).toBe(401);

      // Cleanup
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });
  });
});

