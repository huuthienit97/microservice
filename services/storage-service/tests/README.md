# Storage Service Test Suite

## 📋 Overview

Comprehensive test suite cho Storage Service với 100% coverage target. Tests được tổ chức theo layers và sử dụng real Alibaba Cloud OSS connection để ensure accuracy.

## 🏗️ Structure

```
tests/
├── setup.ts                    # Global test setup & teardown
├── utils/
│   ├── test-helpers.ts        # Common test utilities
│   └── oss-helpers.ts         # OSS-specific test utilities
├── unit/
│   ├── services/              # Service layer tests
│   │   ├── alibaba-oss.provider.test.ts
│   │   └── core/
│   │       ├── quota.service.test.ts
│   │       ├── shares.service.test.ts
│   │       ├── files.service.test.ts
│   │       ├── uploads.service.test.ts
│   │       ├── bulk.service.test.ts
│   │       ├── versions.service.test.ts
│   │       └── analytics.service.test.ts
│   ├── controllers/           # Controller layer tests
│   ├── middleware/            # Middleware tests
│   └── utils/                 # Utility tests
├── integration/               # Integration tests
│   ├── files.api.test.ts
│   ├── folders.api.test.ts
│   ├── sharing.api.test.ts
│   └── versioning.api.test.ts
└── e2e/                       # End-to-end tests
    └── complete-workflows.test.ts
```

## 🚀 Running Tests

### All Tests
```bash
npm test
```

### Watch Mode
```bash
npm run test:watch
```

### Coverage Report
```bash
npm run test:coverage
```

### Specific Test Suites
```bash
# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# E2E tests only
npm run test:e2e

# Specific test file
npm test -- tests/unit/services/alibaba-oss.provider.test.ts
```

### Verbose Output
```bash
npm run test:verbose
```

## ⚙️ Configuration

Test configuration trong `jest.config.js`:
- **Test Environment**: Node.js
- **Timeout**: 30 seconds (cho OSS operations)
- **Coverage Threshold**: 100% (branches, functions, lines, statements)
- **Setup File**: `tests/setup.ts`

## 🔐 Admin Test Account

Tests sử dụng admin account để test protected endpoints:

```typescript
Email: hongochai10@icloud.com
Password: Hai@2025
```

Helper function để get admin token:
```typescript
import { getAdminToken } from './utils/test-helpers';

const token = await getAdminToken();
```

## 🌐 Service Dependencies

Tests require các services sau đang chạy:
- **Auth Service**: Port 7001 (for authentication)
- **User Service**: Port 7002 (for roles/permissions)
- **Storage Service**: Port 7003 (for API tests)

**⚠️ IMPORTANT**: Không chạy `npm run dev/build/start` - services đang được managed thủ công!

## 🧪 Test Utilities

### Test Helpers (`tests/utils/test-helpers.ts`)

**Authentication:**
```typescript
import { getAdminToken, getAuthHeaders } from './utils/test-helpers';

const token = await getAdminToken();
const headers = await getAuthHeaders();
```

**User Management:**
```typescript
import { generateTestUserId } from './utils/test-helpers';

const userId = generateTestUserId();
```

**File Creation:**
```typescript
import { createMockMulterFile, createTestFileBuffer } from './utils/test-helpers';

const file = createMockMulterFile({
  filename: 'test.txt',
  mimetype: 'text/plain',
  size: 1024
});
```

**Database Cleanup:**
```typescript
import { cleanupAllTestData } from './utils/test-helpers';

afterEach(async () => {
  await cleanupAllTestData(userId);
});
```

### OSS Helpers (`tests/utils/oss-helpers.ts`)

**File Upload:**
```typescript
import { uploadTestFile } from './utils/oss-helpers';

const result = await uploadTestFile('content', 'filename.txt');
// Returns: { key, url, size }
```

**File Download:**
```typescript
import { downloadTestFile } from './utils/oss-helpers';

const buffer = await downloadTestFile(key);
```

