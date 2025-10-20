# Getting Started - User Service

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL (hoặc Neon account)
- Auth Service running on port 7001
- Storage Service running on port 7003 (cho avatar features)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd services/user-service
npm install
```

### 2. Environment Setup

Create `.env` file:

```env
# Service Configuration
PORT=7002
NODE_ENV=development
HOST=localhost

# Database (Neon PostgreSQL)
DATABASE_URL=postgresql://user:password@host/usersdb
DIRECT_URL=postgresql://user:password@host/usersdb

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:3001
CORS_CREDENTIALS=true

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000000

# Service URLs
AUTH_SERVICE_URL=http://localhost:7001
STORAGE_SERVICE_URL=http://localhost:7003

# Service Token (for inter-service auth)
SERVICE_TOKEN=your-service-secret-token

# Upload Configuration
AVATAR_MAX_SIZE=5242880
UPLOAD_ALLOWED_TYPES=image/jpeg,image/png,image/gif,image/webp
```

### 3. Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Seed RBAC data (roles, permissions)
npm run setup:rbac
```

### 4. Start Service

```bash
npm run dev
```

Service will start on `http://localhost:7002`

## 📚 Project Structure

```
services/user-service/
├── src/
│   ├── config/           # Configuration files
│   ├── controllers/      # HTTP handlers
│   ├── middleware/       # Auth, validation middleware
│   ├── routes/          # Route definitions
│   ├── services/        # Business logic
│   ├── types/           # TypeScript types
│   └── utils/           # Utilities
├── tests/               # Test files
│   ├── unit/            # Unit tests
│   ├── integration/     # Integration tests
│   ├── e2e/             # E2E tests
│   ├── fixtures/        # Test data
│   ├── mocks/           # Mock services
│   └── utils/           # Test utilities
├── prisma/              # Database schema
│   ├── schema.prisma
│   └── migrations/
├── docs/                # Documentation
│   ├── api/            # API docs
│   ├── architecture/   # Architecture docs
│   └── development/    # Development guides
└── package.json
```

## 🧪 Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test user.service.test.ts

# Watch mode
npm run test:watch
```

## 🔧 Development Workflow

### 1. Make Changes

Edit files in `src/` directory.

### 2. Run Tests

```bash
npm test
```

### 3. Check Coverage

```bash
npm test -- --coverage
```

Target: 80% coverage minimum

### 4. Lint Code

```bash
npm run lint

# Auto-fix
npm run lint:fix
```

### 5. Build

```bash
npm run build
```

## 📖 Common Tasks

### Add New Role

1. Add to database via service:
```typescript
const role = await UserService.createRole({
  name: 'Custom Role',
  description: 'Role description',
  level: 5,
  permissions: [permId1, permId2]
});
```

### Add New Permission

```typescript
const permission = await UserService.createPermission({
  name: 'resource:action',
  resource: 'resource',
  action: 'action',
  category: 'category',
  description: 'Permission description'
});
```

### Assign Role to User

```typescript
await UserService.assignRole({
  userId: 'user-123',
  roleId: 'role-456',
  organizationId: 'org-789', // Optional
  assignedBy: 'admin-user-id'
});
```

## 🐛 Debugging

### Enable Debug Logs

```env
DEBUG=user-service:*
LOG_LEVEL=debug
```

### Common Issues

**Issue**: Database connection failed  
**Solution**: Check DATABASE_URL, verify Neon database is running

**Issue**: Auth Service connection failed  
**Solution**: Verify Auth Service running on port 7001

**Issue**: Permission denied errors  
**Solution**: Check user roles and permissions in database

## 📚 Next Steps

- Read [Testing Guide](./testing-guide.md)
- Learn [RBAC System](./rbac-guide.md)
- Review [API Documentation](../api/README.md)
- Understand [Architecture](../architecture/overview.md)

