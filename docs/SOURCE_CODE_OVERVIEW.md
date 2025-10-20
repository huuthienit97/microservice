# 📖 Tổng quan Source Code - Microservice Project

> **Phân tích chi tiết cấu trúc source code, patterns, và best practices được sử dụng trong hệ thống**

## 📋 Mục lục

- [1. Tổng quan Dự án](#1-tổng-quan-dự-án)
- [2. Tech Stack & Dependencies](#2-tech-stack--dependencies)
- [3. Cấu trúc Project](#3-cấu-trúc-project)
- [4. Backend Services Architecture](#4-backend-services-architecture)
- [5. Frontend Architecture](#5-frontend-architecture)
- [6. Database Schema](#6-database-schema)
- [7. Authentication & Authorization](#7-authentication--authorization)
- [8. Code Patterns & Best Practices](#8-code-patterns--best-practices)
- [9. API Design](#9-api-design)
- [10. Inter-Service Communication](#10-inter-service-communication)

---

## 1. Tổng quan Dự án

### 🎯 Mô tả
Hệ thống microservice enterprise-grade với 9 backend services và 1 frontend application, được xây dựng hoàn toàn bằng TypeScript.

### 📊 Thống kê Dự án

```yaml
Total Applications: 10 (9 backend + 1 frontend)
Total Database Tables: 93 tables
Total API Endpoints: 250+ endpoints
Lines of Code: ~50,000+ lines
Language: TypeScript 100%
Database: NeonDB PostgreSQL (Separated per service)
Architecture Pattern: Microservices + Database per Service
```

### 🚀 Services Matrix

| # | Service | Port | Database | Tables | Lines | Status |
|---|---------|------|----------|--------|-------|--------|
| 1 | Auth Service | 7001 | auth-services | 8 | ~2,500 | ✅ Production |
| 2 | User Service | 7002 | usersdb | 9 | ~4,000 | ✅ Production |
| 3 | Storage Service | 7003 | storagedb | 7 | ~3,500 | ✅ Production |
| 4 | Blog Service | 7004 | blogdb | 13 | ~5,000 | ✅ Production |
| 5 | P-Point Service | 7009 | ppointdb | 7 | ~3,000 | ✅ Production |
| 6 | NFT Service | 7010 | nftdb | 15 | ~6,000 | ✅ Production |
| 7 | Challenge Service | 7011 | eggymondb | 19 | ~8,000 | ✅ Production |
| 8 | Payment Service | 7013 | paymentdb | 4 | ~2,000 | ✅ Production |
| 9 | Wallet Service | 7015 | walletdb | 11 | ~4,500 | ✅ Production |
| 10 | NextJS Client | 3001 | - | - | ~10,000 | ✅ Production |

---

## 2. Tech Stack & Dependencies

### 🔧 Backend Stack

#### Core Technologies
```json
{
  "runtime": "Node.js 18+",
  "language": "TypeScript 5.3+",
  "framework": "Express.js 4.18+",
  "orm": "Prisma 5.7+",
  "database": "PostgreSQL (NeonDB Serverless)"
}
```

#### Key Dependencies (Per Service)

**Authentication & Security:**
```json
{
  "jsonwebtoken": "^9.0.2",      // JWT token management
  "bcryptjs": "^2.4.3",          // Password hashing
  "helmet": "^7.1.0",            // Security headers
  "cors": "^2.8.5",              // CORS handling
  "express-rate-limit": "^7.1.5" // Rate limiting
}
```

**Database & ORM:**
```json
{
  "@prisma/client": "^5.7.1",    // Prisma ORM client
  "prisma": "^5.7.1"             // Prisma CLI
}
```

**Validation & Documentation:**
```json
{
  "joi": "^17.11.0",             // Input validation
  "swagger-ui-express": "^5.0.0", // API documentation
  "swagger-jsdoc": "^6.2.8"      // Swagger spec generation
}
```

**HTTP & Utilities:**
```json
{
  "axios": "^1.6.2",             // HTTP client
  "morgan": "^1.10.0",           // HTTP logging
  "compression": "^1.7.4",       // Response compression
  "dotenv": "^16.3.1"            // Environment variables
}
```

**Blockchain (NFT/Payment/Wallet Services):**
```json
{
  "ethers": "^6.12.0",           // Ethereum interaction
  "web3": "^4.5.0"               // Alternative blockchain lib
}
```

### 🌐 Frontend Stack

#### Core Technologies
```json
{
  "framework": "Next.js 14.2",
  "router": "App Router",
  "language": "TypeScript 5+",
  "styling": "Tailwind CSS 3.4+"
}
```

#### Key Dependencies

**React & Next.js:**
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "next": "^14.2.0",
  "next-intl": "^3.7.0"          // Internationalization
}
```

**UI Components:**
```json
{
  "@headlessui/react": "^2.2.0", // Headless UI components
  "@heroicons/react": "^2.0.18", // Hero icons
  "lucide-react": "^0.298.0"     // Lucide icons
}
```

**Forms & Editor:**
```json
{
  "@ckeditor/ckeditor5-react": "^6.2.0", // Rich text editor
  "react-hook-form": "^7.49.2"           // Form handling
}
```

**HTTP & State:**
```json
{
  "axios": "^1.6.5",             // HTTP client
  "react-hot-toast": "^2.4.1",   // Toast notifications
  "swr": "^2.2.4"                // Data fetching & caching
}
```

**Styling:**
```json
{
  "tailwindcss": "^3.4.1",
  "@tailwindcss/forms": "^0.5.7",
  "autoprefixer": "^10.4.17",
  "postcss": "^8.4.33"
}
```

---

## 3. Cấu trúc Project

### 📁 Root Structure

```
microservice-project/
├── client/                    # Frontend NextJS application
├── services/                  # Backend microservices (9 services)
├── packages/                  # Shared packages
│   └── shared/               # Common utilities & types
├── docs/                     # Documentation (16 sections)
├── scripts/                  # Utility scripts
├── test/                     # Test files & utilities
├── package.json              # Root workspace config
├── jest.config.js            # Jest test configuration
└── README.md                 # Main documentation
```

### 🔧 Service Structure (Standard Pattern)

Mỗi backend service tuân theo cấu trúc chuẩn:

```
services/[service-name]/
├── src/
│   ├── config/              # Configuration files
│   │   ├── index.ts         # Main config
│   │   └── swagger.ts       # Swagger documentation
│   ├── types/               # TypeScript type definitions
│   │   └── swagger.types.ts # Swagger types
│   ├── middleware/          # Express middleware
│   │   ├── auth.middleware.ts
│   │   └── validation.middleware.ts
│   ├── services/            # Business logic layer
│   │   ├── [feature].service.ts
│   │   └── [client].client.ts (Service-to-service)
│   ├── controllers/         # HTTP request handlers
│   │   └── [feature].controller.ts
│   ├── routes/              # Route definitions
│   │   └── [feature].routes.ts
│   └── index.ts             # Application entry point
├── prisma/
│   ├── schema.prisma        # Database schema
│   ├── migrations/          # Database migrations
│   └── seed.ts              # Database seeding
├── package.json             # Service dependencies
├── tsconfig.json            # TypeScript config
└── README.md                # Service documentation
```

### 🌐 Client Structure (NextJS)

```
client/
├── public/                   # Static assets
│   ├── images/
│   ├── fonts/
│   └── favicon.ico
├── src/
│   ├── app/                  # Next.js App Router
│   │   ├── [locale]/        # Internationalization
│   │   │   ├── admin/       # Admin pages
│   │   │   ├── auth/        # Authentication pages
│   │   │   ├── blog/        # Blog pages
│   │   │   ├── dashboard/   # User dashboard
│   │   │   ├── profile/     # User profile
│   │   │   └── layout.tsx   # Root layout
│   │   ├── globals.css      # Global styles
│   │   └── layout.tsx       # App layout
│   ├── components/          # React components
│   │   ├── ui/             # Base UI components
│   │   ├── admin/          # Admin components
│   │   ├── auth/           # Auth components
│   │   ├── blog/           # Blog components
│   │   ├── storage/        # Storage components
│   │   └── organization/   # Organization components
│   ├── contexts/            # React contexts
│   │   ├── AuthContext.tsx
│   │   ├── NotificationContext.tsx
│   │   └── ThemeContext.tsx
│   ├── hooks/               # Custom React hooks
│   │   └── useStorage.ts
│   ├── lib/                 # Utility libraries
│   │   ├── auth.service.ts
│   │   ├── user.service.ts
│   │   ├── blog.service.ts
│   │   └── utils.ts
│   ├── types/               # TypeScript types
│   │   ├── auth.ts
│   │   └── storage.ts
│   ├── messages/            # i18n translations
│   │   ├── en.json
│   │   └── vi.json
│   ├── i18n/               # i18n configuration
│   │   ├── config.ts
│   │   └── request.ts
│   └── middleware.ts        # Next.js middleware
├── tailwind.config.js       # Tailwind CSS config
├── next.config.js           # Next.js config
├── package.json             # Frontend dependencies
└── tsconfig.json            # TypeScript config
```

---

## 4. Backend Services Architecture

### 🏗️ Layered Architecture

Tất cả backend services tuân theo **Layered Architecture Pattern**:

```
┌─────────────────────────────────────┐
│         HTTP Layer (Routes)         │  ← API Endpoints
├─────────────────────────────────────┤
│      Controller Layer               │  ← Request Handling
├─────────────────────────────────────┤
│      Service Layer (Business)       │  ← Business Logic
├─────────────────────────────────────┤
│      Repository Layer (Prisma)      │  ← Data Access
├─────────────────────────────────────┤
│         Database (NeonDB)           │  ← PostgreSQL
└─────────────────────────────────────┘
```

### 📝 Code Example: Service Entry Point

**Auth Service - `src/index.ts`:**

```typescript
// 1. IMPORTS & SETUP
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '../prisma/generated/client';
import { config, validateConfig } from './config';
import { setupSwagger } from './config/swagger';

// 2. VALIDATE CONFIGURATION
validateConfig();

// 3. INITIALIZE APP & DATABASE
const app = express();
const prisma = new PrismaClient();

// 4. MIDDLEWARE SETUP
app.use(helmet({ /* security config */ }));
app.use(cors({ /* CORS config */ }));
app.use(rateLimit({ /* rate limiting */ }));
app.use(express.json({ limit: '10mb' }));
app.use(compression());
app.use(morgan('combined'));

// 5. SWAGGER DOCUMENTATION
setupSwagger(app);

// 6. HEALTH CHECK ROUTES
app.get('/health', async (req, res) => {
  // Database check + response
});

// 7. API ROUTES
import authRoutes from './routes/auth.routes.simple';
app.use('/api/auth', authRoutes);

// 8. ERROR HANDLING
app.use('*', (req, res) => { /* 404 handler */ });
app.use((error, req, res, next) => { /* Global error handler */ });

// 9. GRACEFUL SHUTDOWN
process.on('SIGINT', async () => { /* shutdown logic */ });
process.on('SIGTERM', async () => { /* shutdown logic */ });

// 10. START SERVER
const server = app.listen(config.port, config.host, () => {
  console.log(`🚀 Auth Service running on port ${config.port}`);
});
```

### 🔄 Service Layer Pattern

**Example: User Service Business Logic**

```typescript
// services/user.service.simple.ts
import { PrismaClient } from '../prisma/generated/client';
import bcrypt from 'bcryptjs';

export class UserService {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  // Business Logic Methods
  async getUserById(userId: string) {
    return await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        organization: true,
        roles: { include: { role: true } }
      }
    });
  }

  async createUser(data: CreateUserDto) {
    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, 12);
    
    // Create user
    return await this.prisma.user.create({
      data: {
        ...data,
        password: hashedPassword
      }
    });
  }

  // More business methods...
}
```

### 🛡️ Middleware Pattern

**Auth Middleware Example:**

```typescript
// middleware/auth.middleware.ts
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    organizationId?: string;
  };
}

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Extract token from header
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'NO_TOKEN',
          message: 'Authentication token is required'
        }
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    // Attach user to request
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      organizationId: decoded.organizationId
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired token'
      }
    });
  }
};
```

### 🚦 Route Pattern

**Example: Auth Routes**

```typescript
// routes/auth.routes.simple.ts
import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.simple';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();
const authController = new AuthController();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 */
router.post('/register', authController.register);

