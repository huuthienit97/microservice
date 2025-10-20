# Eggymon Challenge Service - Testing Framework

## 📚 Overview

Comprehensive testing framework cho Eggymon Challenge Service với Jest và TypeScript. Framework này support unit tests, integration tests, và E2E tests với real database và service integrations.

---

## 🎯 Coverage Goals

- **Target:** 100% code coverage
- **Current:** Phase 2 in progress (~25% services complete)
- **Test Framework:** Jest + TypeScript
- **Database:** Real NeonDB PostgreSQL connection
- **Services:** Integration với Auth (7001), User (7002), Storage (7003)

---

## 📁 Directory Structure

```
tests/
├── setup.ts                       # Global test setup
├── utils/
│   ├── test-helpers.ts            # Mock data generators, CRUD helpers
│   ├── database-helpers.ts        # Database utilities, seeding
│   └── storage-client-mock.ts     # Storage Service mock
├── unit/
│   ├── services/
│   │   ├── categories/
│   │   │   └── category.service.test.ts
│   │   ├── core/
│   │   │   ├── challenge-crud.service.test.ts
│   │   │   ├── challenge-format.service.test.ts
│   │   │   └── challenge-query.service.test.ts
│   │   ├── rounds/
│   │   │   └── round.service.test.ts
│   │   ├── participants/
│   │   └── submissions/
│   ├── controllers/
│   ├── middleware/
│   └── validators/
├── integration/
│   ├── category.api.test.ts
│   ├── challenge.api.test.ts
│   └── ...
└── e2e/
    └── complete-workflows.test.ts
```

---

## 🚀 Quick Start

### Prerequisites

Đảm bảo tất cả services đang chạy:

```bash
# Check services status
curl http://localhost:7001/api/v1/health  # Auth Service
curl http://localhost:7002/api/v1/health  # User Service
curl http://localhost:7003/api/v1/health  # Storage Service
curl http://localhost:7011/api/v1/health  # Challenge Service
```

### Run Tests

```bash
# Navigate to service directory
cd services/eggymon-challenge-service

# Run all tests
npm test

# Run with coverage report
npm run test:coverage

# Run specific test file
npm test category.service

# Run tests matching pattern
npm test -- --testNamePattern="should create"

# Watch mode (auto-rerun on changes)
npm run test:watch

# Run only failed tests
npm test -- --onlyFailures
```

### Expected Output

```
Test Suites: 3 passed, 3 total
Tests:       78 passed, 78 total
Snapshots:   0 total
Time:        15.234 s

Coverage:
- Statements   : 85% (target: 100%)
- Branches     : 80% (target: 100%)
- Functions    : 90% (target: 100%)
- Lines        : 85% (target: 100%)
```

---

## 🔧 Test Utilities

### Mock Data Generators

```typescript
import { 
  generateMockCategory,
  generateMockChallenge,
  generateMockRound,
  generateMockParticipant,
  generateMockSubmission
} from './utils/test-helpers';

// Generate test category
const category = generateMockCategory({
  name: 'Custom Test Category',
  color: '#FF5733'
});

// Generate test challenge
const challenge = generateMockChallenge(categoryId, {
  title: 'My Test Challenge',
  entryFee: 50.00
});

// Generate test round
const round = generateMockRound(challengeId, 1, {
  name: 'Round 1',
  breakDurationHours: 48
});
```

### Database CRUD Helpers

```typescript
import {
  createTestCategory,
  createTestChallenge,
  createTestRound,
  createTestParticipant,
  createTestSubmission
} from './utils/test-helpers';

// Create test data in database
const category = await createTestCategory({ name: 'Test Cat' });
const challenge = await createTestChallenge({ title: 'Test Challenge' });
const round = await createTestRound(challengeId, 1);
```

### Cleanup Utilities

```typescript
import { cleanupTestData } from './utils/test-helpers';

// Cleanup all test data with prefix
afterAll(async () => {
  await cleanupTestData('Test'); // Deletes all entities with name starting with 'Test'
});
```

### Admin Authentication

```typescript
import { getAdminToken, getAuthHeaders } from '../setup';

// Get admin JWT token
const token = await getAdminToken();

// Get auth headers for API requests
const headers = await getAuthHeaders();
// Returns: { Authorization: 'Bearer <token>' }
```

### Database Seeding

```typescript
import {
  seedTestCategories,
  seedTestChallenges,
  seedTestRounds,
  seedTestParticipants
} from './utils/database-helpers';

// Seed multiple test categories
const categories = await seedTestCategories(5);

// Seed multiple challenges
const challenges = await seedTestChallenges(3, categoryId);

// Seed rounds for challenge
const rounds = await seedTestRounds(challengeId, 4);
```

### Storage Service Mock

```typescript
import { mockStorageClient, createMockFile } from './utils/storage-client-mock';

// Mock file upload
const mockFile = createMockFile({ originalname: 'test.jpg' });
const result = await mockStorageClient.uploadFile(mockFile);

// Mock banner upload
await mockStorageClient.uploadChallengeBanner(file, challengeId);

// Clear mock files
mockStorageClient.clearMockFiles();
```

---

## ✍️ Writing Tests

### Basic Test Structure

```typescript
import { PrismaClient } from '@prisma/client';
import { YourService } from '../../../src/services/your-service';
import { cleanupTestData, createTestData } from '../../utils/test-helpers';

const prisma = new PrismaClient();
const yourService = new YourService();

describe('YourService', () => {
  // Global setup
  beforeAll(async () => {
    // Setup code (if needed)
  });

  // Global cleanup
  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('methodName', () => {
    it('should do something successfully', async () => {
      // Arrange
      const testData = await createTestData();

      // Act
      const result = await yourService.method(testData);

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.property).toBe('expected value');

      // Cleanup specific test data (if needed)
      await prisma.entity.delete({ where: { id: testData.id } });
    });

    it('should handle error case', async () => {
      // Test error scenario
      const result = await yourService.method('invalid-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('ERROR_CODE');
    });
  });
});
```

