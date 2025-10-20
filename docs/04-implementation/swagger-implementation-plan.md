# 📚 Swagger API Documentation Implementation Plan
## Complete OpenAPI 3.0 Documentation cho Microservice Project

> **🎯 Objective**: Tạo comprehensive API documentation với Swagger UI cho Auth Service và User Service
> **⏱️ Timeline**: 5-7 ngày implementation
> **🚀 Outcome**: Production-ready API documentation với interactive testing

## 📋 **PHASE 1: SETUP SWAGGER INFRASTRUCTURE** (1-2 ngày)

### 1.1 Install Dependencies
```bash
# Auth Service dependencies
cd services/auth-service
npm install swagger-jsdoc swagger-ui-express @types/swagger-jsdoc @types/swagger-ui-express

# User Service dependencies  
cd services/user-service
npm install swagger-jsdoc swagger-ui-express @types/swagger-jsdoc @types/swagger-ui-express
```

### 1.2 Create Swagger Configuration Files

#### Auth Service Swagger Config
```typescript
// services/auth-service/src/config/swagger.ts
import swaggerJsdoc from 'swagger-jsdoc';
import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Auth Service API',
      version: '1.0.0',
      description: 'Authentication and Authorization API với JWT và RBAC',
      contact: {
        name: 'Development Team',
        email: 'dev@company.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:7001',
        description: 'Development server'
      },
      {
        url: 'https://api.production.com',
        description: 'Production server'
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
    }
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/types/*.ts'
  ]
};

export const specs = swaggerJsdoc(options);

export const setupSwagger = (app: Express) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Auth Service API Documentation'
  }));
  
  // JSON endpoint for API spec
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });
};
```

#### User Service Swagger Config
```typescript
// services/user-service/src/config/swagger.ts
import swaggerJsdoc from 'swagger-jsdoc';
import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'User Service API',
      version: '1.0.0',
      description: 'User Management và RBAC System API',
      contact: {
        name: 'Development Team',
        email: 'dev@company.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:7002',
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        },
        serviceAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Service-Token'
        }
      }
    }
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/types/*.ts'
  ]
};

export const specs = swaggerJsdoc(options);
export const setupSwagger = (app: Express) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'User Service API Documentation'
  }));
  
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });
};
```

### 1.3 Integrate Swagger vào Services

#### Update Auth Service Index
```typescript
// services/auth-service/src/index.ts
import { setupSwagger } from './config/swagger';

const app = express();

// ... existing middleware ...

// Setup Swagger documentation
setupSwagger(app);

// ... existing routes ...

console.log('📚 Swagger documentation available at http://localhost:7001/api-docs');
```

#### Update User Service Index
```typescript
// services/user-service/src/index.ts
import { setupSwagger } from './config/swagger';

const app = express();

// ... existing middleware ...

// Setup Swagger documentation
setupSwagger(app);

// ... existing routes ...

console.log('📚 Swagger documentation available at http://localhost:7002/api-docs');
```

## 📋 **PHASE 2: AUTH SERVICE API DOCUMENTATION** (2 ngày)

### 2.1 Define TypeScript Interfaces for Swagger

