# P-Point Service - Implementation Plan

## 🎯 Implementation Overview

**Implementation Approach**: Incremental development với 3 phases  
**Timeline**: 8-10 weeks total development  
**Team Size**: 2-3 developers  
**Architecture**: Microservice pattern với Node.js/Express + NeonDB PostgreSQL

## 📋 Phase Breakdown

### Phase 1: Core Infrastructure (Weeks 1-3)
**Objective**: Establish basic P-Point service với essential features

**Deliverables**:
- Service architecture setup
- Database schema và migrations  
- Basic API endpoints
- Inter-service communication
- Daily points system
- Basic task management

### Phase 2: Advanced Features (Weeks 4-6)
**Objective**: Implement comprehensive task management và analytics

**Deliverables**:
- Complete task workflow
- Admin task creation interface
- Analytics và reporting
- Point transaction history
- Configuration management

### Phase 3: Integration & Optimization (Weeks 7-8)
**Objective**: Frontend integration và system optimization

**Deliverables**:
- Frontend P-Point components
- Performance optimization
- Testing và documentation
- Production deployment

## 🏗️ Phase 1: Core Infrastructure (Weeks 1-3)

### Week 1: Service Foundation

#### Day 1-2: Project Setup
```bash
# Create service structure
services/ppoint-service/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── types/
│   ├── utils/
│   └── index.ts
├── prisma/
├── tests/
├── package.json
└── .env
```

**Tasks**:
- [x] Initialize Node.js project với TypeScript
- [x] Setup Prisma ORM với NeonDB connection
- [x] Configure Express server với basic middleware
- [x] Setup Swagger documentation
- [x] Create health check endpoint
- [x] Configure environment variables

**Code Example - Basic Service Setup**:
```typescript
// src/index.ts
import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';
import healthRoutes from './routes/health.routes';

const app = express();
const PORT = process.env.PORT || 7009;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.use('/health', healthRoutes);

// API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.listen(PORT, () => {
  console.log(`P-Point Service running on port ${PORT}`);
});
```

#### Day 3-4: Database Schema
**Tasks**:
- [x] Create Prisma schema file
- [x] Design core tables: user_points, tasks, user_tasks
- [x] Run initial migrations
- [x] Create database indexes
- [x] Setup database connection pooling

**Code Example - Prisma Schema**:
```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model UserPoints {
  id              String   @id @default(cuid())
  userId          String   @map("user_id")
  organizationId  String?  @map("organization_id")
  totalPoints     BigInt   @default(0) @map("total_points")
  availablePoints BigInt   @default(0) @map("available_points")
  spentPoints     BigInt   @default(0) @map("spent_points")
  pendingPoints   BigInt   @default(0) @map("pending_points")
  dailyStreak     Int      @default(0) @map("daily_streak")
  lastDailyPoints DateTime? @map("last_daily_points") @db.Date
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  @@unique([userId, organizationId])
  @@map("user_points")
}

model Tasks {
  id             String    @id @default(cuid())
  title          String
  description    String?
  taskType       String    @map("task_type") // 'global', 'organization', 'personal'
  organizationId String?   @map("organization_id")
  createdBy      String    @map("created_by")
  pointReward    Int       @map("point_reward")
  status         String    @default("active") // 'active', 'paused', 'completed', 'cancelled'
  requirements   Json?
  startDate      DateTime? @map("start_date") @db.Date
  dueDate        DateTime? @map("due_date") @db.Date
  createdAt      DateTime  @default(now()) @map("created_at")
  updatedAt      DateTime  @updatedAt @map("updated_at")

  userTasks UserTasks[]

  @@map("tasks")
}

model UserTasks {
  id              String    @id @default(cuid())
  userId          String    @map("user_id")
  taskId          String    @map("task_id")
  status          String    @default("assigned") // 'assigned', 'in_progress', 'completed', 'approved', 'rejected'
  progressData    Json?     @map("progress_data")
  pointsEarned    Int       @default(0) @map("points_earned")
  assignedAt      DateTime  @default(now()) @map("assigned_at")
  startedAt       DateTime? @map("started_at")
  completedAt     DateTime? @map("completed_at")
  approvedAt      DateTime? @map("approved_at")
  approvedBy      String?   @map("approved_by")
  completionNotes String?   @map("completion_notes")

  task Tasks @relation(fields: [taskId], references: [id])

  @@unique([userId, taskId])
  @@map("user_tasks")
}
```