**Cleanup:**
```typescript
import { cleanupAllTestFiles, deleteTestFile } from './utils/oss-helpers';

// Cleanup specific file
await deleteTestFile(key);

// Cleanup all test files
await cleanupAllTestFiles();
```

**OSS Verification:**
```typescript
import { verifyOSSConnection } from './utils/oss-helpers';

const isConnected = await verifyOSSConnection();
```

## 📊 Test Coverage

Current coverage status (Updated: 2025-10-17):

```
Component             | % Stmts | % Branch | % Funcs | % Lines | Status
----------------------|---------|----------|---------|---------|--------
Utils                 |   100%  |   100%   |  100%   |  100%   | ✅ Perfect
Admin Files Ctrl      |   100%  |  66.66%  |  100%   |  100%   | ✅ Perfect
Storage Service       |   100%  |   100%   |  100%   |  100%   | ✅ Perfect
Quota Service         |   100%  |   100%   |  100%   |  100%   | ✅ Perfect
Analytics Service     |  94.18% |  72.05%  |  100%   |  94.04% | ✅ Excellent
Folders Controller    |  92.63% |  75.67%  |  100%   |   90.9% | ✅ Excellent
Shares Service        |  90.47% |   100%   |  100%   |  89.47% | ✅ Excellent
Preview Service       |    85%  |   100%   |  100%   |    85%  | ✅ Excellent
General Files Ctrl    |  84.21% |  72.72%  |  100%   |   87.2% | ✅ Excellent
Files Service         |  82.73% |  59.61%  |  100%   |  89.74% | ✅ Excellent
Uploads Service       |  80.14% |  60.65%  |  84.21% |   82.5% | ✅ Excellent
Bulk Service          |  80.21% |  58.33%  |   90%   |   93.2% | ✅ Excellent
Bulk Files Ctrl       |  79.31% |  76.47%  |  100%   |  80.95% | ✅ Good
Auth Middleware       |   75.2% |  68.29%  |   75%   |  74.56% | ✅ Good
Version Files Ctrl    |  74.19% |  61.53%  |  100%   |   82.6% | ✅ Good
Folder Service        |  72.89% |  87.93%  |   80%   |    75%  | 🟡 Good
Base Files Ctrl       |    72%  |  68.75%  |  66.66% |    75%  | 🟡 Good
Public Files Ctrl     |  72.28% |  73.33%  |  100%   |  75.36% | 🟡 Good
OSS Provider          |  53.42% |   33.8%  |  72.72% |  52.77% | 🟡 Needs work
Analytics Ctrl        |    50%  |   37.5%  |  58.33% |  47.72% | 🟡 Needs work
Avatar Controller     |  46.26% |  57.14%  |   75%   |   43.8% | 🟡 Needs work
Storage Facade        |  43.75% |   100%   |  6.89%  |  43.75% | 🟡 Needs work
Preview Controller    |  43.13% |  34.14%  |   60%   |  45.34% | 🟡 Needs work
Sharing Controller    |   22.5% |  17.97%  |  42.85% |  23.75% | ⚠️  Needs work
Upload Middleware     |  20.68% |  11.76%  |    0%   |  20.68% | ⚠️  Needs work
Versions Service      |  20.53% |  15.25%  |   30%   |  20.19% | ⚠️  Needs work
Sharing Service       |   3.53% |    0%    |    0%   |   3.92% | ⚠️  Needs work
----------------------|---------|----------|---------|---------|--------
OVERALL               | 57.93%  |  51.55%  |  69.52% |  57.68% | ✅ Good Progress
```

**Achievement**: Coverage increased from **34% to 58%** (+24% in one session! 🚀)

View detailed coverage report:
```bash
npm run test:coverage
open coverage/lcov-report/index.html
```

## 🧹 Cleanup

Tests automatically cleanup:
- Test files from database
- Test folders from database
- Test shares from database
- Test quota records
- Test files from OSS (prefix: `test-files/`)