```typescript
// services/auth-service/src/types/swagger.types.ts

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - id
 *         - email
 *         - firstName
 *         - lastName
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique user identifier
 *         email:
 *           type: string
 *           format: email
 *           description: User email address
 *         firstName:
 *           type: string
 *           description: User first name
 *         lastName:
 *           type: string
 *           description: User last name
 *         organizationId:
 *           type: string
 *           format: uuid
 *           description: Organization the user belongs to
 *         isActive:
 *           type: boolean
 *           description: Whether the user is active
 *         isVerified:
 *           type: boolean
 *           description: Whether the user email is verified
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: User creation timestamp
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: User last update timestamp
 *       example:
 *         id: "123e4567-e89b-12d3-a456-426614174000"
 *         email: "john.doe@example.com"
 *         firstName: "John"
 *         lastName: "Doe"
 *         organizationId: "456e7890-e89b-12d3-a456-426614174001"
 *         isActive: true
 *         isVerified: true
 *         createdAt: "2024-01-15T10:30:00.000Z"
 *         updatedAt: "2024-01-15T10:30:00.000Z"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *         - firstName
 *         - lastName
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: User email address
 *         password:
 *           type: string
 *           minLength: 8
 *           description: User password (minimum 8 characters)
 *         firstName:
 *           type: string
 *           minLength: 2
 *           description: User first name
 *         lastName:
 *           type: string
 *           minLength: 2
 *           description: User last name
 *         organizationId:
 *           type: string
 *           format: uuid
 *           description: Organization ID (optional)
 *       example:
 *         email: "john.doe@example.com"
 *         password: "securePassword123"
 *         firstName: "John"
 *         lastName: "Doe"
 *         organizationId: "456e7890-e89b-12d3-a456-426614174001"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: User email address
 *         password:
 *           type: string
 *           description: User password
 *       example:
 *         email: "john.doe@example.com"
 *         password: "securePassword123"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     AuthResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           description: Request success status
 *         data:
 *           type: object
 *           properties:
 *             user:
 *               $ref: '#/components/schemas/User'
 *             tokens:
 *               type: object
 *               properties:
 *                 accessToken:
 *                   type: string
 *                   description: JWT access token
 *                 refreshToken:
 *                   type: string
 *                   description: JWT refresh token
 *         message:
 *           type: string
 *           description: Response message
 *       example:
 *         success: true
 *         data:
 *           user:
 *             id: "123e4567-e89b-12d3-a456-426614174000"
 *             email: "john.doe@example.com"
 *             firstName: "John"
 *             lastName: "Doe"
 *           tokens:
 *             accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *             refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *         message: "User registered successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: object
 *           properties:
 *             code:
 *               type: string
 *               description: Error code
 *             message:
 *               type: string
 *               description: Error message
 *             details:
 *               type: array
 *               items:
 *                 type: object
 *               description: Validation error details
 *       example:
 *         success: false
 *         error:
 *           code: "VALIDATION_ERROR"
 *           message: "Invalid input data"
 *           details: [
 *             {
 *               field: "email",
 *               message: "Invalid email format"
 *             }
 *           ]
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     HealthResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             service:
 *               type: string
 *               example: "auth-service"
 *             status:
 *               type: string
 *               example: "healthy"
 *             timestamp:
 *               type: string
 *               format: date-time
 *               example: "2024-01-15T10:30:00.000Z"
 *             database:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "connected"
 *                 responseTime:
 *                   type: number
 *                   example: 25
 */
```

### 2.2 Document Auth Routes

```typescript
// services/auth-service/src/routes/auth.routes.simple.ts

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User authentication and authorization endpoints
 */

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 *       500:
 *         description: Service is unhealthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/health', AuthController.health);

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: User already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/register', registerValidation, AuthController.register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: User logged in successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/login', loginValidation, AuthController.login);

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: Valid refresh token
 *             example:
 *               refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                       description: New JWT access token
 *                     refreshToken:
 *                       type: string
 *                       description: New JWT refresh token
 *                 message:
 *                   type: string
 *                   example: "Token refreshed successfully"
 *       401:
 *         description: Invalid or expired refresh token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/refresh', refreshTokenValidation, AuthController.refreshToken);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: Refresh token to invalidate
 *             example:
 *               refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *     responses:
 *       200:
 *         description: User logged out successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Logged out successfully"
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/logout', AuthController.logout);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user information
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *                     profile:
 *                       type: object
 *                       description: User profile from User Service
 *                     roles:
 *                       type: array
 *                       items:
 *                         type: object
 *                       description: User roles and permissions
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/me', AuthController.me);
```

## 📋 **PHASE 3: USER SERVICE API DOCUMENTATION** (2 ngày)

### 3.1 Define User Service Schemas

