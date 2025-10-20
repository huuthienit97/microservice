# Blog Service Testing Guide

## 📋 Tổng Quan

Guide này hướng dẫn cách viết và chạy tests cho Blog Service. Tests được tổ chức theo layers: Unit Tests, Integration Tests, và E2E Tests.

## 🎯 Testing Philosophy

### Principles
1. **Test Behavior, Not Implementation** - Focus on what code does, not how
2. **Arrange-Act-Assert** - Clear test structure
3. **Single Responsibility** - One test, one concept
4. **Independent Tests** - Tests don't depend on each other
5. **Meaningful Names** - Test names explain what and why

### Coverage Goals
- **Unit Tests**: 100% coverage của business logic
- **Integration Tests**: Critical paths và API contracts
- **E2E Tests**: User workflows và system integration

## 🏗️ Test Infrastructure

### Setup
```bash
# Install dependencies (already done)
npm install --save-dev jest ts-jest @types/jest supertest @types/supertest

# Run tests
npm test                    # All tests
npm run test:watch         # Watch mode
npm run test:coverage      # With coverage report
```

### Configuration
- **jest.config.js**: Jest configuration với TypeScript support
- **tests/setup.ts**: Global setup (database, mocks)
- **tests/utils/**: Test helpers và utilities
- **tests/factories/**: Test data factories

## 📚 Unit Tests

### Service Layer Tests

#### Template Structure
```typescript
/**
 * Unit Tests for [ServiceName]
 * 
 * Brief description of what service does
 */

import { ServiceClass } from '../../../src/services/service-name.service';
import Repository from '../../../src/repositories/repository-name.repository';
import { AppError } from '../../../src/utils/AppError';

// Mock dependencies
jest.mock('../../../src/repositories/repository-name.repository');

describe('ServiceClass', () => {
  let service: ServiceClass;
  let mockRepository: jest.Mocked<Repository>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      // ... other methods
    } as any;
    
    service = new ServiceClass(mockRepository);
  });

  describe('methodName', () => {
    it('should [expected behavior]', async () => {
      // Arrange
      const input = { /* test data */ };
      mockRepository.method.mockResolvedValue(/* expected data */);
      
      // Act
      const result = await service.methodName(input);
      
      // Assert
      expect(result).toBeDefined();
      expect(mockRepository.method).toHaveBeenCalledWith(/* expected args */);
    });

    it('should throw error when [error condition]', async () => {
      // Arrange
      mockRepository.method.mockRejectedValue(new Error());
      
      // Act & Assert
      await expect(service.methodName({}))
        .rejects
        .toThrow('Expected error message');
    });
  });
});
```

#### Test Cases to Cover

**CRUD Operations**
- ✅ Create với valid data
- ✅ Create với missing required fields
- ✅ Create với duplicate values
- ✅ Read by ID
- ✅ Read not found
- ✅ Update với valid data
- ✅ Update not found
- ✅ Delete success
- ✅ Delete not found

**Business Logic**
- ✅ Validation rules
- ✅ Data transformations
- ✅ Calculated fields
- ✅ Status transitions
- ✅ Permission checks

**Edge Cases**
- ✅ Empty strings
- ✅ Very long strings
- ✅ Special characters
- ✅ Null/undefined values
- ✅ Boundary values

### Repository Layer Tests

#### Template
```typescript
import { PrismaClient } from '../../../prisma/generated/client';
import Repository from '../../../src/repositories/repository-name.repository';

describe('Repository', () => {
  let repository: Repository;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = {
      model: {
        create: jest.fn(),
        findUnique: jest.fn(),
        // ...
      }
    } as any;
    
    repository = new Repository(mockPrisma);
  });

  it('should call Prisma with correct parameters', async () => {
    mockPrisma.model.create.mockResolvedValue(/* mock data */);
    
    await repository.create(/* input */);
    
    expect(mockPrisma.model.create).toHaveBeenCalledWith({
      data: expect.objectContaining(/* expected structure */)
    });
  });
});
```

### Controller Layer Tests

#### Template
```typescript
import request from 'supertest';
import express from 'express';
import controller from '../../../src/controllers/controller-name.controller';
import service from '../../../src/services/service-name.service';

jest.mock('../../../src/services/service-name.service');

describe('Controller Endpoints', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api', controller);
  });

  describe('POST /endpoint', () => {
    it('should return 201 with created resource', async () => {
      const mockData = { /* response data */ };
      (service.method as jest.Mock).mockResolvedValue(mockData);

      const response = await request(app)
        .post('/api/endpoint')
        .send({ /* request body */ })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockData);
    });

    it('should return 400 for invalid input', async () => {
      const response = await request(app)
        .post('/api/endpoint')
        .send({ /* invalid data */ })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });
  });
});
```

### Middleware Tests

#### Template
```typescript
import { Request, Response, NextFunction } from 'express';
import middleware from '../../../src/middleware/middleware-name.middleware';

describe('Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockReq = {
      headers: {},
      body: {},
      params: {},
      query: {}
    };
    
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    
    mockNext = jest.fn();
  });

  it('should call next() when validation passes', async () => {
    mockReq.headers = { authorization: 'Bearer valid-token' };
    
    await middleware(mockReq as Request, mockRes as Response, mockNext);
    
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('should return 401 when validation fails', async () => {
    await middleware(mockReq as Request, mockRes as Response, mockNext);
    
    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockNext).not.toHaveBeenCalled();
  });
});
```

## 🔗 Integration Tests

### Setup
Integration tests use real database (NeonDB) và external services.

```typescript
import { PrismaClient } from '../../../prisma/generated/client';
import { getAdminToken, cleanupTestData } from '../../utils/test-helpers';

