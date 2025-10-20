# User Service Documentation Index

## 📚 Complete Documentation

Tài liệu đầy đủ cho User Service - RBAC, Organizations, và User Management.

---

## 🚀 Quick Links

### For Developers
- 🎯 [Getting Started](./development/getting-started.md) - Setup và quick start
- 🧪 [Testing Guide](./development/testing-guide.md) - How to write và run tests
- 🔐 [RBAC Guide](./development/rbac-guide.md) - Working với RBAC system
- 🤝 [Contributing](./development/contributing.md) - Code style và contribution workflow

### For API Users
- 📖 [API Overview](./api/README.md) - Authentication, authorization, error codes
- 👤 [Profile Endpoints](./api/endpoints/profile.md) - User profile operations
- 🔑 [RBAC Endpoints](./api/endpoints/rbac.md) - Role và permission management
- 🏢 [Organization Endpoints](./api/endpoints/organization.md) - Organization operations
- 👑 [Admin Endpoints](./api/endpoints/admin.md) - Admin-only operations

### For System Architects
- 🏗️ [Architecture Overview](./architecture/overview.md) - System design và layers
- 🔐 [RBAC System](./architecture/rbac-system.md) - RBAC deep dive
- 🏢 [Organization Workflow](./architecture/organization-workflow.md) - Request approval flow
- 🔄 [Inter-Service Communication](./architecture/inter-service-communication.md) - Service integration

---

## 📋 Documentation Structure

```
docs/
├── api/                          # API Reference
│   ├── README.md                 # API overview, auth, errors
│   └── endpoints/
│       ├── profile.md            # Profile CRUD, avatar
│       ├── rbac.md               # Roles, permissions
│       ├── organization.md       # Organization management
│       └── admin.md              # Admin operations
│
├── architecture/                 # Technical Architecture
│   ├── overview.md               # System architecture
│   ├── rbac-system.md            # RBAC deep dive
│   ├── organization-workflow.md  # Org workflows
│   └── inter-service-communication.md # Service integration
│
├── development/                  # Development Guides
│   ├── getting-started.md        # Setup guide
│   ├── testing-guide.md          # Testing practices
│   ├── rbac-guide.md             # RBAC development
│   └── contributing.md           # Contributing guide
│
├── JSDOC_TEMPLATE.md             # JSDoc templates
└── README.md                     # This file
```

---

## 🎯 User Service Features

### Core Capabilities

1. **User Profile Management**
   - Create, read, update, delete profiles
   - Batch operations
   - Organization assignment
   - Avatar upload/delete
   - Profile completeness tracking

2. **RBAC System**
   - Hierarchical roles (levels 1-10)
   - Resource-based permissions (`resource:action`)
   - System và custom roles
   - Organization-scoped roles
   - Team-scoped roles
   - Permission caching (5 min TTL)
   - Wildcard permissions (`*`, `users:*`)

3. **Organization Management**
   - Organization CRUD (Super Admin)
   - Request approval workflow
   - Business type templates (8 types)
   - Member management
   - Owner assignment
   - Modification requests
   - Organization hierarchy

4. **Team Management**
   - Team hierarchy
   - Member management
   - Team-scoped roles

5. **Inter-Service Integration**
   - Auth Service (authentication)
   - Storage Service (avatars)
   - Service authentication

---

## 📖 Documentation by Role

### New Developers

**Start here:**
1. [Getting Started](./development/getting-started.md) - Setup environment
2. [Architecture Overview](./architecture/overview.md) - Understand system
3. [Testing Guide](./development/testing-guide.md) - Run tests
4. [Contributing](./development/contributing.md) - Code standards

### Frontend Developers

**API Integration:**
1. [API Overview](./api/README.md) - Authentication basics
2. [Profile Endpoints](./api/endpoints/profile.md) - User profiles
3. [Organization Endpoints](./api/endpoints/organization.md) - Organizations
4. Code examples trong từng endpoint doc

### Backend Developers

**Deep Dive:**
1. [RBAC System](./architecture/rbac-system.md) - Permission system
2. [RBAC Guide](./development/rbac-guide.md) - Development guide
3. [Organization Workflow](./architecture/organization-workflow.md) - Workflows
4. [Inter-Service Communication](./architecture/inter-service-communication.md) - Integration