router.post('/login', authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authenticateToken, authController.logout);
router.get('/me', authenticateToken, authController.getCurrentUser);

export default router;
```

---

## 5. Frontend Architecture

### ⚛️ Component Architecture

Frontend sử dụng **Component-based Architecture** với React + Next.js:

```
Components Hierarchy:
├── Pages (app/[locale]/**/page.tsx)
│   ├── Layouts (layout.tsx)
│   │   ├── Navigation
│   │   ├── Sidebar
│   │   └── Footer
│   └── Feature Components
│       ├── UI Components (components/ui/)
│       ├── Feature Components (components/[feature]/)
│       └── Admin Components (components/admin/)
```

### 🎯 Context Pattern

**Auth Context Implementation:**

```typescript
// contexts/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Initialize auth on mount
  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Auth initialization failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials: LoginRequest) => {
    const response = await authService.login(credentials);
    setUser(response.user);
    setIsAuthenticated(true);
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
```

### 🔧 Service Layer (Frontend)

**API Service Pattern:**

```typescript
// lib/auth.service.ts
import axios from 'axios';

const AUTH_SERVICE_URL = process.env.NEXT_PUBLIC_AUTH_SERVICE_URL || 'http://localhost:7001';

class AuthService {
  private apiClient = axios.create({
    baseURL: AUTH_SERVICE_URL,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  constructor() {
    // Add request interceptor for auth token
    this.apiClient.interceptors.request.use((config) => {
      const token = this.getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Add response interceptor for error handling
    this.apiClient.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // Try to refresh token
          await this.refreshToken();
        }
        return Promise.reject(error);
      }
    );
  }

  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.apiClient.post('/api/auth/login', credentials);
    
    if (response.data.success && response.data.data.token) {
      this.setToken(response.data.data.token);
      if (response.data.data.refreshToken) {
        this.setRefreshToken(response.data.data.refreshToken);
      }
    }
    
    return response.data.data;
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.apiClient.get('/api/auth/me');
    return response.data.data;
  }

  // Token management
  getToken(): string | null {
    return localStorage.getItem('token');
  }

  setToken(token: string): void {
    localStorage.setItem('token', token);
  }

  clearAuth(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
  }
}

export const authService = new AuthService();
```

### 🎨 Component Example

**Blog List Component:**

```typescript
// components/blog/BlogList.tsx
'use client';

import { useState, useEffect } from 'react';
import { blogService } from '@/lib/blog.service';
import { useAuth } from '@/contexts/AuthContext';

interface Blog {
  id: string;
  title: string;
  content: string;
  author: {
    firstName: string;
    lastName: string;
  };
  createdAt: string;
}

export function BlogList() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    loadBlogs();
  }, []);

  const loadBlogs = async () => {
    try {
      setLoading(true);
      const data = await blogService.getBlogs({ page: 1, limit: 10 });
      setBlogs(data.blogs);
    } catch (error) {
      console.error('Failed to load blogs:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-4">
      {blogs.map(blog => (
        <article key={blog.id} className="p-4 border rounded-lg">
          <h2 className="text-2xl font-bold">{blog.title}</h2>
          <p className="text-gray-600">
            By {blog.author.firstName} {blog.author.lastName}
          </p>
          <div dangerouslySetInnerHTML={{ __html: blog.content }} />
        </article>
      ))}
    </div>
  );
}
```

---

## 6. Database Schema

### 🗄️ Schema Pattern

Mỗi service có database schema riêng sử dụng **Prisma ORM**:

**Auth Service Schema Example:**

```prisma
// services/auth-service/prisma/schema.prisma

generator client {
  provider      = "prisma-client-js"
  output        = "./generated/client"
  binaryTargets = ["native", "debian-openssl-3.0.x"]
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

// User Model
model User {
  id                 String              @id @default(cuid())
  email              String              @unique
  username           String              @unique
  firstName          String
  lastName           String
  password           String?             // Optional for OAuth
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
  refreshTokens      RefreshToken[]
  passwordResets     PasswordReset[]
  emailVerifications EmailVerification[]
  userSessions       UserSession[]
  auditLogs          AuditLog[]

  @@index([email])
  @@index([username])
  @@index([organizationId])
  @@map("users")
}

// JWT Refresh Token
model RefreshToken {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  expiresAt DateTime
  isRevoked Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("refresh_tokens")
}

// Password Reset
model PasswordReset {
  id        String   @id @default(cuid())
  email     String
  token     String   @unique
  expiresAt DateTime
  isUsed    Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  user      User     @relation(fields: [email], references: [email], onDelete: Cascade)

  @@map("password_resets")
}

// Email Verification
model EmailVerification {
  id        String   @id @default(cuid())
  email     String
  token     String   @unique
  expiresAt DateTime
  isUsed    Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  user      User     @relation(fields: [email], references: [email], onDelete: Cascade)

  @@map("email_verifications")
}

// User Sessions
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

  @@map("user_sessions")
}
```

### 📊 Database Statistics

| Service | Database | Tables | Relations | Indexes |
|---------|----------|--------|-----------|---------|
| Auth | auth-services | 8 | 15+ | 20+ |
| User | usersdb | 9 | 18+ | 25+ |
| Storage | storagedb | 7 | 12+ | 18+ |
| Blog | blogdb | 13 | 25+ | 35+ |
| P-Point | ppointdb | 7 | 10+ | 15+ |
| NFT | nftdb | 15 | 30+ | 45+ |
| Wallet | walletdb | 11 | 20+ | 30+ |
| Challenge | eggymondb | 19 | 35+ | 50+ |
| Payment | paymentdb | 4 | 6+ | 10+ |
| **Total** | **9 DBs** | **93** | **171+** | **248+** |

---

## 7. Authentication & Authorization

### 🔐 JWT Authentication Flow

```
1. User Login
   ├─> POST /api/auth/login
   ├─> Validate credentials
   ├─> Generate JWT tokens (access + refresh)
   └─> Return tokens + user data

2. Access Protected Resource
   ├─> Include token in Authorization header
   ├─> Middleware validates token
   ├─> Extract user from token
   └─> Attach user to request

3. Token Refresh
   ├─> POST /api/auth/refresh
   ├─> Validate refresh token
   ├─> Generate new access token
   └─> Return new token

4. Logout
   ├─> POST /api/auth/logout
   ├─> Revoke refresh token
   └─> Clear client-side tokens
```

### 🛡️ RBAC Implementation

**Role-Based Access Control với Hierarchical Levels:**

```typescript
// User Service - RBAC System

// Role Levels (0-100)
enum RoleLevel {
  SUPER_ADMIN = 100,     // Full system access
  ADMIN = 90,            // Organization admin
  MANAGER = 70,          // Department manager
  TEAM_LEADER = 50,      // Team leader
  MEMBER = 30,           // Regular member
  GUEST = 10             // Limited access
}

// Permission Checking
async function checkPermission(
  userId: string,
  resource: string,
  action: string
): Promise<boolean> {
  // 1. Get user roles
  const userRoles = await getUserRoles(userId);
  
  // 2. Get role permissions
  const permissions = await getRolePermissions(userRoles);
  
  // 3. Check if user has required permission
  return permissions.some(
    perm => perm.resource === resource && perm.action === action
  );
}

// Permission Middleware
export const requirePermission = (resource: string, action: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const hasPermission = await checkPermission(
      req.user!.id,
      resource,
      action
    );
    
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Insufficient permissions'
        }
      });
    }
    
    next();
  };
};
```

### 🔑 OAuth Integration

**Google OAuth Flow:**

```typescript
// Auth Service - Google OAuth