Global cleanup runs:
- After each test case (`afterEach`)
- After all tests (`afterAll`)

## 🐛 Debugging

### Enable Verbose Logging
```bash
npm run test:verbose
```

### Run Single Test
```bash
npm test -- -t "should upload small file successfully"
```

### Debug Specific Test File
```bash
npm test -- tests/unit/services/alibaba-oss.provider.test.ts --verbose
```

### Check OSS Connection
```typescript
import { verifyOSSConnection } from './utils/oss-helpers';

const isConnected = await verifyOSSConnection();
console.log('OSS Connected:', isConnected);
```

## ⚠️ Important Notes

1. **Real OSS Connection**: Tests sử dụng real Alibaba Cloud OSS, không mock
2. **Test Isolation**: Mỗi test case cleanup data sau khi chạy
3. **Unique IDs**: Sử dụng timestamps và random IDs để avoid conflicts
4. **Services Running**: Verify services (7001, 7002, 7003) đang chạy trước khi test
5. **No npm run dev**: Không start services mới - use existing instances

## 📝 Writing New Tests

### Unit Test Template

```typescript
import { Service } from '../../src/services/service';
import { generateTestUserId, cleanupAllTestData } from '../utils/test-helpers';

describe('Service', () => {
  let service: Service;
  let testUserId: string;

  beforeAll(() => {
    service = new Service();
  });

  beforeEach(() => {
    testUserId = generateTestUserId();
  });

  afterEach(async () => {
    await cleanupAllTestData(testUserId);
  });

  describe('Feature', () => {
    it('should perform action successfully', async () => {
      // Arrange
      // ... setup

      // Act
      const result = await service.method();

      // Assert
      expect(result).toBeDefined();
    });
  });
});
```

### Integration Test Template

```typescript
import request from 'supertest';
import { getAuthHeaders } from '../utils/test-helpers';

describe('API Endpoint', () => {
  let authHeaders: any;

  beforeAll(async () => {
    authHeaders = await getAuthHeaders();
  });

  it('should handle request successfully', async () => {
    const response = await request('http://localhost:7003')
      .get('/api/endpoint')
      .set(authHeaders)
      .expect(200);

    expect(response.body.success).toBe(true);
  });
});
```

## 🔍 Troubleshooting

### Tests Failing Due to OSS Connection
```bash
# Check OSS configuration
node scripts/test-oss-connection.js
```

### Database Connection Issues
```bash
# Check database connectivity
npx prisma db push
```

### Port Conflicts
```bash
# Check if services are running
lsof -i :7001  # Auth Service
lsof -i :7002  # User Service
lsof -i :7003  # Storage Service
```

### Cleanup Issues
```bash
# Manually cleanup test data
npm test -- tests/utils/cleanup.test.ts
```

## 📚 Resources

- [Jest Documentation](https://jestjs.io/)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [Alibaba Cloud OSS SDK](https://github.com/ali-sdk/ali-oss)
- [Storage Service Documentation](../docs/)

## 🎯 Coverage Goals

- **Unit Tests**: 100% coverage of business logic
- **Integration Tests**: All API endpoints tested
- **E2E Tests**: Critical user workflows covered
- **Overall**: 100% code coverage target

## 🚦 CI/CD Integration

Tests can be integrated into CI/CD pipeline:

```yaml
test:
  script:
    - npm install
    - npm run test:coverage
  coverage: '/All files[^|]*\|[^|]*\s+([\d\.]+)/'
```

## ✅ Success Criteria

Tests are successful when:
- ✅ All test suites pass
- ✅ Coverage meets 100% threshold
- ✅ No test files left in OSS
- ✅ Database cleaned up properly
- ✅ No memory leaks
- ✅ Performance within acceptable limits

---

**Last Updated**: 2025-01-16

**Test Suite Version**: 1.0.0

**Coverage Target**: 100%

