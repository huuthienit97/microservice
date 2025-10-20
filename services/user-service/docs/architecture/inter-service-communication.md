# Inter-Service Communication Architecture

## 📋 Overview

User Service communicates với Auth Service và Storage Service cho authentication, authorization, và avatar storage.

## 🔗 Service Dependencies

```
┌────────────────┐
│  User Service  │
│   Port 7002    │
└────────┬───────┘
         │
    ┌────┴────┬────────────┐
    ↓         ↓            ↓
┌────────┐ ┌────────┐ ┌────────┐
│  Auth  │ │Storage │ │ Neon   │
│  7001  │ │  7003  │ │  DB    │
└────────┘ └────────┘ └────────┘
```

## 🔐 Auth Service Integration

### Purpose

- Verify JWT tokens
- Get user authentication data
- Register new users

### Integration Points

#### 1. Token Verification

**Flow:**
```
Request → User Service
    ↓
Middleware extracts token
    ↓
Call Auth Service: verifyToken(token)
    ↓
Auth Service validates token
    ↓
Returns user data or null
    ↓
User Service fetches profile + roles
    ↓
Attach to req.user
```

**Implementation:**
```typescript
const authUser = await authServiceClient.verifyToken(token);

if (!authUser) {
  return res.status(401).json({ error: 'Invalid token' });
}

// Fetch user profile and roles
const userProfile = await prisma.userProfile.findUnique({
  where: { userId: authUser.id },
  include: { userRoles: { include: { role: true } } }
});

req.user = {
  id: authUser.id,
  email: authUser.email,
  roles: userProfile.userRoles.map(ur => ur.role.name),
  permissions: // ... calculated from roles
};
```

#### 2. Get User Data

**Purpose**: Fetch email và other auth data

**Implementation:**
```typescript
const authUser = await authServiceClient.getUserById(userId, token);

if (authUser) {
  email = authUser.email;
  emailVerified = authUser.isActive;
}
```

#### 3. User Registration

**Purpose**: Create auth account when admin creates user

**Implementation:**
```typescript
const authUser = await authServiceClient.registerUser({
  email,
  password,
  firstName,
  lastName
});

const userId = authUser.id; // Use Auth Service generated ID

// Create profile with same userId
await UserService.createUserProfile({
  userId,
  firstName,
  lastName
});
```

### Error Handling

**Graceful Degradation:**
```typescript
try {
  const authUser = await authServiceClient.verifyToken(token);
  if (authUser) {
    email = authUser.email;
  }
} catch (error) {
  console.warn('Auth Service unavailable, using fallback');
  email = `${userId}@system.local`; // Fallback
}
```

### Timeout Configuration

```typescript
const response = await axios.get(authServiceUrl, {
  timeout: 5000 // 5 second timeout
});
```

## 🖼️ Storage Service Integration

### Purpose

- Upload/delete avatars
- Generate avatar URLs (small, medium, large)

### Integration Points

#### Avatar Upload

**Flow:**
```
User uploads avatar
    ↓
ProfileController receives file
    ↓
Forward to Storage Service
    ↓
Storage Service processes:
  - Resize images (small, medium, large)
  - Upload to cloud storage
  - Return URLs
    ↓
Update user profile
  - Set avatarUrl
  - Store metadata
```

**Implementation:**
```typescript
const formData = new FormData();
formData.append('avatar', file.buffer, {
  filename: file.originalname,
  contentType: file.mimetype
});

const storageResponse = await axios.post(
  `${storageServiceUrl}/api/avatars/upload`,
  formData,
  {
    headers: {
      ...formData.getHeaders(),
      'Authorization': authToken
    }
  }
);

const avatarUrls = storageResponse.data.data.urls;

await prisma.userProfile.update({
  where: { userId },
  data: {
    avatarUrl: avatarUrls.medium,
    metadata: { avatarUrls }
  }
});
```

#### Avatar Deletion

```typescript
await axios.delete(
  `${storageServiceUrl}/api/avatars/${userId}`,
  {
    headers: { Authorization: authToken }
  }
);

await prisma.userProfile.update({
  where: { userId },
  data: { avatarUrl: null }
});
```