import { OAuth2Client } from 'google-auth-library';

class GoogleOAuthService {
  private client: OAuth2Client;

  constructor() {
    this.client = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
  }

  async verifyToken(token: string) {
    const ticket = await this.client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    
    return ticket.getPayload();
  }

  async handleGoogleLogin(googleToken: string) {
    // 1. Verify Google token
    const googleUser = await this.verifyToken(googleToken);
    
    // 2. Find or create user
    let user = await prisma.user.findUnique({
      where: { googleId: googleUser.sub }
    });
    
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: googleUser.email!,
          username: googleUser.email!.split('@')[0],
          firstName: googleUser.given_name!,
          lastName: googleUser.family_name!,
          googleId: googleUser.sub,
          authProvider: 'google',
          isOAuthUser: true,
          isVerified: true
        }
      });
    }
    
    // 3. Generate JWT tokens
    const tokens = await this.generateTokens(user);
    
    return { user, ...tokens };
  }
}
```

---

## 8. Code Patterns & Best Practices

### 🎯 Design Patterns Used

#### 1. **Layered Architecture**
```
Routes → Controllers → Services → Repositories → Database
```

#### 2. **Dependency Injection**
```typescript
class UserController {
  constructor(
    private userService: UserService,
    private authService: AuthService
  ) {}
}
```

#### 3. **Repository Pattern**
```typescript
class UserRepository {
  async findById(id: string): Promise<User | null> {
    return await prisma.user.findUnique({ where: { id } });
  }
  
