# Blog Service Tests

Comprehensive test suite cho Blog Service với unit tests, integration tests, và E2E tests.

## 📁 Structure

```
tests/
├── setup.ts                    # Global test setup
├── utils/                      # Test utilities và helpers
│   ├── test-helpers.ts         # Database, auth, assertions
│   ├── storage-mock.ts         # Storage Service mocks
│   └── user-mock.ts            # User Service mocks
├── factories/                  # Test data factories
│   ├── blog.factory.ts         # Blog test data
│   ├── category.factory.ts     # Category test data
│   ├── tag.factory.ts          # Tag test data
│   └── comment.factory.ts      # Comment test data
├── unit/                       # Unit tests
│   ├── utils/                  # Utility tests (100% complete)
│   │   ├── AppError.test.ts
│   │   ├── blog.utils.test.ts
│   │   └── date.utils.test.ts
│   ├── services/               # Service tests (33% complete)
│   │   ├── blog.service.test.ts
│   │   ├── category.service.test.ts
│   │   └── tag.service.test.ts
│   ├── repositories/           # Repository tests (0% complete)
│   ├── controllers/            # Controller tests (0% complete)
│   └── middleware/             # Middleware tests (0% complete)
├── integration/                # Integration tests (0% complete)
│   ├── blog.api.test.ts
│   ├── storage-integration.test.ts
│   └── user-service-integration.test.ts
└── e2e/                        # E2E tests (0% complete)
    └── complete-workflows.test.ts
```

## 🚀 Quick Start

### Running Tests

```bash
# Install dependencies (if not already done)
cd services/blog-service
npm install

# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Watch mode (auto-rerun on changes)
npm run test:watch

# Run specific test file
npm test -- blog.service.test.ts

# Run tests matching pattern
npm test -- --testPathPattern=services

# Verbose output
npm test -- --verbose
```

### Running Different Test Types

```bash
# Unit tests only
npm test -- --testPathPattern=unit

# Integration tests only
npm test -- --testPathPattern=integration

# E2E tests only
npm test -- --testPathPattern=e2e
```

## 📚 Documentation

### Essential Reading
1. **[TESTING_GUIDE.md](../docs/TESTING_GUIDE.md)** - Comprehensive testing guide với templates
2. **[TESTING_PROGRESS_REPORT.md](../docs/TESTING_PROGRESS_REPORT.md)** - Current progress và remaining work

### Quick References
- **Test Templates**: Available in TESTING_GUIDE.md
- **Test Factories**: See `factories/` directory
- **Mock Utilities**: See `utils/` directory
- **Admin Credentials**: hongochai10@icloud.com / Hai@2025

## ✅ Completed Tests

### Utilities (100% Complete)
- ✅ AppError - 45 test cases
- ✅ blog.utils - 80+ test cases
- ✅ date.utils - 90+ test cases

### Services (33% Complete)
- ✅ blog.service - 50+ test cases
- ✅ category.service - 35+ test cases
- ✅ tag.service - 40+ test cases
- ⏳ comment.service - Not started
- ⏳ comment-analytics.service - Not started
- ⏳ blog-media.service - Not started
- ⏳ media.service - Not started
- ⏳ storage-client.service - Not started
- ⏳ user-service.client - Not started

### Test Infrastructure (100% Complete)
- ✅ Jest configuration
- ✅ Test utilities
- ✅ Test factories
- ✅ Mock implementations

## 🎯 Test Coverage Goals

- **Unit Tests**: 100% coverage
- **Integration Tests**: Critical paths
- **E2E Tests**: Major workflows

Current overall progress: **~30%**

## 🧪 Writing Tests

### Example: Service Test

```typescript
import { BlogService } from '../../../src/services/blog.service';
import BlogRepository from '../../../src/repositories/blog.repository';

jest.mock('../../../src/repositories/blog.repository');

describe('BlogService', () => {
  let service: BlogService;
  let mockRepository: jest.Mocked<BlogRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockRepository = {
      create: jest.fn(),
      findById: jest.fn()
    } as any;
    service = new BlogService(mockRepository);
  });

  it('should create blog', async () => {
    mockRepository.create.mockResolvedValue({ id: '123' } as any);
    
    const result = await service.createBlog(data, 'user-123');
    
    expect(result).toBeDefined();
    expect(mockRepository.create).toHaveBeenCalled();
  });
});
```

