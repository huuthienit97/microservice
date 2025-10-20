# Contributing Guide - User Service

## 📋 Overview

Guidelines cho contributing to User Service development.

## 🔧 Development Setup

### 1. Fork và Clone

```bash
git clone https://github.com/your-org/microservice-project.git
cd microservice-project/services/user-service
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Environment

```bash
cp env.example .env
# Edit .env với your configuration
```

### 4. Run Migrations

```bash
npx prisma migrate dev
npm run setup:rbac
```

### 5. Start Development

```bash
npm run dev
```

## 📝 Code Style Guide

### TypeScript

- Use TypeScript strict mode
- Define interfaces for all data structures
- Avoid `any` type
- Use meaningful variable names

```typescript
// ✅ Good
interface CreateUserData {
  userId: string;
  firstName: string;
  lastName: string;
}

async function createUser(data: CreateUserData): Promise<UserProfile> {
  // ...
}

// ❌ Bad
async function createUser(data: any): Promise<any> {
  // ...
}
```

### Naming Conventions

**Functions:**
- camelCase
- Verb-noun format
- Descriptive

```typescript
// ✅ Good
async function getUserProfile(userId: string) {}
async function assignRoleToUser(userId: string, roleId: string) {}

// ❌ Bad
async function get_user(id: string) {}
async function assign(a: string, b: string) {}
```

**Constants:**
```typescript
// SCREAMING_SNAKE_CASE
const MAX_USERS_PER_PAGE = 50;
const DEFAULT_ROLE_LEVEL = 3;
```

**Classes:**
```typescript
// PascalCase
class UserService {}
class OrganizationRequestService {}
```

## 🧪 Testing Requirements

### Test Coverage

- Minimum: 80% coverage
- All new features must have tests
- Test happy path AND error cases

### Test Types Required

1. **Unit Tests** - Cho all service methods
2. **Integration Tests** - Cho API endpoints
3. **E2E Tests** - Cho major workflows

### Example

```typescript
// When adding new method to UserService
class UserService {
  static async newMethod(data: any) {
    // Implementation
  }
}

// Must add tests
describe('UserService.newMethod', () => {
  it('should work with valid data', async () => {});
  it('should throw error for invalid data', async () => {});
  it('should handle edge cases', async () => {});
});
```

## 📄 Documentation Requirements

### JSDoc Comments

All public methods must have JSDoc:

```typescript
/**
 * Assign role to user
 * 
 * @param data - Role assignment data
 * @param data.userId - User ID
 * @param data.roleId - Role ID
 * @param data.organizationId - Organization scope (optional)
 * 
 * @returns UserRole object with details
 * 
 * @throws {Error} When user not found
 * @throws {Error} When role not found
 * 
 * @example
 * ```typescript
 * await UserService.assignRole({
 *   userId: 'user-123',
 *   roleId: 'role-456',
 *   organizationId: 'org-789',
 *   assignedBy: 'admin'
 * });
 * ```
 */
static async assignRole(data: AssignRoleData) {}
```

### README Updates

Update relevant README khi:
- Add new features
- Change API endpoints
- Modify configuration

## 🔄 Git Workflow

### Branch Naming

```
feature/add-team-management
fix/permission-cache-expiry
docs/update-api-documentation
test/rbac-integration-tests
```

### Commit Messages

Follow Conventional Commits:

```
feat: add team management feature
fix: correct permission cache TTL
docs: update RBAC guide
test: add organization request tests
refactor: simplify role assignment logic
```

### Commit Message Format

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types:**
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `test` - Tests
- `refactor` - Code refactoring
- `perf` - Performance improvement
- `chore` - Maintenance

## 🔍 Pull Request Process

### 1. Before Submitting PR

```bash
# Run tests
npm test

# Check coverage
npm test -- --coverage

# Lint code
npm run lint

# Build successfully
npm run build
```

### 2. PR Title Format

```
feat(rbac): add team-scoped role support
fix(organization): prevent duplicate slug creation
docs(api): update organization endpoints
```

### 3. PR Description Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] All tests passing
- [ ] Coverage maintained/improved

## Checklist
- [ ] Code follows style guide
- [ ] JSDoc comments added
- [ ] Documentation updated
- [ ] No console.log in production code
```

## ✅ Code Review Checklist

### For Reviewers

- [ ] Code follows style guide
- [ ] Tests comprehensive và passing
- [ ] No breaking changes (or documented)
- [ ] Performance implications considered
- [ ] Security implications considered
- [ ] Documentation updated
- [ ] Error handling appropriate

### For Contributors

- [ ] Self-review code
- [ ] Run all tests locally
- [ ] Update documentation
- [ ] Add/update tests
- [ ] Check for console.logs
- [ ] Verify no sensitive data

## 🚫 Common Mistakes

### 1. Missing Error Handling

```typescript
// ❌ Bad
async function getUser(id: string) {
  return await prisma.userProfile.findUnique({ where: { id } });
}

// ✅ Good
async function getUser(id: string) {
  const user = await prisma.userProfile.findUnique({ where: { id } });
  
  if (!user) {
    throw new Error('User not found');
  }
  
  return user;
}
```

### 2. Not Using Transactions

```typescript
// ❌ Bad: Multiple operations without transaction
await prisma.userProfile.create({ data: profileData });
await prisma.userRole.create({ data: roleData });
// If second fails, first is already created!

// ✅ Good: Use transaction
await prisma.$transaction(async (tx) => {
  await tx.userProfile.create({ data: profileData });
  await tx.userRole.create({ data: roleData });
});
```

### 3. Hardcoded Values

```typescript
// ❌ Bad
if (user.roles.includes('admin')) {}

// ✅ Good
const ADMIN_ROLES = ['admin', 'super_admin', 'system_admin'];
if (user.roles.some(r => ADMIN_ROLES.includes(r))) {}
```

## 📊 Performance Guidelines

### Database Queries

```typescript
// ❌ Bad: N+1 query
for (const userId of userIds) {
  await prisma.userProfile.findUnique({ where: { userId } });
}

// ✅ Good: Single query
await prisma.userProfile.findMany({
  where: { userId: { in: userIds } }
});
```

### Caching

```typescript
// Use permission cache
const cached = await UserService.getUserPermissionCache(userId);

if (cached && cached.expiresAt > new Date()) {
  return cached.permissions;
}

// Fetch from database và update cache
```

## 🔐 Security Guidelines

### Input Validation

Always validate user input:

```typescript
// Use express-validator
import { body } from 'express-validator';

export const createUserValidation = [
  body('email').isEmail(),
  body('firstName').trim().notEmpty(),
  body('lastName').trim().notEmpty()
];
```

### SQL Injection Prevention

```typescript
// ✅ Good: Use Prisma (parameterized queries)
await prisma.userProfile.findMany({
  where: { firstName: { contains: search } }
});

// ❌ Bad: Raw SQL với user input
await prisma.$executeRawUnsafe(
  `SELECT * FROM users WHERE name = '${search}'`
);
```

### Permission Checks

```typescript
// Always check permissions before operations
if (!req.user.permissions.includes('users:delete')) {
  return res.status(403).json({ error: 'Permission denied' });
}

await UserService.deleteUser(userId);
```

## 📚 Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Express Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Jest Testing Guide](https://jestjs.io/docs/getting-started)

