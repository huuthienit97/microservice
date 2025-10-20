# Auth Service - Authentication & Authorization

## Tổng quan

**Auth Service** là dịch vụ xác thực và phân quyền trung tâm của hệ thống microservice, cung cấp các tính năng bảo mật toàn diện bao gồm JWT authentication, Google OAuth, email verification và session management.

### Thông tin cơ bản

- **Port**: 7001
- **Database**: `auth-services` (NeonDB PostgreSQL)
- **Status**: ✅ Production Ready
- **Version**: 1.0.0
- **Dependencies**: 
  - Auth Service ⇄ User Service (Inter-service communication)
  - Google OAuth 2.0 integration

## Tính năng chính

### 1. Xác thực (Authentication)

#### Local Authentication
- **User Registration**: Đăng ký tài khoản với email/password
- **User Login**: Đăng nhập với email/password
- **Token Refresh**: Tự động refresh JWT tokens
- **Session Management**: Quản lý phiên đăng nhập đa thiết bị
- **Password Reset**: Quên mật khẩu và đặt lại

#### OAuth Integration
- **Google OAuth 2.0**: Đăng nhập với Google account
- **OAuth Flows**: 
  - Server-side authorization code flow
  - Client-side ID token flow
- **Account Linking**: Liên kết/hủy liên kết Google account

### 2. Email Verification

- **Email Verification**: Xác thực địa chỉ email
- **Resend Verification**: Gửi lại email xác thực
- **Token Expiration**: Token verification có thời hạn

### 3. Password Management

- **Forgot Password**: Yêu cầu reset password
- **Reset Password**: Đặt lại password với token
- **Change Password**: Thay đổi password cho user đã đăng nhập
- **Token Verification**: Kiểm tra tính hợp lệ của reset token

### 4. User Management

- **Get Current User**: Lấy thông tin user đang đăng nhập
- **Get User by ID**: Lấy thông tin user theo ID (Admin/Inter-service)
- **Change Email**: Thay đổi địa chỉ email

### 5. Session Management

- **Multiple Sessions**: Hỗ trợ đăng nhập đồng thời nhiều thiết bị
- **Session Tracking**: Theo dõi tất cả phiên đăng nhập
- **Session Revocation**: Thu hồi phiên đăng nhập cụ thể
- **Revoke All Sessions**: Thu hồi tất cả phiên (trừ phiên hiện tại)

## API Endpoints