  async create(data: CreateUserDto): Promise<User> {
    return await prisma.user.create({ data });
  }
}
```

#### 4. **Service Layer Pattern**
```typescript
class BlogService {
  async createBlog(userId: string, data: CreateBlogDto) {
    // Business logic
    const user = await this.userService.getUser(userId);
    
    // Validation
    if (!user.canCreateBlog) {
      throw new Error('User cannot create blog');
    }
    
    // Create blog
    return await this.blogRepository.create(data);
  }
}
```

#### 5. **Factory Pattern**
```typescript
class ServiceFactory {
  static createAuthService(): AuthService {
    return new AuthService(
      new PrismaClient(),
      new JWTService(),
      new EmailService()
    );
  }
}
```

### ✅ Best Practices

#### 1. **Error Handling**

**Standardized Error Response:**
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

// Usage
res.status(400).json({
  success: false,
  error: {
    code: 'VALIDATION_ERROR',
    message: 'Invalid input data',
    details: validationErrors
  }
});
```

#### 2. **Input Validation**

**Using Joi:**
```typescript
import Joi from 'joi';

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required()
});

// Validation middleware
export const validateLogin = (req, res, next) => {
  const { error } = loginSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: error.details[0].message
      }
    });
  }
  
  next();
};
```

#### 3. **Environment Configuration**