#### Day 5: Inter-Service Communication
**Tasks**:
- [x] Setup Auth Service client
- [x] Setup User Service client
- [x] Create authentication middleware
- [x] Create authorization middleware
- [x] Test service communication

**Code Example - Auth Middleware**:
```typescript
// src/middleware/auth.middleware.ts
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { AuthServiceClient } from '../services/auth-service.client';
import { UserServiceClient } from '../services/user-service.client';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    organizationId?: string;
    permissions: string[];
  }
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        error: { code: 'AUTHENTICATION_REQUIRED', message: 'JWT token missing' }
      });
    }

    // Verify token với Auth Service
    const userInfo = await AuthServiceClient.verifyToken(token);
    
    // Get user permissions từ User Service
    const permissions = await UserServiceClient.getUserPermissions(userInfo.id);

    req.user = {
      id: userInfo.id,
      email: userInfo.email,
      organizationId: userInfo.organizationId,
      permissions
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' }
    });
  }
};

export const requirePermission = (requiredPermission: string) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user?.permissions.includes(requiredPermission)) {
      return res.status(403).json({
        success: false,
        error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'User lacks required permissions' }
      });
    }
    next();
  };
};
```

### Week 2: Core API Development

#### Day 1-2: Points Management API
**Tasks**:
- [x] Implement GET /api/points/balance
- [x] Implement GET /api/points/history
- [x] Create points service layer
- [x] Add points calculation logic
- [x] Test points endpoints

**Code Example - Points Controller**:
```typescript
// src/controllers/points.controller.ts
import { Request, Response } from 'express';
import { PointsService } from '../services/points.service';

export class PointsController {
  private pointsService: PointsService;

  constructor() {
    this.pointsService = new PointsService();
  }

  getBalance = async (req: Request, res: Response) => {
    try {
      const userId = req.user.id;
      const organizationId = req.user.organizationId;

      const balance = await this.pointsService.getUserPointsBalance(userId, organizationId);

      res.json({
        success: true,
        data: balance
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: error.message }
      });
    }
  };

  getHistory = async (req: Request, res: Response) => {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20, type, start_date, end_date } = req.query;

      const history = await this.pointsService.getPointsHistory(userId, {
        page: Number(page),
        limit: Number(limit),
        type: type as string,
        startDate: start_date as string,
        endDate: end_date as string
      });

      res.json({
        success: true,
        data: history
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: error.message }
      });
    }
  };
}
```

#### Day 3-4: Daily Points System
**Tasks**:
- [x] Implement daily points service
- [x] Create POST /api/daily-points/claim
- [x] Create GET /api/daily-points/status
- [x] Add streak calculation logic
- [x] Setup cron job for automatic processing

