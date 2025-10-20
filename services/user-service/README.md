# User Service

## 📋 Overview

User Service quản lý user profiles, RBAC (Role-Based Access Control), organizations, và teams cho microservice platform.

**Port**: 7002  
**Database**: PostgreSQL (Neon)  
**Version**: 1.0.0

## ✨ Features

### 🧑 User Profile Management
- Create, read, update, delete user profiles
- Batch profile operations
- Organization assignment
- Avatar upload/delete via Storage Service integration
- Profile completeness tracking

### 🔐 RBAC System
- Hierarchical roles với levels (1-10)
- Resource-based permissions (`resource:action` format)
- System roles và custom roles
- Organization-scoped roles
- Team-scoped roles
- Permission caching (5 min TTL)
- Wildcard permission support (`*`, `users:*`)

### 🏢 Organization Management
- Organization CRUD operations (Super Admin)
- Organization request approval workflow
- Business type templates (8 types)
- Modification request workflow
- Member management
- Owner assignment
- Organization hierarchy support

### 👥 Team Management
- Team hierarchy
- Team member management
- Team-scoped roles

### 🔄 Inter-Service Integration
- Auth Service integration (authentication)
- Storage Service integration (avatars)
- Service-to-service authentication

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL (Neon account recommended)
- Auth Service running on port 7001
- Storage Service running on port 7003

### Installation

```bash
cd services/user-service
npm install
```

### Environment Setup

```bash
cp env.example .env
# Edit .env with your configuration
```

### Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Seed RBAC data
npm run setup:rbac
```

### Run Service

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

Service runs on `http://localhost:7002`

## 📚 API Documentation

### Base URL

```
http://localhost:7002/api
```

### Authentication

All endpoints require JWT token:

```http
Authorization: Bearer <your-jwt-token>
```

Get token từ Auth Service:
```bash
curl -X POST http://localhost:7001/api/auth/login \
  -d '{"email":"user@example.com","password":"password"}'
```

### Endpoints

- **Health**: `GET /health`
- **Profiles**: `/profiles/*`
- **Roles**: `/admin/roles/*`
- **Permissions**: `/admin/permissions/*`
- **Organizations**: `/organizations/*`, `/admin/organizations/*`
- **Organization Requests**: `/organization-requests/*`

See [API Documentation](./docs/api/README.md) for complete reference.

## 🧪 Testing

### Run Tests

```bash
# All tests
npm test

# With coverage
npm test -- --coverage

# Watch mode
npm run test:watch

# Specific test
npm test user.service.test.ts
```

### Test Structure

```
tests/
├── unit/               # Unit tests (Services, Controllers, Middleware)
├── integration/        # Integration tests (API workflows)
├── e2e/               # End-to-end tests (Complete workflows)
├── fixtures/          # Test data
├── mocks/             # Mock services
└── utils/             # Test utilities
```

### Coverage

**Target**: 80% minimum  
**Current**: Run `npm test -- --coverage` to check

See [Testing Guide](./docs/development/testing-guide.md) for details.

## 📖 Documentation

### For Developers
- [Getting Started](./docs/development/getting-started.md)
- [Testing Guide](./docs/development/testing-guide.md)
- [RBAC Guide](./docs/development/rbac-guide.md)
- [Contributing](./docs/development/contributing.md)

### For API Users
- [API Overview](./docs/api/README.md)
- [Profile Endpoints](./docs/api/endpoints/profile.md)
- [RBAC Endpoints](./docs/api/endpoints/rbac.md)
- [Organization Endpoints](./docs/api/endpoints/organization.md)
- [Admin Endpoints](./docs/api/endpoints/admin.md)

### Architecture
- [System Overview](./docs/architecture/overview.md)
- [RBAC System](./docs/architecture/rbac-system.md)
- [Organization Workflow](./docs/architecture/organization-workflow.md)
- [Inter-Service Communication](./docs/architecture/inter-service-communication.md)

## 🗄️ Database Schema

### Core Models (10 models)

- **Organization** - Organizations với hierarchy
- **UserProfile** - User information và preferences
- **Role** - Roles với levels và permissions
- **Permission** - Resource-action permissions
- **RolePermission** - Role-permission mapping
- **UserRole** - User-role assignments với scope
- **UserPermissionCache** - Permission caching
- **OrganizationRequest** - Request approval workflow
- **Team** - Teams within organizations
- **TeamMember** - Team membership

See Prisma schema: [`prisma/schema.prisma`](./prisma/schema.prisma)

## 🔧 Configuration

### Environment Variables

```env
PORT=7002
DATABASE_URL=postgresql://...
JWT_SECRET=your-secret-key
AUTH_SERVICE_URL=http://localhost:7001
STORAGE_SERVICE_URL=http://localhost:7003
SERVICE_TOKEN=your-service-token
```

See [`env.example`](./env.example) for complete list.

## 🐛 Troubleshooting

### Common Issues

**Database connection failed**
```bash
# Check DATABASE_URL
echo $DATABASE_URL

# Test connection
npx prisma db pull
```

**Auth Service connection failed**
```bash
# Verify Auth Service running
curl http://localhost:7001/health
```

**Permission denied errors**
```typescript
// Check user permissions
const permissions = await UserService.getUserPermissions(userId);
console.log(permissions);
```

See [Troubleshooting Guide](./docs/architecture/inter-service-communication.md#troubleshooting)

## 📊 Monitoring

### Health Check

```bash
curl http://localhost:7002/api/health
```

### Metrics

- Database connection status
- Auth Service connectivity
- Storage Service connectivity
- Active users count
- Request rate

## 🤝 Contributing

We welcome contributions! Please see:
- [Contributing Guide](./docs/development/contributing.md)
- [Code Style Guide](./docs/development/contributing.md#code-style-guide)
- [Testing Requirements](./docs/development/testing-guide.md)

## 📝 License

MIT License

## 🔗 Related Services

- **Auth Service** (Port 7001) - Authentication & JWT
- **Storage Service** (Port 7003) - File storage & avatars
- **Blog Service** (Port 7004) - Content management

## 👥 Team

Microservice Project Team

## 📧 Support

For issues và questions:
- GitHub Issues
- Team Slack channel
- Email: support@example.com

---

**Built with** ❤️ **using TypeScript, Express, Prisma, và PostgreSQL**