**Typed Configuration:**
```typescript
// config/index.ts
import dotenv from 'dotenv';
dotenv.config();

interface Config {
  environment: 'development' | 'staging' | 'production';
  port: number;
  host: string;
  database: {
    url: string;
    directUrl: string;
  };
  jwt: {
    secret: string;
    accessExpiry: string;
    refreshExpiry: string;
  };
  cors: {
    origin: string[];
    credentials: boolean;
  };
}

export const config: Config = {
  environment: process.env.NODE_ENV as any || 'development',
  port: parseInt(process.env.PORT || '7001'),
  host: process.env.HOST || 'localhost',
  database: {
    url: process.env.DATABASE_URL!,
    directUrl: process.env.DIRECT_URL!
  },
  jwt: {
    secret: process.env.JWT_SECRET!,
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d'
  },
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3001'],
    credentials: true
  }
};

// Validation
export function validateConfig() {
  const required = [
    'DATABASE_URL',
    'JWT_SECRET'
  ];
  
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }
}
```

#### 4. **Logging**

**Structured Logging:**
```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

// Usage
logger.info('User logged in', { userId: user.id });
logger.error('Database connection failed', { error: err.message });
```

#### 5. **Async Error Handling**

**Async Handler Wrapper:**
```typescript
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Usage
router.get('/users/:id', asyncHandler(async (req, res) => {
  const user = await userService.getUser(req.params.id);
  res.json({ success: true, data: user });
}));
```