## 🔐 Service Authentication

### Service Tokens

Inter-service calls sử dụng service tokens:

**Headers:**
```http
X-Service-Token: <service-secret-token>
X-Service-Name: <calling-service-name>
```

**Middleware:**
```typescript
export const authenticateService = (req, res, next) => {
  const serviceToken = req.headers['x-service-token'];
  const serviceName = req.headers['x-service-name'];

  if (serviceToken !== config.serviceToken) {
    return res.status(403).json({ error: 'Invalid service token' });
  }

  console.log(`Service call: ${serviceName} → user-service`);
  next();
};
```

### Usage Example

```typescript
// Storage Service calls User Service
await axios.get('http://localhost:7002/api/users/user-123', {
  headers: {
    'X-Service-Token': process.env.SERVICE_TOKEN,
    'X-Service-Name': 'storage-service'
  }
});
```

## ⚡ Performance Optimization

### Request Batching

```typescript
// ❌ Bad: Multiple requests
for (const userId of userIds) {
  await axios.get(`/api/users/${userId}`);
}

// ✅ Good: Batch request
await axios.post('/api/users/batch', {
  userIds: ['user-1', 'user-2', 'user-3']
});
```

### Caching Strategy

**Permission Cache:**
- TTL: 5 minutes
- Invalidate on role change
- Reduce Auth Service calls

**Profile Cache:**
- Client-side caching
- ETag support (future)

### Timeouts

```typescript
const TIMEOUT_CONFIG = {
  authService: 5000,      // 5 seconds
  storageService: 30000,  // 30 seconds (file upload)
  database: 10000         // 10 seconds
};
```

## 🚨 Error Handling

### Retry Logic

```typescript
async function callWithRetry(fn, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await wait(1000 * (i + 1)); // Exponential backoff
    }
  }
}
```

### Circuit Breaker (Future)

```typescript
// Prevent cascading failures
if (authServiceFailureCount > threshold) {
  useCircuitBreaker = true;
  returnCachedData();
}
```

## 📊 Monitoring

### Metrics to Track

- Auth Service response time
- Auth Service availability
- Storage Service response time
- Failed service calls
- Token verification rate
- Cache hit rate

### Health Checks

```typescript
// User Service health
GET /api/health

// Includes:
- Database connection status
- Auth Service connectivity
- Storage Service connectivity
```

## 🔍 Troubleshooting

### Auth Service Unavailable

**Symptoms:**
- 401 errors for all requests
- "Auth service is down" logs

**Resolution:**
1. Check Auth Service status (Port 7001)
2. Verify SERVICE_TOKEN
3. Check network connectivity

### Storage Service Unavailable

**Symptoms:**
- Avatar upload fails
- 500 errors on upload endpoints

**Resolution:**
1. Check Storage Service status (Port 7003)
2. Verify storage credentials
3. Check file size limits

### Service Token Mismatch

**Symptoms:**
- 403 "Invalid service token"
- Inter-service calls fail

**Resolution:**
1. Verify SERVICE_TOKEN in .env
2. Ensure all services use same token
3. Restart services after token change

## Code Examples

### Safe Auth Service Call

```typescript
async function safeAuthCall(fn) {
  try {
    return await fn();
  } catch (error) {
    if (error.response?.status === 401) {
      console.warn('Token invalid');
      return null;
    }
    
    if (error.code === 'ECONNREFUSED') {
      console.error('Auth Service unavailable');
      return null;
    }
    
    throw error;
  }
}

// Usage
const user = await safeAuthCall(() => 
  authServiceClient.verifyToken(token)
);
```

### Service Health Check

```typescript
async function checkServicesHealth() {
  const health = {
    auth: false,
    storage: false,
    database: false
  };

  try {
    await axios.get('http://localhost:7001/health', { timeout: 3000 });
    health.auth = true;
  } catch (error) {
    console.error('Auth Service down');
  }

  try {
    await axios.get('http://localhost:7003/health', { timeout: 3000 });
    health.storage = true;
  } catch (error) {
    console.error('Storage Service down');
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    health.database = true;
  } catch (error) {
    console.error('Database connection failed');
  }

  return health;
}
```

