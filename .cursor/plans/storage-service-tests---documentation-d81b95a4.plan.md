<!-- d81b95a4-0be0-4f50-8533-5ad419f25d75 43f5125b-ae5f-4583-8d9b-2f4d44cb17b7 -->
# Storage Service Testing & Documentation Plan

## 📋 Tổng Quan

Dự án: Viết tests toàn diện và documentation đầy đủ cho Storage Service

- **Test Framework**: Jest với TypeScript support
- **Coverage Target**: 100%
- **OSS Strategy**: Test với real Alibaba Cloud OSS connection
- **Documentation**: Full documentation với JSDoc comments

## 🎯 Mục Tiêu

1. ✅ Setup test infrastructure (Jest, TypeScript, test utilities)
2. ✅ Viết Unit Tests cho tất cả services, controllers, utilities
3. ✅ Viết Integration Tests cho API endpoints với database
4. ✅ Viết E2E Tests cho complete workflows
5. ✅ Viết comprehensive documentation
6. ✅ Đạt 100% code coverage

## 📁 Cấu Trúc Hệ Thống Hiện Tại

### Core Services (7 services)

- `alibaba-oss.provider.ts` - OSS storage provider
- `storage.facade.ts` - Main service facade
- `core/files.service.ts` - File operations
- `core/uploads.service.ts` - Upload handling
- `core/quota.service.ts` - Quota management
- `core/shares.service.ts` - File sharing
- `core/bulk.service.ts` - Bulk operations
- `core/versions.service.ts` - File versioning
- `core/analytics.service.ts` - Analytics & reporting
- `folder.service.ts` - Folder management
- `preview.service.ts` - Preview generation
- `sharing.service.ts` - Share management

### Controllers (9 controllers)

- `files/general-files.controller.ts`
- `files/admin-files.controller.ts`
- `files/public-files.controller.ts`
- `files/bulk-files.controller.ts`
- `files/version-files.controller.ts`
- `folders.controller.ts`
- `sharing.controller.ts`
- `preview.controller.ts`
- `analytics.controller.ts`
- `avatar.controller.ts`

### Middleware (2 middleware)

- `auth.middleware.ts` - Authentication & authorization
- `upload.middleware.ts` - File upload handling

### Database Models (7 models - Prisma)

- `File`, `Folder`, `FileShare`, `FileVersion`, `FileAccessLog`, `StorageQuota`, `StorageSetting`

## 🔧 Phase 1: Test Infrastructure Setup

### 1.1 Install Dependencies

```bash
npm install --save-dev @types/jest @types/supertest jest ts-jest supertest
```

### 1.2 Create Test Configuration