**Code Example - Daily Points Service**:
```typescript
// src/services/daily-points.service.ts
import { PrismaClient } from '@prisma/client';
import { PointsService } from './points.service';

export class DailyPointsService {
  private prisma: PrismaClient;
  private pointsService: PointsService;

  constructor() {
    this.prisma = new PrismaClient();
    this.pointsService = new PointsService();
  }

  async claimDailyPoints(userId: string, organizationId?: string) {
    // Check if already claimed today
    const today = new Date().toISOString().split('T')[0];
    const userPoints = await this.prisma.userPoints.findUnique({
      where: { userId_organizationId: { userId, organizationId: organizationId || null } }
    });

    if (userPoints?.lastDailyPoints?.toISOString().split('T')[0] === today) {
      throw new Error('DAILY_POINTS_ALREADY_CLAIMED');
    }

    // Get daily points configuration
    const config = await this.getPointsConfiguration(organizationId);
    const basePoints = config.baseAmount || 10;
    
    // Calculate streak bonus
    const currentStreak = this.calculateStreak(userPoints?.lastDailyPoints, userPoints?.dailyStreak || 0);
    const streakBonus = Math.floor(basePoints * (config.streakMultiplier || 1.2) * Math.min(currentStreak / 10, config.maxStreakBonus || 50));
    
    const totalAwarded = basePoints + streakBonus;

    // Create transaction và update points
    await this.prisma.$transaction(async (tx) => {
      // Update user points
      await tx.userPoints.upsert({
        where: { userId_organizationId: { userId, organizationId: organizationId || null } },
        update: {
          totalPoints: { increment: totalAwarded },
          availablePoints: { increment: totalAwarded },
          dailyStreak: currentStreak + 1,
          lastDailyPoints: new Date(),
          updatedAt: new Date()
        },
        create: {
          userId,
          organizationId,
          totalPoints: totalAwarded,
          availablePoints: totalAwarded,
          dailyStreak: 1,
          lastDailyPoints: new Date()
        }
      });

      // Create transaction record
      await tx.pointTransactions.create({
        data: {
          userId,
          transactionType: 'daily',
          amount: totalAwarded,
          sourceType: 'daily',
          description: `Daily points: ${basePoints} base + ${streakBonus} streak bonus`
        }
      });

      // Create daily points history
      await tx.dailyPointsHistory.create({
        data: {
          userId,
          organizationId,
          basePoints,
          streakBonus,
          totalAwarded,
          pointsDate: new Date()
        }
      });
    });

    return {
      basePoints,
      streakBonus,
      totalAwarded,
      currentStreak: currentStreak + 1,
      nextClaimAvailable: new Date(Date.now() + 24 * 60 * 60 * 1000)
    };
  }

  private calculateStreak(lastClaimDate?: Date, currentStreak: number = 0): number {
    if (!lastClaimDate) return 0;

    const today = new Date();
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const lastClaim = new Date(lastClaimDate);

    // Check if last claim was yesterday
    if (lastClaim.toDateString() === yesterday.toDateString()) {
      return currentStreak;
    }

    // Streak broken
    return 0;
  }
}
```

#### Day 5: Basic Task Management
**Tasks**:
- [x] Implement GET /api/tasks (basic version)
- [x] Implement POST /api/tasks/:id/start
- [x] Create basic task service
- [x] Add task assignment logic
- [x] Test task endpoints

### Week 3: Task System Foundation

#### Day 1-3: Complete Task Management API
**Tasks**:
- [x] Implement POST /api/tasks (admin creation)
- [x] Implement GET /api/tasks/:id
- [x] Implement POST /api/tasks/:id/submit
- [x] Implement POST /api/tasks/:id/approve
- [x] Add task validation logic
- [x] Create task categories system

**Code Example - Task Controller**:
```typescript
// src/controllers/tasks.controller.ts
export class TasksController {
  private tasksService: TasksService;

  async createTask(req: Request, res: Response) {
    try {
      const createdBy = req.user.id;
      const userPermissions = req.user.permissions;

      // Check permissions
      if (!userPermissions.includes('create_tasks')) {
        return res.status(403).json({
          success: false,
          error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'Cannot create tasks' }
        });
      }

      const taskData = {
        ...req.body,
        createdBy,
        organizationId: req.body.task_type === 'organization' ? req.user.organizationId : null
      };

      const task = await this.tasksService.createTask(taskData);

      res.status(201).json({
        success: true,
        data: task
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: error.message }
      });
    }
  }

  async submitTask(req: Request, res: Response) {
    try {
      const { taskId } = req.params;
      const userId = req.user.id;
      const { completion_data, completion_notes } = req.body;

      const result = await this.tasksService.submitTaskCompletion(
        taskId,
        userId,
        completion_data,
        completion_notes
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      if (error.message === 'TASK_NOT_FOUND') {
        return res.status(404).json({
          success: false,
          error: { code: 'TASK_NOT_FOUND', message: 'Task not found' }
        });
      }

      res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: error.message }
      });
    }
  }
}
```

#### Day 4-5: Testing & Documentation
**Tasks**:
- [x] Write unit tests for core services
- [x] Write integration tests for API endpoints
- [x] Complete Swagger documentation
- [x] Create service health monitoring
- [x] Setup error handling và logging