### Controller Test Example

```typescript
import request from 'supertest';
import app from '../../../src/app';
import { getAuthHeaders } from '../../setup';

describe('YourController', () => {
  it('should handle API request', async () => {
    const headers = await getAuthHeaders();
    
    const response = await request(app)
      .post('/api/v1/endpoint')
      .set(headers)
      .send({ data: 'test' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });
});
```

### Integration Test Example

```typescript
describe('Challenge Creation Workflow', () => {
  it('should create complete challenge setup', async () => {
    // 1. Create category
    const category = await createTestCategory();

    // 2. Create challenge
    const challenge = await createTestChallenge(category.id);

    // 3. Create rounds
    const rounds = await seedTestRounds(challenge.id, 2);

    // 4. Verify everything
    const result = await challengeService.getById(challenge.id);
    expect(result.success).toBe(true);
    expect(result.data?.rounds).toHaveLength(2);

    // Cleanup
    await prisma.challenge.delete({ where: { id: challenge.id } });
    await prisma.challengeCategory.delete({ where: { id: category.id } });
  });
});
```

---

## 🎯 Best Practices

### 1. Test Isolation
- ✅ Each test should be independent
- ✅ Clean up test data after each test
- ✅ Use unique identifiers (timestamps, random strings)
- ✅ Don't rely on test execution order

### 2. Naming Conventions
- ✅ Test files: `*.test.ts` or `*.spec.ts`
- ✅ Test names: `should [action] [context]`
- ✅ Describe blocks: Group related tests
- ✅ Use descriptive test names

```typescript
// Good
it('should return error when category not found', async () => {});

// Bad
it('test category error', async () => {});
```

### 3. Test Coverage
- ✅ Test happy paths (success cases)
- ✅ Test error paths (failure cases)
- ✅ Test edge cases (boundary conditions)
- ✅ Test validation logic
- ✅ Test authorization/permissions

### 4. Assertions
- ✅ Multiple assertions per test are OK
- ✅ Test both response structure and values
- ✅ Verify database state changes
- ✅ Check side effects

```typescript
expect(result.success).toBe(true);
expect(result.data).toBeDefined();
expect(result.data?.id).toBe(expectedId);
expect(result.data?.status).toBe('ACTIVE');
```

### 5. Cleanup
- ✅ Always clean up test data
- ✅ Use `afterEach` for test-specific cleanup
- ✅ Use `afterAll` for suite-wide cleanup
- ✅ Delete in reverse order of dependencies

```typescript
afterAll(async () => {
  // Delete in order: children → parents
  await prisma.submission.deleteMany({ where: { challengeId } });
  await prisma.participant.deleteMany({ where: { challengeId } });
  await prisma.round.deleteMany({ where: { challengeId } });
  await prisma.challenge.delete({ where: { id: challengeId } });
});
```

---

## 🐛 Debugging Tests

### View Test Output
```bash
# Verbose output
npm test -- --verbose

# Show console logs
npm test -- --silent=false

# Debug specific test
node --inspect-brk node_modules/.bin/jest category.service.test
```

### Common Issues

**Issue: Database connection timeout**
```bash
# Solution: Increase test timeout
jest.setTimeout(30000); // In test file
```

**Issue: Tests fail due to existing data**
```bash
# Solution: Clean database before tests
beforeAll(async () => {
  await cleanupAllTestData();
});
```

**Issue: Auth Service not accessible**
```bash
# Solution: Verify service is running
curl http://localhost:7001/api/v1/health
```

---

## 📊 Coverage Reports

### Generate Coverage Report
```bash
npm run test:coverage
```

### View Coverage HTML Report
```bash
# Open in browser
open coverage/lcov-report/index.html
```

### Coverage Targets
- **Statements:** 100%
- **Branches:** 100%
- **Functions:** 100%
- **Lines:** 100%

---

## 🔐 Admin Test Account

**Credentials:**
```
Email: hongochai10@icloud.com
Password: Hai@2025
Roles: super_admin
```

**Usage:**
```typescript
import { getAdminToken } from '../setup';

const token = await getAdminToken();
// Use token for authenticated requests
```

---

## 🚫 Important Notes

### DO NOT
- ❌ Don't use `npm run dev` - Service already running on port 7011
- ❌ Don't hardcode tokens - Use `getAdminToken()`
- ❌ Don't commit test data to git
- ❌ Don't skip cleanup in tests

### DO
- ✅ Use test utilities for mock data
- ✅ Clean up all test data
- ✅ Test both success and error paths
- ✅ Use descriptive test names
- ✅ Run tests before committing code

---

## 📚 Additional Resources

- **Plan Document:** `eggymon-challenge-service-testing---documentation.plan.md`
- **Progress Report:** `docs/TESTING_PROGRESS_REPORT.md`
- **Implementation Summary:** `docs/IMPLEMENTATION_SUMMARY.md`
- **Jest Documentation:** https://jestjs.io/docs/getting-started
- **Testing Best Practices:** https://github.com/goldbergyoni/javascript-testing-best-practices

---

## 💬 Support

For questions or issues:
1. Check `TESTING_PROGRESS_REPORT.md` for current status
2. Review `IMPLEMENTATION_SUMMARY.md` for completed work
3. Check test examples in existing test files
4. Follow established patterns

---

*Testing Framework v1.0 - Generated 2025-01-17*