**File: `jest.config.js`**

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests', '<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
    '!src/types/**'
  ],
  coverageThreshold: {
    global: {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100
    }
  },
  coverageDirectory: 'coverage',
  verbose: true,
  testTimeout: 30000
};
```

### 1.3 Create Test Utilities

**File: `tests/utils/test-helpers.ts`**

- Database setup/teardown functions
- Mock data generators
- JWT token generator for admin account
- OSS test file upload/cleanup utilities
- Response assertion helpers

**File: `tests/utils/oss-helpers.ts`**

- OSS connection test utilities
- File upload/download helpers
- Cleanup functions for test files

**File: `tests/setup.ts`**

- Global test setup
- Database connection
- OSS connection verification
- Admin account login helper

## 🧪 Phase 2: Unit Tests (Target: 100% Coverage)

### 2.1 Service Layer Tests

**File: `tests/unit/services/alibaba-oss.provider.test.ts`**

Test cases:

- ✅ OSS client initialization
- ✅ Connection testing
- ✅ Simple file upload (< 100MB)
- ✅ Multipart upload (> 100MB)
- ✅ Resumable upload
- ✅ File download
- ✅ File deletion
- ✅ Generate signed URL
- ✅ Copy file
- ✅ Get file stats
- ✅ List objects
- ✅ Cleanup failed uploads
- ✅ Error handling (AccessDenied, InvalidBucket, SignatureMismatch, etc.)

**File: `tests/unit/services/core/files.service.test.ts`**

Test cases:

- ✅ Get user files với pagination
- ✅ Get file by ID
- ✅ Search files với filters
- ✅ Get recent files
- ✅ Delete file với quota update
- ✅ Update file metadata
- ✅ Copy file với quota check
- ✅ Move file với conflict detection
- ✅ Error cases: file not found, access denied, quota exceeded

**File: `tests/unit/services/core/uploads.service.test.ts`**

Test cases:

- ✅ Single file upload với quota check
- ✅ Multiple files upload
- ✅ File type validation
- ✅ Folder structure creation
- ✅ Public share creation
- ✅ Filename conflict resolution
- ✅ OSS upload integration
- ✅ Quota update after upload

**File: `tests/unit/services/core/quota.service.test.ts`**

Test cases:

- ✅ Get user quota
- ✅ Update user quota
- ✅ Recalculate quota from actual files
- ✅ Quota creation for new users
- ✅ Warning threshold checks

**File: `tests/unit/services/core/shares.service.test.ts`**

Test cases:

- ✅ Get file shares
- ✅ Update file public status
- ✅ Create public share
- ✅ Deactivate shares
- ✅ Share token generation

**File: `tests/unit/services/core/bulk.service.test.ts`**

Test cases:

- ✅ Bulk delete files
- ✅ Bulk move files
- ✅ Bulk copy files
- ✅ Find duplicate files
- ✅ Quota updates after bulk operations
- ✅ Conflict detection
- ✅ Error handling for partial failures

**File: `tests/unit/services/core/versions.service.test.ts`**

Test cases:

- ✅ Create file version
- ✅ Get version history
- ✅ Restore file version
- ✅ Cleanup old versions
- ✅ Version number increment
- ✅ Quota updates with versioning
- ✅ Duplicate content detection

**File: `tests/unit/services/core/analytics.service.test.ts`**

Test cases:

- ✅ Get storage stats
- ✅ Get storage analytics với filters
- ✅ Storage overview calculation
- ✅ File type analytics
- ✅ User storage stats
- ✅ Storage trends (daily/weekly/monthly)
- ✅ Performance metrics
- ✅ System health check

**File: `tests/unit/services/folder.service.test.ts`**

Test cases:

- ✅ Create folder
- ✅ Get user folders
- ✅ Update folder
- ✅ Delete folder
- ✅ Get folder breadcrumb
- ✅ Folder hierarchy validation
- ✅ Name conflict detection

### 2.2 Controller Layer Tests

**File: `tests/unit/controllers/general-files.controller.test.ts`**

Test cases:

- ✅ Upload single file endpoint
- ✅ Upload multiple files endpoint
- ✅ Get files endpoint
- ✅ Update file endpoint
- ✅ Delete file endpoint
- ✅ Get quota endpoint
- ✅ Recalculate quota endpoint
- ✅ Search files endpoint
- ✅ Get recent files endpoint
- ✅ Authentication validation
- ✅ Request validation
- ✅ Error response formatting

**File: `tests/unit/controllers/folders.controller.test.ts`**

Test cases:

- ✅ Create folder endpoint
- ✅ Get folders endpoint
- ✅ Update folder endpoint
- ✅ Delete folder endpoint
- ✅ Get breadcrumb endpoint
- ✅ Request validation
- ✅ Authentication checks

**File: `tests/unit/controllers/bulk-files.controller.test.ts`**

**File: `tests/unit/controllers/version-files.controller.test.ts`**

**File: `tests/unit/controllers/admin-files.controller.test.ts`**

**File: `tests/unit/controllers/public-files.controller.test.ts`**

**File: `tests/unit/controllers/sharing.controller.test.ts`**

**File: `tests/unit/controllers/preview.controller.test.ts`**

**File: `tests/unit/controllers/analytics.controller.test.ts`**

**File: `tests/unit/controllers/avatar.controller.test.ts`**

### 2.3 Middleware Tests

**File: `tests/unit/middleware/auth.middleware.test.ts`**

Test cases:

- ✅ JWT token validation
- ✅ Auth service integration
- ✅ User service role/permission fetch
- ✅ Token from header
- ✅ Token from query string
- ✅ Optional authentication
- ✅ Permission checking
- ✅ Role checking (Super Admin, Org Admin, Member)
- ✅ User rate limiting
- ✅ Error cases: expired token, invalid token, missing token

**File: `tests/unit/middleware/upload.middleware.test.ts`**

Test cases:

- ✅ Multer configuration
- ✅ File type validation
- ✅ File size limits
- ✅ Multiple file handling
- ✅ Memory storage setup

### 2.4 Utility Tests

**File: `tests/unit/utils/prisma.test.ts`**

**File: `tests/unit/utils/query.utils.test.ts`**

**File: `tests/unit/utils/response.utils.test.ts`**

## 🔗 Phase 3: Integration Tests

### 3.1 API Endpoint Tests với Real Database & OSS

**File: `tests/integration/files.api.test.ts`**

Test scenarios:

- ✅ Complete file upload workflow
- ✅ File listing với pagination
- ✅ File search với multiple filters
- ✅ File download
- ✅ File deletion với quota recalculation
- ✅ File operations với real OSS
- ✅ Database consistency checks

**File: `tests/integration/folders.api.test.ts`**

**File: `tests/integration/sharing.api.test.ts`**

**File: `tests/integration/versioning.api.test.ts`**

**File: `tests/integration/bulk-operations.api.test.ts`**

**File: `tests/integration/analytics.api.test.ts`**

### 3.2 Database Integration Tests

**File: `tests/integration/database/prisma-operations.test.ts`**

Test cases:

- ✅ File CRUD operations
- ✅ Folder hierarchy queries
- ✅ Share relationships
- ✅ Version tracking
- ✅ Quota calculations
- ✅ Transaction handling

## 🎬 Phase 4: E2E Tests

**File: `tests/e2e/complete-workflows.test.ts`**

Scenarios:

1. **Complete File Management Workflow**

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Admin login (sử dụng hongochai10@icloud.com)
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Create folder structure
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Upload files (multiple types)
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Search and filter
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Update metadata
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Create versions
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Download files
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Delete files
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Verify quota updates

2. **Sharing Workflow**

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Upload file
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Create public share
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Access shared file without auth
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Create private share với user
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Verify access control

3. **Bulk Operations Workflow**

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Upload multiple files
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Bulk move to different folders
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Bulk copy files
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Find duplicates
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Bulk delete

4. **Admin Analytics Workflow**

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Generate test data
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Fetch storage analytics
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Check file type distribution
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Verify user statistics
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Test performance metrics

## 📚 Phase 5: Documentation

### 5.1 API Documentation

**File: `docs/api/README.md`**

- Complete API reference
- Authentication guide
- Request/response examples
- Error codes documentation

**File: `docs/api/endpoints/files.md`**

- All file endpoints
- Request parameters
- Response schemas
- Code examples (curl, JavaScript, Python)

**File: `docs/api/endpoints/folders.md`**

**File: `docs/api/endpoints/sharing.md`**

**File: `docs/api/endpoints/versioning.md`**

**File: `docs/api/endpoints/bulk-operations.md`**

**File: `docs/api/endpoints/analytics.md`**

**File: `docs/api/endpoints/admin.md`**

### 5.2 Architecture Documentation

**File: `docs/architecture/overview.md`**

- System architecture diagram
- Service layer explanation
- Database schema
- OSS integration architecture

**File: `docs/architecture/data-flow.md`**

- Upload flow
- Download flow
- Sharing mechanism
- Versioning system
- Quota management

**File: `docs/architecture/security.md`**

- Authentication flow
- Authorization system
- File access control
- OSS security

### 5.3 Development Guide

**File: `docs/development/getting-started.md`**

- Setup instructions
- Environment configuration
- Database setup
- OSS configuration
- Running tests

**File: `docs/development/testing-guide.md`**

- Test structure
- Running tests
- Writing new tests
- Coverage requirements
- OSS test account setup

**File: `docs/development/contributing.md`**

- Code style guide
- Commit conventions
- PR process
- Test requirements

### 5.4 Deployment Documentation

**File: `docs/deployment/production-setup.md`**

- Production environment setup
- OSS bucket configuration
- Database migration
- Environment variables
- Monitoring setup

**File: `docs/deployment/troubleshooting.md`**

- Common issues
- OSS connection problems
- Database issues
- Performance tuning

### 5.5 JSDoc Comments

Add comprehensive JSDoc comments to:

- All service methods
- All controller methods
- All middleware functions
- All utility functions
- Complex type definitions

**Format:**

````typescript
/**
 * Upload a file to OSS storage
 * 
 * @param file - Multer file object from request
 * @param userId - ID của user upload file
 * @param folderPath - Optional folder path for organization
 * @param metadata - Custom metadata để attach vào file
 * @param publicShare - Tạo public share link hay không
 * 
 * @returns FileResponse object với URL, metadata, và file info
 * 
 * @throws {Error} Khi quota exceeded
 * @throws {Error} Khi file type không được phép
 * @throws {Error} Khi OSS upload fails
 * 
 * @example
 * ```typescript
 * const file = await uploadFile(
 *   multerFile, 
 *   'user-123', 
 *   'documents/reports',
 *   { category: 'financial' },
 *   false
 * );
 * ```
 */
async uploadFile(
  file: Express.Multer.File,
  userId: string,
  folderPath?: string,
  metadata?: Record<string, any>,
  publicShare = false
): Promise<FileResponse>
````

### 5.6 README Updates

**File: `README.md`** (Storage Service root)

- Service overview
- Features list
- Quick start guide
- API documentation link
- Testing guide link
- Deployment guide link

## 🔍 Phase 6: Coverage Verification

### 6.1 Run Coverage Report

```bash
npm run test:coverage
```

### 6.2 Identify Gaps

- Review coverage report
- Identify uncovered lines
- Add missing test cases

### 6.3 Final Coverage Check

- Verify 100% coverage across:
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Branches
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Functions
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Lines
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Statements

## 📊 Testing Strategy Details

### 🔐 Admin Test Account (từ @user-admin.mdc)

**Credentials:**

- **Email**: `hongochai10@icloud.com`
- **Password**: `Hai@2025`
- **Roles**: `super_admin` (full permissions)

**Sử dụng trong tests:**

```typescript
// Login để lấy JWT token
const loginResponse = await axios.post('http://localhost:7001/api/auth/login', {
  email: 'hongochai10@icloud.com',
  password: 'Hai@2025'
});