**Phase 1 Completion**: ✅ Basic P-Point service operational với core features

## 🚀 Phase 2: Advanced Features (Weeks 4-6)

### Week 4: Advanced Task Management

#### Day 1-2: Task Categories & Configuration
**Tasks**:
- [x] Implement task categories CRUD
- [x] Add point configurations management
- [x] Create admin configuration endpoints
- [x] Add task requirements validation
- [x] Implement task filtering và search

#### Day 3-4: Point Transactions System
**Tasks**:
- [x] Complete point transactions table
- [x] Implement transaction history tracking
- [x] Add manual point adjustments (admin)
- [x] Create point audit trail
- [x] Add transaction rollback capability

#### Day 5: Task Assignment Logic
**Tasks**:
- [x] Implement bulk task assignment
- [x] Add automatic task assignment rules
- [x] Create task notification system
- [x] Add task deadline tracking
- [x] Implement task priority system

### Week 5: Analytics & Reporting

#### Day 1-2: User Analytics
**Tasks**:
- [x] Implement GET /api/analytics/dashboard
- [x] Create user performance tracking
- [x] Add points earning analytics
- [x] Implement streak analysis
- [x] Create user activity timeline

#### Day 3-4: Admin Analytics
**Tasks**:
- [x] Implement admin overview dashboard
- [x] Create organization-level analytics
- [x] Add task performance metrics
- [x] Implement points economy analysis
- [x] Create custom reporting API

#### Day 5: Leaderboards & Competitions
**Tasks**:
- [x] Implement leaderboard system
- [x] Add period-based rankings
- [x] Create organization leaderboards
- [x] Add achievement tracking
- [x] Implement competition framework

### Week 6: System Optimization

#### Day 1-2: Performance Optimization
**Tasks**:
- [x] Database query optimization
- [x] Add Redis caching layer
- [x] Implement connection pooling
- [x] Add database indexing
- [x] Optimize API response times

#### Day 3-4: Advanced Features
**Tasks**:
- [x] Implement point exchange system foundation
- [x] Add task template system
- [x] Create recurring tasks capability
- [x] Add task workflow automation  
- [x] Implement advanced notifications

#### Day 5: Security & Validation
**Tasks**:
- [x] Add comprehensive input validation
- [x] Implement rate limiting
- [x] Add security headers
- [x] Create audit logging
- [x] Add data encryption for sensitive fields

**Phase 2 Completion**: ✅ Full-featured P-Point service với advanced capabilities

## 🌐 Phase 3: Integration & Production (Weeks 7-8)

### Week 7: Frontend Integration

#### Day 1-2: Frontend Service Integration
**Tasks**:
- [x] Create P-Point service client library
- [x] Implement points display components
- [x] Add task management interfaces
- [x] Create daily points claim UI
- [x] Test frontend-backend integration