#### 6. **Database Transactions**

**Prisma Transactions:**
```typescript
async function createBlogWithTags(blogData, tags) {
  return await prisma.$transaction(async (tx) => {
    // Create blog
    const blog = await tx.blog.create({
      data: blogData
    });
    
    // Create tags
    const tagRecords = await Promise.all(
      tags.map(tag => 
        tx.tag.upsert({
          where: { name: tag },
          update: {},
          create: { name: tag }
        })
      )
    );
    
    // Link blog and tags
    await tx.blogTag.createMany({
      data: tagRecords.map(tag => ({
        blogId: blog.id,
        tagId: tag.id
      }))
    });
    
    return blog;
  });
}
```

---

## 9. API Design

### 🌐 RESTful API Standards

**URL Structure:**
```
[METHOD] /api/[resource]/[id?]/[action?]

Examples:
GET    /api/users              # List users
GET    /api/users/:id          # Get user
POST   /api/users              # Create user
PUT    /api/users/:id          # Update user
DELETE /api/users/:id          # Delete user
POST   /api/users/:id/activate # User action
```

**Response Format:**

```typescript
// Success Response
{
  "success": true,
  "data": {
    // Response data
  },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 100
  }
}

// Error Response
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {} // Optional
  }
}
```

### 📚 Swagger Documentation