```typescript
// services/user-service/src/types/swagger.types.ts

/**
 * @swagger
 * components:
 *   schemas:
 *     UserProfile:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         userId:
 *           type: string
 *           format: uuid
 *         firstName:
 *           type: string
 *         lastName:
 *           type: string
 *         displayName:
 *           type: string
 *         bio:
 *           type: string
 *         avatar:
 *           type: string
 *           format: uri
 *         organizationId:
 *           type: string
 *           format: uuid
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *       example:
 *         id: "profile-123"
 *         userId: "user-456"
 *         firstName: "John"
 *         lastName: "Doe"
 *         displayName: "John D."
 *         bio: "Software Developer"
 *         avatar: "https://example.com/avatar.jpg"
 *         organizationId: "org-789"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Role:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         name:
 *           type: string
 *         slug:
 *           type: string
 *         displayName:
 *           type: string
 *         description:
 *           type: string
 *         hierarchyLevel:
 *           type: integer
 *           minimum: 0
 *           maximum: 100
 *         scope:
 *           type: string
 *           enum: [system, organization, team, user]
 *         isDefault:
 *           type: boolean
 *         createdAt:
 *           type: string
 *           format: date-time
 *       example:
 *         id: "role-123"
 *         name: "Manager"
 *         slug: "manager"
 *         displayName: "Team Manager"
 *         description: "Team management access"
 *         hierarchyLevel: 70
 *         scope: "team"
 *         isDefault: false
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Permission:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         name:
 *           type: string
 *         slug:
 *           type: string
 *         description:
 *           type: string
 *         resource:
 *           type: string
 *         action:
 *           type: string
 *       example:
 *         id: "perm-123"
 *         name: "Read User"
 *         slug: "user:read"
 *         description: "View user information"
 *         resource: "user"
 *         action: "read"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Organization:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         name:
 *           type: string
 *         slug:
 *           type: string
 *         description:
 *           type: string
 *         subscription:
 *           type: string
 *           enum: [free, basic, premium, enterprise]
 *         isActive:
 *           type: boolean
 *         createdAt:
 *           type: string
 *           format: date-time
 *       example:
 *         id: "org-123"
 *         name: "Demo Company"
 *         slug: "demo-company"
 *         description: "Demo organization for testing"
 *         subscription: "premium"
 *         isActive: true
 */
```

### 3.2 Document User Service Routes

```typescript
// services/user-service/src/routes/user.routes.simple.ts

/**
 * @swagger
 * tags:
 *   - name: Health
 *     description: Service health monitoring
 *   - name: User Profiles
 *     description: User profile management
 *   - name: Roles & Permissions
 *     description: RBAC system management
 *   - name: Organizations
 *     description: Organization management
 *   - name: Inter-Service
 *     description: Service-to-service communication endpoints
 */

/**
 * @swagger
 * /health:
 *   get:
 *     summary: User Service health check
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     service:
 *                       type: string
 *                       example: "user-service"
 *                     status:
 *                       type: string
 *                       example: "healthy"
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 */

/**
 * @swagger
 * /profiles:
 *   post:
 *     summary: Create user profile (Inter-service)
 *     tags: [Inter-Service, User Profiles]
 *     security:
 *       - serviceAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - firstName
 *               - lastName
 *             properties:
 *               userId:
 *                 type: string
 *                 format: uuid
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               organizationId:
 *                 type: string
 *                 format: uuid
 *             example:
 *               userId: "user-123"
 *               firstName: "John"
 *               lastName: "Doe"
 *               organizationId: "org-456"
 *     responses:
 *       201:
 *         description: User profile created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/UserProfile'
 *                 message:
 *                   type: string
 *                   example: "User profile created successfully"
 */

/**
 * @swagger
 * /profiles/{userId}:
 *   get:
 *     summary: Get user profile by ID
 *     tags: [User Profiles]
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/UserProfile'
 *       404:
 *         description: User profile not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /roles/default:
 *   get:
 *     summary: Get default role for organization
 *     tags: [Inter-Service, Roles & Permissions]
 *     security:
 *       - serviceAuth: []
 *     parameters:
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Organization ID (optional)
 *     responses:
 *       200:
 *         description: Default role retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Role'
 */

/**
 * @swagger
 * /roles/assign:
 *   post:
 *     summary: Assign role to user
 *     tags: [Inter-Service, Roles & Permissions]
 *     security:
 *       - serviceAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - roleId
 *               - organizationId
 *             properties:
 *               userId:
 *                 type: string
 *                 format: uuid
 *               roleId:
 *                 type: string
 *                 format: uuid
 *               organizationId:
 *                 type: string
 *                 format: uuid
 *               assignedBy:
 *                 type: string
 *                 format: uuid
 *             example:
 *               userId: "user-123"
 *               roleId: "role-456"
 *               organizationId: "org-789"
 *               assignedBy: "system"
 *     responses:
 *       200:
 *         description: Role assigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Role assigned successfully"
 */

/**
 * @swagger
 * /{userId}/roles:
 *   get:
 *     summary: Get user roles
 *     tags: [Roles & Permissions]
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: User roles retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       role:
 *                         $ref: '#/components/schemas/Role'
 *                       permissions:
 *                         type: array
 *                         items:
 *                           type: string
 *                         description: List of permission slugs
 */

/**
 * @swagger
 * /organizations:
 *   get:
 *     summary: Get organizations
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     responses:
 *       200:
 *         description: Organizations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Organization'
 */
```