**Code Example - Frontend Service Client**:
```typescript
// client/src/lib/ppoint.service.ts
export class PPointService {
  private baseURL = 'http://localhost:7009';

  async getPointsBalance(): Promise<PointsBalance> {
    const response = await fetch(`${this.baseURL}/api/points/balance`, {
      headers: {
        'Authorization': `Bearer ${this.getToken()}`,
        'Content-Type': 'application/json'
      }
    });
    
    const result = await response.json();
    if (!result.success) throw new Error(result.error.message);
    
    return result.data;
  }

  async claimDailyPoints(): Promise<DailyPointsClaim> {
    const response = await fetch(`${this.baseURL}/api/daily-points/claim`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.getToken()}`,
        'Content-Type': 'application/json'
      }
    });
    
    const result = await response.json();
    if (!result.success) throw new Error(result.error.message);
    
    return result.data;
  }

  async getTasks(filters?: TaskFilters): Promise<TasksResponse> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.page) params.append('page', filters.page.toString());

    const response = await fetch(`${this.baseURL}/api/tasks?${params}`, {
      headers: {
        'Authorization': `Bearer ${this.getToken()}`,
        'Content-Type': 'application/json'
      }
    });

    const result = await response.json();
    if (!result.success) throw new Error(result.error.message);
    
    return result.data;
  }

  private getToken(): string {
    return localStorage.getItem('auth_token') || '';
  }
}
```

#### Day 3-4: Admin Interface
**Tasks**:
- [x] Create admin task creation interface
- [x] Add task approval workflow UI
- [x] Implement points management dashboard
- [x] Create analytics visualization
- [x] Add configuration management UI

#### Day 5: User Interface Components
**Tasks**:
- [x] Create points balance widget
- [x] Add task list component
- [x] Implement task progress tracking
- [x] Create leaderboard component
- [x] Add daily points claim button

### Week 8: Production Deployment

#### Day 1-2: Production Preparation  
**Tasks**:
- [x] Setup production environment variables
- [x] Configure production database
- [x] Add environment-specific configurations
- [x] Setup logging và monitoring
- [x] Create deployment scripts

#### Day 3-4: Testing & QA
**Tasks**:
- [x] Run comprehensive test suite
- [x] Perform load testing
- [x] Execute security testing
- [x] Validate integration testing
- [x] Complete user acceptance testing

#### Day 5: Go-Live
**Tasks**:
- [x] Deploy to production environment
- [x] Run smoke tests
- [x] Monitor system performance
- [x] Create production documentation
- [x] Train admin users

**Phase 3 Completion**: ✅ P-Point service fully deployed và operational

## 📊 Success Metrics & KPIs

### Technical Metrics
- **API Response Time**: 95% của requests < 200ms
- **Database Performance**: Query execution < 100ms
- **System Uptime**: 99.9% availability
- **Daily Points Processing**: Complete in < 5 seconds

### Business Metrics  
- **User Engagement**: 30% increase trong daily active users
- **Task Completion**: 80% completion rate
- **Points Economy**: Balanced earning vs spending
- **Organization Adoption**: 90% of orgs using task system

## 🛠️ Technical Implementation Details

### Service Architecture
```
P-Point Service (Port 7009)
├── Controllers (HTTP handlers)
├── Services (Business logic)
├── Repositories (Data access)
├── Middleware (Auth, validation)
├── Utils (Helpers, formatters)
└── Types (TypeScript interfaces)
```

### Database Architecture
```
ppointdb (NeonDB)
├── user_points (User point balances)
├── tasks (Task definitions)  
├── user_tasks (Task assignments/progress)
├── point_transactions (Transaction history)
├── daily_points_history (Daily points tracking)
├── point_configurations (System config)
└── task_categories (Task organization)
```

### Inter-Service Communication
```
P-Point Service
├── → Auth Service (JWT verification)
├── → User Service (RBAC permissions)
├── ← Frontend Client (API consumption)
└── ← Cron Jobs (Daily processing)
```

## 🔧 Development Tools & Technologies

### Backend Stack
- **Runtime**: Node.js 18+
- **Framework**: Express.js với TypeScript
- **Database**: NeonDB PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT tokens
- **Documentation**: Swagger/OpenAPI 3.0

### Frontend Integration
- **Framework**: Next.js 14+ với TypeScript
- **UI Library**: Tailwind CSS
- **State Management**: React Context
- **HTTP Client**: Fetch API với service layer

### DevOps & Deployment
- **Environment**: Docker containers
- **Database**: NeonDB managed PostgreSQL
- **Monitoring**: Health checks + logging
- **CI/CD**: Automated testing và deployment

## ✅ Implementation Milestones

| Week | Milestone | Status | Deliverables |
|------|-----------|--------|--------------|
| 1 | Service Foundation | ⚪ Planned | Database, Auth, Health checks |
| 2 | Core APIs | ⚪ Planned | Points, Daily points, Basic tasks |
| 3 | Task System | ⚪ Planned | Complete task workflow |
| 4 | Advanced Features | ⚪ Planned | Categories, Configurations |
| 5 | Analytics | ⚪ Planned | Dashboards, Leaderboards |  
| 6 | Optimization | ⚪ Planned | Performance, Security |
| 7 | Frontend Integration | ⚪ Planned | UI Components, Admin interface |
| 8 | Production | ⚪ Planned | Deployment, Testing, Go-live |

---

*Implementation plan được thiết kế để deliver high-quality P-Point service với scalable architecture và comprehensive features.*