describe('API Integration Tests', () => {
  let prisma: PrismaClient;
  let adminToken: string;

  beforeAll(async () => {
    prisma = new PrismaClient();
    adminToken = await getAdminToken();
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('POST /api/blogs', () => {
    it('should create blog and persist to database', async () => {
      const blogData = {
        title: 'Integration Test Blog',
        content: '<p>Content</p>'
      };

      const response = await request(app)
        .post('/api/blogs')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(blogData)
        .expect(201);

      // Verify in database
      const blog = await prisma.blog.findUnique({
        where: { id: response.body.data.id }
      });

      expect(blog).toBeDefined();
      expect(blog?.title).toBe(blogData.title);
    });
  });
});
```

### Test Scenarios

**Database Operations**
- ✅ Create và verify persistence
- ✅ Update và verify changes
- ✅ Delete và verify removal
- ✅ Transactions
- ✅ Cascade deletions
- ✅ Constraints validation

**Service Integration**
- ✅ Storage Service communication
- ✅ User Service communication
- ✅ Auth Service communication
- ✅ Error handling
- ✅ Retry logic

## 🎬 E2E Tests

### Structure
```typescript
describe('Complete Blog Workflow', () => {
  let adminToken: string;
  let blogId: string;

  beforeAll(async () => {
    adminToken = await getAdminToken();
  });

  it('should complete full blog lifecycle', async () => {
    // 1. Create category
    const categoryResponse = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Technology' });

    // 2. Create blog draft
    const blogResponse = await request(app)
      .post('/api/blogs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'E2E Test Blog',
        content: '<p>Content</p>',
        categoryId: categoryResponse.body.data.id
      });

    blogId = blogResponse.body.data.id;

    // 3. Add media
    // 4. Publish blog
    // 5. Verify public visibility
    // 6. Add comments
    // 7. Track analytics
    // 8. Delete blog
  });
});
```

## 🎨 Test Data Factories

### Using Factories
```typescript
import { generateBlogData, generatePublishedBlog } from '../../factories/blog.factory';
import { generateCategoryData } from '../../factories/category.factory';
import { generateTagData } from '../../factories/tag.factory';
import { generateCommentData } from '../../factories/comment.factory';

// Generate test data
const blogData = generateBlogData({
  title: 'Custom Title',
  // Override any fields
});

const publishedBlog = generatePublishedBlog({
  authorId: 'test-user-id'
});

const category = generateCategoryData();
const tag = generateTagData();
const comment = generateCommentData();
```

## 🔧 Mocking

### Mock External Services

#### Storage Service
```typescript
import { setupStorageMocks, generateMockStorageFile } from '../../utils/storage-mock';

const mockStorageClient = {
  post: jest.fn(),
  get: jest.fn()
};

setupStorageMocks(mockStorageClient);
```

#### User Service
```typescript
import { setupUserMocks, generateAdminUser } from '../../utils/user-mock';

const mockUserClient = {
  get: jest.fn()
};

setupUserMocks(mockUserClient);
```

## 📊 Running Tests

### Commands
```bash
# All tests
npm test

# Specific test file
npm test -- blog.service.test.ts

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage

# Unit tests only
npm test -- --testPathPattern=unit

# Integration tests only
npm test -- --testPathPattern=integration

# E2E tests only
npm test -- --testPathPattern=e2e

# Verbose output
npm test -- --verbose

# Run specific describe block
npm test -- -t "BlogService"
```

### Coverage Reports
After running `npm run test:coverage`, open `coverage/lcov-report/index.html` in browser.

## 🐛 Debugging Tests

### VS Code Debug Configuration
```json
{
  "type": "node",
  "request": "launch",
  "name": "Jest Debug",
  "program": "${workspaceFolder}/node_modules/.bin/jest",
  "args": [
    "--runInBand",
    "--no-cache",
    "${file}"
  ],
  "console": "integratedTerminal"
}
```

### Debug Single Test
```typescript
fit('should debug this test', () => {
  // Only this test runs
  debugger; // Breakpoint here
});
```

## ✅ Best Practices

### Do's
- ✅ Write descriptive test names
- ✅ Follow AAA pattern (Arrange-Act-Assert)
- ✅ Keep tests simple và focused
- ✅ Mock external dependencies
- ✅ Clean up after tests
- ✅ Use factories for test data
- ✅ Test edge cases
- ✅ Verify error messages

### Don'ts
- ❌ Don't test implementation details
- ❌ Don't share state between tests
- ❌ Don't use production database
- ❌ Don't skip cleanup
- ❌ Don't test framework code
- ❌ Don't write flaky tests
- ❌ Don't ignore failing tests

## 📝 Examples

### Complete Service Test Example
See: `tests/unit/services/blog.service.test.ts`

### Complete Controller Test Example
See: `tests/unit/controllers/blog.controller.test.ts` (to be created)

### Complete Integration Test Example
See: `tests/integration/blog.api.test.ts` (to be created)

### Complete E2E Test Example
See: `tests/e2e/complete-workflows.test.ts` (to be created)

## 🚀 Next Steps

1. **Complete Remaining Unit Tests**
   - Comment service
   - Media services
   - Integration clients
   - Repositories
   - Controllers
   - Middleware

2. **Write Integration Tests**
   - API endpoints
   - Database operations
   - Service integrations

3. **Write E2E Tests**
   - Blog lifecycle
   - User workflows
   - Multi-service scenarios

4. **Achieve 100% Coverage**
   - Run coverage report
   - Identify gaps
   - Add missing tests

## 📚 Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Best Practices](https://github.com/goldbergyoni/javascript-testing-best-practices)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- Blog Service Plan: `.cursor/plans/storage-service-tests---documentation-d81b95a4.plan.md`