const adminToken = loginResponse.data.data.token;

// Sử dụng token trong test requests
const headers = {
  Authorization: `Bearer ${adminToken}`
};
```

**Test scenarios với admin account:**

- Login và JWT token generation
- Admin-only endpoint access
- Permission-based operations testing
- File operations với admin privileges
- Quota management testing
- Analytics và reporting endpoints
- E2E workflow testing

### 🚫 NPM Scripts Restrictions (từ @reject-npm.mdc)

**⚠️ QUAN TRỌNG - KHÔNG SỬ DỤNG:**

```bash
# ❌ CẤM sử dụng khi chạy tests
npm run dev      # Services đang chạy thủ công
npm run build    # Không cần build khi test
npm run start    # Service đã running
```

**✅ CHỈ được sử dụng:**

```bash
# Test commands - AN TOÀN để chạy
npm test                    # Run all tests
npm run test:watch         # Watch mode
npm run test:coverage      # Coverage report
npm run test:unit          # Unit tests only
npm run test:integration   # Integration tests only
npm run test:e2e           # E2E tests only
```

**Lý do:**

- Storage Service đang chạy trên **Port 7003**
- Auth Service chạy trên **Port 7001** (cần cho authentication)
- User Service chạy trên **Port 7002** (cần cho roles/permissions)
- Running npm run dev sẽ gây port conflicts
- Tests chỉ cần connect tới running services, không start mới

**Testing workflow:**

1. ✅ Verify services đang chạy (7001, 7002, 7003)
2. ✅ Run tests với `npm test`
3. ✅ Tests sẽ connect tới existing services
4. ✅ OSS operations test với real connection
5. ❌ KHÔNG start service mới với npm run dev

### OSS Testing Strategy

- Sử dụng real Alibaba Cloud OSS
- Test files sẽ được:
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Upload với prefix `test-`
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Cleanup sau mỗi test suite
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                - Isolate bằng unique IDs
- Connection test trước khi chạy tests

### Database Testing Strategy

- Sử dụng test database instance
- Transaction rollback sau mỗi test
- Seed data cho integration tests
- Cleanup test data trong afterAll hooks

## 📈 Success Criteria

✅ Test infrastructure hoàn chỉnh

✅ 100% code coverage (branches, functions, lines, statements)

✅ Tất cả tests pass với real OSS connection

✅ Comprehensive documentation đầy đủ

✅ JSDoc comments cho tất cả public APIs

✅ CI/CD ready test suite

✅ Clear testing guidelines

## 🚀 Execution Order

1. Setup test infrastructure (jest.config, test utilities)
2. Write unit tests cho services (core business logic)
3. Write unit tests cho controllers (API handlers)
4. Write unit tests cho middleware (auth, upload)
5. Write integration tests (API + DB + OSS)
6. Write E2E tests (complete workflows)
7. Write documentation (API, Architecture, Development)
8. Add JSDoc comments
9. Verify 100% coverage
10. Final review và cleanup

## ⏱️ Estimated Effort

- Phase 1 (Setup): 2-3 hours
- Phase 2 (Unit Tests): 15-20 hours
- Phase 3 (Integration Tests): 10-12 hours
- Phase 4 (E2E Tests): 5-6 hours
- Phase 5 (Documentation): 8-10 hours
- Phase 6 (Coverage Verification): 2-3 hours

**Total: 42-54 hours**

## 📝 Notes

- Sử dụng real OSS connection nên tests sẽ slower nhưng accurate hơn
- 100% coverage target là aggressive - có thể cần adjust nếu có uncoverable code
- Documentation nên được viết song song với tests để đảm bảo accuracy
- Test data cleanup rất quan trọng để không pollute OSS bucket

### To-dos

- [ ] Setup test infrastructure: Jest config, test utilities, OSS helpers, admin login helpers
- [ ] Write unit tests cho tất cả services (OSS provider, files, uploads, quota, shares, bulk, versions, analytics, folder)
- [ ] Write unit tests cho tất cả controllers (files, folders, sharing, preview, analytics, avatar)
- [ ] Write unit tests cho middleware (auth, upload)
- [ ] Write integration tests cho API endpoints với real database và OSS
- [ ] Write E2E tests cho complete workflows (file management, sharing, bulk ops, analytics)
- [ ] Write API documentation với endpoints, examples, error codes
- [ ] Write architecture documentation (overview, data flow, security)
- [ ] Write development guides (getting started, testing guide, contributing)
- [ ] Add comprehensive JSDoc comments cho tất cả public APIs
- [ ] Verify 100% coverage và fill gaps