### Public Endpoints (No Authentication)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Đăng ký người dùng mới |
| POST | `/api/auth/login` | Đăng nhập |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/verify-email` | Xác thực email với token |
| POST | `/api/auth/resend-verification` | Gửi lại email verification |
| POST | `/api/auth/forgot-password` | Yêu cầu reset password |
| POST | `/api/auth/reset-password` | Reset password với token |
| GET | `/api/auth/verify-reset-token/:token` | Verify reset token |
| GET | `/api/auth/google` | Khởi tạo Google OAuth |
| GET | `/api/auth/google/callback` | Google OAuth callback (redirect) |
| POST | `/api/auth/google/callback` | Google OAuth callback (API) |
| POST | `/api/auth/google/token` | Authenticate với Google ID token |

### Protected Endpoints (Authentication Required)

| Method | Endpoint | Description | Admin Only |
|--------|----------|-------------|------------|
| GET | `/api/auth/me` | Lấy thông tin user hiện tại | ❌ |
| GET | `/api/auth/users/:userId` | Lấy thông tin user theo ID | ✅ |
| POST | `/api/auth/logout` | Đăng xuất | ❌ |
| PUT | `/api/auth/email` | Thay đổi email | ❌ |
| PUT | `/api/auth/password` | Thay đổi password | ❌ |
| POST | `/api/auth/send-verification` | Gửi email verification | ❌ |
| GET | `/api/auth/sessions` | Lấy danh sách sessions | ❌ |
| DELETE | `/api/auth/sessions/:sessionId` | Thu hồi session cụ thể | ❌ |
| POST | `/api/auth/sessions/revoke-all` | Thu hồi tất cả sessions | ❌ |
| DELETE | `/api/auth/google/unlink` | Hủy liên kết Google account | ❌ |

### Health Check Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Basic health check |
| GET | `/health/detailed` | Detailed health với metrics |

## Database Schema

Auth Service sử dụng **8 tables** trong database `auth-services`:

### 1. Organization
**Mục đích**: Master data về tổ chức (replicated từ User Service)

```prisma
model Organization {
  id           String     @id @default(cuid())
  name         String
  slug         String     @unique
  description  String?
  logo         String?
  settings     Json       @default("{}")
  subscription String     @default("free")
  isActive     Boolean    @default(true)
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
  deletedAt    DateTime?
  
  users        User[]
  userSessions UserSession[]
  auditLogs    AuditLog[]
}
```

### 2. User
**Mục đích**: Thông tin người dùng và credentials

```prisma
model User {
  id                 String              @id @default(cuid())
  email              String              @unique
  username           String              @unique
  firstName          String
  lastName           String
  password           String?             // Optional for OAuth users
  avatar             String?
  isActive           Boolean             @default(true)
  isVerified         Boolean             @default(false)
  emailVerifiedAt    DateTime?
  lastLoginAt        DateTime?
  organizationId     String?
  
  // OAuth fields
  googleId           String?             @unique
  authProvider       String              @default("local")
  isOAuthUser        Boolean             @default(false)
  
  createdAt          DateTime            @default(now())
  updatedAt          DateTime            @updatedAt
  deletedAt          DateTime?
  
  // Relations
  organization       Organization?       @relation(fields: [organizationId], references: [id])
  auditLogs          AuditLog[]
  emailVerifications EmailVerification[]
  passwordResets     PasswordReset[]
  refreshTokens      RefreshToken[]
  userSessions       UserSession[]
}
```

**Indexes**:
- `email`, `username`, `organizationId`, `isActive`, `googleId`, `authProvider`

### 3. RefreshToken
**Mục đích**: Quản lý refresh tokens

```prisma
model RefreshToken {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  expiresAt DateTime
  isRevoked Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

### 4. PasswordReset
**Mục đích**: Tokens để reset password

```prisma
model PasswordReset {
  id        String   @id @default(cuid())
  email     String
  token     String   @unique
  expiresAt DateTime
  isUsed    Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  user      User     @relation(fields: [email], references: [email], onDelete: Cascade)
}
```

### 5. EmailVerification
**Mục đích**: Tokens để verify email

```prisma
model EmailVerification {
  id        String   @id @default(cuid())
  email     String
  token     String   @unique
  expiresAt DateTime
  isUsed    Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  user      User     @relation(fields: [email], references: [email], onDelete: Cascade)
}
```

### 6. UserSession
**Mục đích**: Quản lý sessions đa thiết bị

```prisma
model UserSession {
  id             String   @id @default(cuid())
  sessionId      String   @unique
  userId         String
  organizationId String?
  data           Json
  expiresAt      DateTime
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  user           User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  organization   Organization? @relation(fields: [organizationId], references: [id])
}
```

### 7. AuditLog
**Mục đích**: Audit trail cho security events

```prisma
model AuditLog {
  id             String   @id @default(cuid())
  userId         String?
  action         String
  resource       String
  resourceId     String?
  organizationId String?
  details        Json?
  ipAddress      String?
  userAgent      String?
  createdAt      DateTime @default(now())
  user           User?         @relation(fields: [userId], references: [id])
  organization   Organization? @relation(fields: [organizationId], references: [id])
}
```

### 8. SystemLog
**Mục đích**: System-level logging

```prisma
model SystemLog {
  id            String   @id @default(cuid())
  level         String
  message       String
  service       String   @default("auth-service")
  correlationId String?
  metadata      Json?
  createdAt     DateTime @default(now())
}
```

## Google OAuth Integration

### OAuth Configuration

```typescript
// Environment variables required
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:7001/api/auth/google/callback
```

### OAuth Flows

#### 1. Server-side Flow (Authorization Code)
```
1. GET /api/auth/google → Generates OAuth URL
2. User approves on Google → Redirects to callback
3. GET /api/auth/google/callback → Exchanges code for tokens
4. Frontend receives user data + JWT tokens
```

#### 2. Client-side Flow (ID Token)
```
1. Frontend gets ID token from Google
2. POST /api/auth/google/token với idToken
3. Backend verifies token với Google
4. Returns user data + JWT tokens
```

### Account Linking
- Tự động liên kết nếu email trùng khớp
- Cho phép hủy liên kết (yêu cầu có password)
- Bảo vệ account integrity

## Inter-service Communication

### Auth Service → User Service

Auth Service gọi các endpoints của User Service:

| Endpoint | Purpose |
|----------|---------|
| `POST /api/profiles` | Tạo user profile sau khi register |
| `GET /api/profiles/:userId` | Lấy user profile |
| `GET /api/roles/default` | Lấy default role |
| `POST /api/roles/assign` | Gán role cho user |
| `GET /api/:userId/roles` | Lấy roles của user |
| `POST /api/organizations/sync` | Sync organization data |

### User Service → Auth Service

User Service có thể gọi Auth Service để validate tokens.

## Security Features

### 1. Password Security
- **Hashing**: bcrypt với salt rounds = 12
- **Validation**: Minimum 8 characters, có lowercase, uppercase, number
- **Reset Tokens**: UUID v4, expires sau 1 giờ

### 2. JWT Tokens
- **Access Token**: Expires sau 15 phút
- **Refresh Token**: Expires sau 7 ngày
- **Algorithm**: HS256 (HMAC SHA-256)
- **Payload**: userId, email, roles, organizationId

### 3. Rate Limiting
- **Window**: 15 phút
- **Max Requests**: 100 requests/IP
- **Scope**: Tất cả `/api/*` endpoints

### 4. Session Security
- **Session ID**: UUID v4
- **Expiration**: Configurable per session
- **Revocation**: Immediate effect
- **Device Tracking**: userAgent, IP logging

### 5. OAuth Security
- **State Parameter**: CSRF protection
- **Token Verification**: Google ID token verification
- **Scope Minimal**: Chỉ request cần thiết (email, profile)

## Middleware

### 1. authenticateToken
**File**: `src/middleware/auth.middleware.ts`

Validates JWT tokens và injects user data vào request.

```typescript
req.user = {
  userId: string,
  email: string,
  organizationId?: string
}
```

### 2. Validation Middleware
Sử dụng `express-validator` cho input validation:
- `registerValidation`
- `loginValidation`
- `refreshTokenValidation`
- `changeEmailValidation`
- `changePasswordValidation`
- `emailVerificationValidation`
- `resendVerificationValidation`
- `forgotPasswordValidation`
- `resetPasswordValidation`
- `googleCallbackValidation`
- `googleIdTokenValidation`

## Configuration

### Environment Variables

```env
# Server
PORT=7001
HOST=0.0.0.0
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/auth-services?sslmode=require
DIRECT_URL=postgresql://user:pass@host/auth-services?sslmode=require

# JWT
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
JWT_REFRESH_SECRET=your-super-secret-refresh-key-minimum-32-characters
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:7001/api/auth/google/callback

# CORS
CORS_ORIGIN=http://localhost:3001,http://localhost:3000

# Redis (Optional)
REDIS_HOST=localhost
REDIS_PORT=6379

# Email Service
EMAIL_FROM=noreply@yourapp.com
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# User Service
USER_SERVICE_URL=http://localhost:7002
USER_SERVICE_SECRET=shared-secret-key
```

## Development

### Start Service

```bash
# Development mode
npm run dev

# Production build
npm run build
npm start

# Database operations
npm run db:migrate
npm run db:generate
npm run db:seed
npm run db:studio
```

### Testing

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage

# Debug mode
npm run test:debug
```

## Swagger Documentation

**Swagger UI**: http://localhost:7001/api-docs

**OpenAPI JSON**: http://localhost:7001/api-docs.json

### Features
- ✅ Interactive API testing
- ✅ Request/Response schemas
- ✅ Authentication support (Bearer token)
- ✅ Error examples
- ✅ Complete endpoint documentation

## Error Handling

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {} // Optional, only in development
  }
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `USER_ALREADY_EXISTS` | 409 | Email đã được đăng ký |
| `INVALID_CREDENTIALS` | 400 | Email/password không đúng |
| `INVALID_REFRESH_TOKEN` | 400 | Refresh token không hợp lệ |
| `TOKEN_EXPIRED` | 401 | Access token đã hết hạn |
| `INVALID_TOKEN` | 401 | Token không hợp lệ |
| `EMAIL_NOT_VERIFIED` | 403 | Email chưa được verify |
| `USER_NOT_FOUND` | 404 | User không tồn tại |
| `INVALID_PASSWORD` | 400 | Password hiện tại không đúng |
| `EMAIL_ALREADY_EXISTS` | 400 | Email đã được sử dụng |
| `RATE_LIMITED` | 429 | Quá nhiều requests |
| `OAUTH_NOT_CONFIGURED` | 500 | Google OAuth chưa được cấu hình |

## Monitoring & Logging

### Health Checks

**Basic Health Check**:
```bash
curl http://localhost:7001/health
```

**Detailed Health Check**:
```bash
curl http://localhost:7001/health/detailed
```

Response includes:
- Service status
- Database connection
- Memory usage
- Uptime
- Response time

### Logging

Service sử dụng `morgan` cho HTTP logging:
- **Development**: `combined` format
- **Production**: `combined` format với rotation

### Graceful Shutdown

Service xử lý SIGTERM/SIGINT signals:
1. Stop accepting new requests
2. Close database connections
3. Exit cleanly

## Best Practices

### 1. Token Management
- **Luôn sử dụng HTTPS** trong production
- **Store tokens securely**: HttpOnly cookies hoặc secure storage
- **Implement token rotation**: Refresh tokens trước khi expire
- **Revoke tokens khi logout**: Clear tất cả sessions

### 2. Password Policy
- **Minimum 8 characters**
- **Require complexity**: Lowercase + Uppercase + Number
- **Prevent common passwords**: Implement blacklist
- **Force password change**: Sau security breach

### 3. Security Headers
- **Helmet.js**: CSP, HSTS, X-Frame-Options
- **CORS**: Whitelist specific origins
- **Rate Limiting**: Prevent brute force attacks

### 4. Audit Logging
- **Log all authentication events**
- **Track failed login attempts**
- **Monitor suspicious activities**
- **Retain logs for compliance**

## Performance Optimization

### 1. Database Indexes
- ✅ Email, username (unique login)
- ✅ organizationId (multi-tenant queries)
- ✅ googleId (OAuth lookups)
- ✅ Token fields (verification/reset)

### 2. Caching Strategy
- **JWT Validation**: In-memory cache
- **User Data**: Redis cache (optional)
- **Session Data**: Redis store

### 3. Connection Pooling
- **Prisma Client**: Shared instance
- **Connection Limits**: Configure based on load

## Migration Notes

### From Monolith to Microservice
1. ✅ Separated database (`auth-services`)
2. ✅ Independent deployment
3. ✅ Inter-service communication với User Service
4. ✅ Replicated organization data

### Database Migrations
```bash
# Create migration
npx prisma migrate dev --name migration_name

# Deploy to production
npx prisma migrate deploy

# Reset database (DEV ONLY)
npx prisma migrate reset
```

## Troubleshooting

### Common Issues

**1. Database Connection Error**
```bash
# Check DATABASE_URL
echo $DATABASE_URL

# Test connection
npx prisma db pull
```

**2. Google OAuth Not Working**
- Verify `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET`
- Check redirect URI matches Google Console
- Ensure Google OAuth is enabled

**3. JWT Token Invalid**
- Check `JWT_SECRET` matches across restarts
- Verify token hasn't expired
- Ensure correct Bearer format: `Bearer <token>`

**4. Rate Limit Errors**
- Check if IP is being throttled
- Review rate limit configuration
- Implement retry logic in client

## Related Documentation

- [User Service Documentation](./user-service.md)
- [RBAC System](../03-rbac/advanced-rbac-system.md)
- [Architecture Overview](../01-architecture/architecture-overview.md)
- [Frontend Integration](../04-implementation/frontend-client-integration.md)