**Swagger Setup:**
```typescript
// config/swagger.ts
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Auth Service API',
      version: '1.0.0',
      description: 'Authentication & Authorization API'
    },
    servers: [
      {
        url: 'http://localhost:7001',
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    security: [{
      bearerAuth: []
    }]
  },
  apis: ['./src/routes/*.ts']
};

const specs = swaggerJsdoc(options);

export function setupSwagger(app: Express) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
}
```

**Swagger Annotations:**
```typescript
/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: User login
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *                     token:
 *                       type: string
 *       401:
 *         description: Invalid credentials
 */
router.post('/login', authController.login);
```

---

## 10. Inter-Service Communication

### 🔗 Service-to-Service Communication

**HTTP Client Pattern:**

```typescript
// services/user-service.client.ts (in Auth Service)
import axios from 'axios';

class UserServiceClient {
  private baseURL: string;
  private serviceToken: string;

  constructor() {
    this.baseURL = process.env.USER_SERVICE_URL || 'http://localhost:7002';
    this.serviceToken = process.env.INTERNAL_SERVICE_TOKEN!;
  }

  async createUserProfile(userData: CreateProfileDto) {
    try {
      const response = await axios.post(
        `${this.baseURL}/api/profiles`,
        userData,
        {
          headers: {
            'Authorization': `Bearer ${this.serviceToken}`,
            'X-Service-Name': 'auth-service'
          }
        }
      );
      
      return response.data.data;
    } catch (error) {
      console.error('Failed to create user profile:', error);
      throw new Error('User profile creation failed');
    }
  }

  async getUserPermissions(userId: string) {
    try {
      const response = await axios.get(
        `${this.baseURL}/api/users/${userId}/permissions`,
        {
          headers: {
            'Authorization': `Bearer ${this.serviceToken}`
          }
        }
      );
      
      return response.data.data;
    } catch (error) {
      console.error('Failed to get user permissions:', error);
      return [];
    }
  }
}

export const userServiceClient = new UserServiceClient();
```

### 🔄 Integration Example

**User Registration Flow (Cross-Service):**

```typescript
// Auth Service - Register Controller
async register(req: Request, res: Response) {
  try {
    // 1. Create user in Auth DB
    const user = await authService.createUser(req.body);
    
    // 2. Create profile in User Service
    await userServiceClient.createUserProfile({
      userId: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName
    });
    
    // 3. Assign default role in User Service
    await userServiceClient.assignRole(user.id, 'member');
    
    // 4. Initialize storage quota in Storage Service
    await storageServiceClient.createUserQuota(user.id);
    
    // 5. Initialize points in P-Point Service
    await ppointServiceClient.initializePoints(user.id);
    
    // 6. Generate JWT tokens
    const tokens = await authService.generateTokens(user);
    
    res.status(201).json({
      success: true,
      data: {
        user,
        token: tokens.accessToken,
        refreshToken: tokens.refreshToken
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        code: 'REGISTRATION_FAILED',
        message: error.message
      }
    });
  }
}
```

---

## 📈 Kết luận

### ✨ Điểm mạnh của Source Code

1. **Clean Architecture**: Separation of concerns rõ ràng
2. **Type Safety**: Full TypeScript coverage
3. **Scalability**: Microservice architecture dễ scale
4. **Maintainability**: Code structure nhất quán
5. **Documentation**: Swagger cho tất cả APIs
6. **Security**: Multiple layers of security
7. **Testing**: Jest configuration sẵn sàng
8. **Error Handling**: Standardized error responses

### 🎯 Next Steps

**Để hiểu sâu hơn về source code:**

1. **Đọc Service Documentation**: `docs/02-services/`
2. **Xem API Documentation**: Swagger UI cho mỗi service
3. **Chạy Tests**: `npm test` trong mỗi service
4. **Debug Code**: Sử dụng VS Code debugger
5. **Review Database Schema**: `prisma/schema.prisma` files
6. **Study Integration**: Xem inter-service communication patterns

### 📚 Related Documentation

- [Architecture Overview](01-architecture/architecture-overview.md)
- [Service Documentation](02-services/README.md)
- [RBAC System](03-rbac/advanced-rbac-system.md)
- [Implementation Guide](04-implementation/README.md)
- [Client Application](16-client-application/README.md)

---

**Created**: 2024
**Last Updated**: 2024
**Version**: 1.0.0
**Author**: Enterprise Team