### DevOps Engineers

**Deployment:**
1. [Architecture Overview](./architecture/overview.md) - Service dependencies
2. [Getting Started](./development/getting-started.md) - Configuration
3. [Inter-Service Communication](./architecture/inter-service-communication.md) - Health checks

---

## 🔍 Quick Reference

### Service Info
- **Port**: 7002
- **Database**: PostgreSQL (Neon)
- **Dependencies**: Auth Service (7001), Storage Service (7003)

### Admin Account
- **Email**: hongochai10@icloud.com
- **Password**: Hai@2025
- **Role**: Super Admin

### Key Endpoints
- Health: `GET /api/health`
- Profiles: `GET/POST/PUT/DELETE /api/profiles/:userId`
- Roles: `GET/POST/PUT/DELETE /api/admin/roles`
- Organizations: `GET/POST/PUT/DELETE /api/admin/organizations`

### Testing
```bash
npm test                 # Run all tests
npm test -- --coverage   # With coverage
npm run test:watch       # Watch mode
```

---

## 📊 Test Coverage

### Test Suite
- **190+ test cases**
- **80% coverage target**
- Unit, integration, E2E tests

### Test Files
- 13 test files
- 8 utility/mock files
- 1 fixture file

See [Testing Guide](./development/testing-guide.md)

---

## 🔧 Common Tasks

### Add New Permission

```typescript
const perm = await UserService.createPermission({
  name: 'projects:manage',
  resource: 'projects',
  action: 'manage',
  category: 'projects'
});
```

See [RBAC Guide](./development/rbac-guide.md)

### Assign Role to User

```typescript
await UserService.assignRole({
  userId: 'user-123',
  roleId: 'role-456',
  organizationId: 'org-789',
  assignedBy: 'admin'
});
```

### Check User Permissions

```typescript
const permissions = await UserService.getUserPermissions(userId);
const canDelete = permissions.some(p => p.name === 'users:delete');
```

---

## 🐛 Troubleshooting

**Common Issues:**

1. **Database connection failed**
   - Check DATABASE_URL
   - Verify Neon database running
   - See [Getting Started](./development/getting-started.md)

2. **Auth Service unavailable**
   - Check Auth Service on port 7001
   - Verify SERVICE_TOKEN
   - See [Inter-Service Communication](./architecture/inter-service-communication.md)

3. **Permission denied**
   - Check user roles
   - Verify permissions
   - Check organization scope
   - See [RBAC System](./architecture/rbac-system.md)

---

## 📝 Documentation Updates

### When to Update

- Adding new features → Update API docs
- Changing architecture → Update architecture docs
- New RBAC features → Update RBAC guide
- Bug fixes → Update troubleshooting

### How to Update

1. Edit relevant .md file
2. Update code examples
3. Verify links still work
4. Commit với docs: prefix

---

## 🎓 Learning Path

### Beginner
1. [Getting Started](./development/getting-started.md)
2. [API Overview](./api/README.md)
3. [Profile Endpoints](./api/endpoints/profile.md)

### Intermediate
1. [Architecture Overview](./architecture/overview.md)
2. [RBAC System](./architecture/rbac-system.md)
3. [Testing Guide](./development/testing-guide.md)

### Advanced
1. [RBAC Guide](./development/rbac-guide.md)
2. [Organization Workflow](./architecture/organization-workflow.md)
3. [Inter-Service Communication](./architecture/inter-service-communication.md)

---

## 📞 Support

- **GitHub Issues**: Report bugs hoặc feature requests
- **Documentation Issues**: Submit PR to update docs
- **Questions**: Check existing docs first

---

## ✨ Documentation Quality

- ✅ Comprehensive API reference
- ✅ Architecture diagrams
- ✅ Code examples (JavaScript, Python, cURL)
- ✅ Troubleshooting guides
- ✅ Best practices
- ✅ Security guidelines
- ✅ Performance tips

---

**Last Updated**: 2025-01-17  
**Version**: 1.0.0  
**Status**: ✅ Complete

