# Testing Guide - User Service

## 📋 Overview

Comprehensive testing guide cho User Service với Jest và TypeScript.

**Coverage Target**: 80% minimum (branches, functions, lines, statements)

## 🧪 Test Structure

```
tests/
├── unit/                    # Unit tests
│   ├── services/           # Service layer tests
│   ├── controllers/        # Controller tests  
│   └── middleware/         # Middleware tests
├── integration/            # Integration tests
│   ├── user-profile.api.test.ts
│   ├── rbac.api.test.ts
│   └── organization.api.test.ts
├── e2e/                    # End-to-end tests
│   └── complete-rbac-workflow.test.ts
├── fixtures/               # Test data
│   └── rbac-data.ts
├── mocks/                  # Mock services
│   ├── prisma-client.mock.ts
│   └── auth-service-client.mock.ts
└── utils/                  # Test utilities
    ├── test-helpers.ts
    ├── auth-helpers.ts
    └── mock-auth-service.ts
```

## 🏃 Running Tests

### All Tests

```bash
npm test
```

### Specific Test File

```bash
npm test user.service.test.ts
```

### Watch Mode

```bash
npm run test:watch
```

### Coverage Report

```bash
npm test -- --coverage
```

## ✍️ Writing Tests

### Unit Test Example

```typescript
import { UserService } from '../../../src/services/user.service.simple';
import { prisma } from '../../utils/setup';
import { generateUserProfile } from '../../utils/test-helpers';

describe('UserService', () => {
  describe('createUserProfile', () => {
    it('should create user profile', async () => {
      const profileData = generateUserProfile({
        userId: 'test-user',
        firstName: 'Test',
        lastName: 'User'
      });

      const profile = await UserService.createUserProfile(profileData);

      expect(profile).toBeDefined();
      expect(profile.userId).toBe('test-user');
      expect(profile.firstName).toBe('Test');
    });

    it('should prevent duplicate profiles', async () => {
      const data = generateUserProfile({ userId: 'dup-user' });
      
      await UserService.createUserProfile(data);
      
      await expect(
        UserService.createUserProfile(data)
      ).rejects.toThrow('User profile already exists');
    });
  });
});
```

### Integration Test Example

```typescript
describe('Complete Profile Workflow', () => {
  it('should handle create → update → delete', async () => {
    const userId = `integration-${Date.now()}`;

    // Create
    const profile = await UserService.createUserProfile(
      generateUserProfile({ userId })
    );

    expect(profile.userId).toBe(userId);

    // Update
    const updated = await UserService.updateUserProfile(userId, {
      firstName: 'Updated'
    });

    expect(updated.firstName).toBe('Updated');

    // Delete
    const deleted = await UserService.deleteUserProfile(userId);
    
    expect(deleted.deletedAt).not.toBeNull();
  });
});
```

### E2E Test Example

```typescript
describe('E2E: Organization Request Approval', () => {
  it('should complete full workflow', async () => {
    // 1. User submits request
    const requester = await createTestUser();
    const request = await OrganizationRequestService.createRequest(
      requester.userId,
      requestData
    );

    // 2. Admin approves
    const admin = await createAdminUser();
    const result = await OrganizationRequestService.approveRequest(
      request.data.id,
      admin.userId
    );

    // 3. Verify organization created
    expect(result.data.organization).toBeDefined();

    // 4. Verify user is owner
    const profile = await UserService.getUserProfile(requester.userId);
    expect(profile.organizationId).toBe(result.data.organization.id);
  });
});
```

## 🛠️ Test Utilities

### Test Helpers

```typescript
import {
  generateUserProfile,
  generateRole,
  generatePermission,
  generateOrganization
} from '../utils/test-helpers';

// Generate test user
const user = generateUserProfile({
  userId: 'test-123',
  firstName: 'Test'
});

// Generate test role
const role = generateRole({
  name: 'Custom Role',
  level: 5
});
```

### Auth Helpers

```typescript
import {
  getAdminToken,
  createMockToken,
  createMockAdminToken
} from '../utils/auth-helpers';

// Get real admin token from Auth Service
const adminToken = await getAdminToken();

// Create mock token for testing
const mockToken = createMockToken({
  id: 'user-123',
  email: 'test@example.com'
});
```

### Mock Auth Service

```typescript
import {
  mockVerifyTokenSuccess,
  mockVerifyTokenUnauthorized,
  mockGetUserByIdSuccess,
  resetAuthServiceMocks
} from '../utils/mock-auth-service';

beforeEach(() => {
  resetAuthServiceMocks();
  mockVerifyTokenSuccess({ id: 'test-user' });
});
```

## 🎯 Testing Best Practices

### 1. Isolate Tests

```typescript
beforeEach(async () => {
  // Clean test data before each test
  await prisma.userProfile.deleteMany({
    where: { userId: { startsWith: 'test-' } }
  });
});
```

### 2. Use Descriptive Names

```typescript
// ✅ Good
it('should prevent duplicate role assignment', async () => {});

// ❌ Bad
it('test role assignment', async () => {});
```

### 3. Test Error Cases

```typescript
it('should throw error when user not found', async () => {
  await expect(
    UserService.getUserProfile('non-existent')
  ).rejects.toThrow('User not found');
});
```

### 4. Test Edge Cases

```typescript
it('should handle empty array', async () => {
  const result = await UserService.getBatchUserProfiles([]);
  expect(result).toEqual([]);
});
```

## 🔍 Debugging Tests

### Run Single Test

```bash
npm test -- -t "should create user profile"
```

### View Console Logs

```bash
npm test -- --verbose
```

### Debug in VS Code

Add to `.vscode/launch.json`:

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

## 📊 Coverage Requirements

### Minimum Thresholds

```javascript
coverageThreshold: {
  global: {
    branches: 80,
    functions: 80,
    lines: 80,
    statements: 80
  }
}
```

### View Coverage Report

```bash
npm test -- --coverage
open coverage/lcov-report/index.html
```

### Focus on Uncovered Code

```bash
npm test -- --coverage --collectCoverageFrom='src/services/user.service.simple.ts'
```

## 🚫 What NOT to Test

- Third-party libraries
- Prisma client (already tested)
- Simple getters/setters
- Constants and configurations

## ✅ What TO Test

- Business logic
- Error handling
- Edge cases
- Authorization logic
- Data transformations
- Service integrations

## 📝 Test Documentation

### Describe Blocks

```typescript
describe('UserService', () => {
  describe('Profile Management', () => {
    describe('createUserProfile', () => {
      it('should create profile with valid data', async () => {});
      it('should prevent duplicates', async () => {});
      it('should handle invalid data', async () => {});
    });
  });
});
```

### Comments

```typescript
// Test scenario: User with multiple roles should inherit all permissions
it('should merge permissions from multiple roles', async () => {
  // Setup: Create 2 roles with different permissions
  // Action: Assign both roles to user
  // Assert: User has combined permissions
});
```

## 🎓 Learning Resources

- [Jest Documentation](https://jestjs.io/)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [Testing Best Practices](https://testingjavascript.com/)