### Example: Integration Test

```typescript
import request from 'supertest';
import { getAdminToken, cleanupTestData } from '../../utils/test-helpers';

describe('Blog API Integration', () => {
  let adminToken: string;

  beforeAll(async () => {
    adminToken = await getAdminToken();
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  it('should create blog via API', async () => {
    const response = await request(app)
      .post('/api/blogs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Test', content: '<p>Content</p>' })
      .expect(201);

    expect(response.body.success).toBe(true);
  });
});
```

## 🔧 Test Utilities

### Admin Login
```typescript
import { getAdminToken } from './utils/test-helpers';

const token = await getAdminToken();
```

### Test Data Factories
```typescript
import { generateBlogData, generatePublishedBlog } from './factories/blog.factory';

const blog = generateBlogData({ title: 'Custom Title' });
const publishedBlog = generatePublishedBlog();
```

### Mocking Services
```typescript
import { setupStorageMocks } from './utils/storage-mock';
import { setupUserMocks } from './utils/user-mock';

setupStorageMocks(mockStorageClient);
setupUserMocks(mockUserClient);
```

### Database Cleanup
```typescript
import { cleanupTestData } from './utils/test-helpers';

afterAll(async () => {
  await cleanupTestData({
    blogs: true,
    categories: true,
    tags: true,
    comments: true
  });
});
```

## 📊 Coverage Report

After running `npm run test:coverage`:

```bash
# View HTML report
open coverage/lcov-report/index.html

# View text summary
cat coverage/coverage-summary.txt
```

## 🐛 Debugging

### Debug Single Test
```typescript
// Only run this test
fit('should debug this specific test', () => {
  // Test code
});

// Skip other tests
xit('should skip this test', () => {
  // Skipped
});
```

### VS Code Debugging
1. Set breakpoint in test
2. Use "Jest Debug" configuration
3. Run debug mode

### Verbose Output
```bash
npm test -- --verbose --no-coverage
```

## ⚠️ Important Notes

### NPM Scripts Restrictions
⚠️ **DO NOT RUN** during testing:
- `npm run dev` - Blog Service already running on port 7004
- `npm run build` - Not needed for tests
- `npm run start` - Service already running

✅ **SAFE TO RUN**:
- `npm test` - Run tests
- `npm run test:coverage` - Coverage report
- `npm run test:watch` - Watch mode

### Service Dependencies
Tests require these services to be running:
- **Auth Service** (Port 7001) - For authentication
- **User Service** (Port 7002) - For user profiles
- **Storage Service** (Port 7003) - For media operations
- **Blog Service** (Port 7004) - This service

### Database
- Tests use real NeonDB (blogdb database)
- Automatic cleanup after tests
- Transaction rollback for isolation

## 🎯 Next Steps

1. **Complete Unit Tests**
   - Remaining services (6)
   - Repositories (4)
   - Controllers (6)
   - Middleware (5)

2. **Write Integration Tests**
   - API endpoints
   - Service integrations
   - Database operations

3. **Write E2E Tests**
   - Complete workflows
   - User scenarios
   - Multi-service integration

4. **Documentation**
   - API documentation
   - Architecture docs
   - JSDoc comments

See [TESTING_PROGRESS_REPORT.md](../docs/TESTING_PROGRESS_REPORT.md) for detailed status.

## 📝 Contributing

When adding new tests:
1. Follow existing patterns
2. Use test factories
3. Mock external dependencies
4. Clean up after tests
5. Update this README if needed

## 🆘 Help

- **Templates**: See TESTING_GUIDE.md
- **Examples**: Check completed test files
- **Issues**: Review error messages carefully
- **Questions**: Check documentation first

## 📚 Resources

- [Jest Documentation](https://jestjs.io/)
- [Testing Best Practices](https://github.com/goldbergyoni/javascript-testing-best-practices)
- [Supertest](https://github.com/visionmedia/supertest)
- Project Testing Guide: `docs/TESTING_GUIDE.md`

---

**Last Updated**: 2025-10-17  
**Test Coverage**: ~30% complete  
**Next Milestone**: Complete all unit tests