## 📋 **PHASE 4: ADVANCED FEATURES & TESTING** (1-2 ngày)

### 4.1 Add Swagger UI Customization

```typescript
// services/auth-service/src/config/swagger.ts (enhanced)
export const setupSwagger = (app: Express) => {
  const swaggerOptions = {
    explorer: true,
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info .title { color: #3b82f6 }
      .swagger-ui .scheme-container { background: #f8fafc; padding: 20px; border-radius: 8px; }
    `,
    customSiteTitle: 'Auth Service API Documentation',
    customfavIcon: '/favicon.ico',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true
    }
  };
  
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, swaggerOptions));
  
  // Health endpoint for documentation
  app.get('/api-docs/health', (req, res) => {
    res.json({
      service: 'swagger-docs',
      status: 'healthy',
      endpoints: {
        docs: '/api-docs',
        json: '/api-docs.json'
      }
    });
  });
};
```

### 4.2 Add Authentication Testing

```typescript
// Add to Swagger UI để test authentication
const swaggerOptions = {
  swaggerOptions: {
    requestInterceptor: (request: any) => {
      // Auto-add service token for inter-service calls
      if (request.url.includes('/profiles') || request.url.includes('/roles')) {
        request.headers['X-Service-Token'] = 'your-service-token';
      }
      return request;
    }
  }
};
```

### 4.3 Generate OpenAPI JSON Files

```bash
# Script để generate static OpenAPI files
# package.json scripts
{
  "scripts": {
    "docs:generate": "npm run docs:auth && npm run docs:user",
    "docs:auth": "node scripts/generate-swagger-auth.js",
    "docs:user": "node scripts/generate-swagger-user.js",
    "docs:serve": "swagger-ui-serve docs/openapi/"
  }
}
```

## 📋 **PHASE 5: DEPLOYMENT & INTEGRATION** (1 ngày)

### 5.1 Create Documentation Landing Page

```typescript
// Create docs/api-documentation.html
// Central hub linking to both services
```

### 5.2 Update Package.json Scripts

```json
{
  "scripts": {
    "dev:docs": "concurrently \"npm run dev:auth\" \"npm run dev:user\" \"npm run docs:serve\"",
    "docs:build": "npm run docs:generate",
    "docs:deploy": "npm run docs:build && npm run docs:upload"
  }
}
```

### 5.3 Integration Testing

```bash
# Test all Swagger endpoints
curl http://localhost:7001/api-docs.json  # Auth Service OpenAPI spec
curl http://localhost:7002/api-docs.json  # User Service OpenAPI spec

# Verify Swagger UI
open http://localhost:7001/api-docs       # Auth Service docs
open http://localhost:7002/api-docs       # User Service docs
```

## 🎯 **EXPECTED OUTCOMES**

### ✅ **Deliverables:**
1. **Interactive Swagger UI** cho Auth Service (Port 7001/api-docs)
2. **Interactive Swagger UI** cho User Service (Port 7002/api-docs)
3. **OpenAPI 3.0 JSON specs** cho cả 2 services
4. **Complete API documentation** với examples và schemas
5. **Authentication testing** trong Swagger UI
6. **Error response documentation** với proper status codes

### 📊 **Success Metrics:**
- ✅ 100% API endpoints documented
- ✅ Interactive testing working trong Swagger UI
- ✅ Authentication flows testable
- ✅ Error responses properly documented
- ✅ Schema validation working
- ✅ Service-to-service authentication documented

### 🚀 **Access URLs:**
```bash
# Auth Service Documentation
http://localhost:7001/api-docs

# User Service Documentation  
http://localhost:7002/api-docs

# OpenAPI JSON Specs
http://localhost:7001/api-docs.json
http://localhost:7002/api-docs.json
```

---

> **🎉 Final Goal**: Complete, interactive API documentation cho toàn bộ microservice system với Swagger UI, enabling developers để test và understand APIs efficiently!
> 
> **🚀 Timeline**: 5-7 ngày implementation với production-ready documentation! 