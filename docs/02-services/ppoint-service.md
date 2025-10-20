# P-Point Service - Points & Rewards System

## Tổng quan

**P-Point Service** là dịch vụ quản lý điểm thưởng và nhiệm vụ trong hệ thống microservice. Service cung cấp các tính năng điểm hàng ngày, nhiệm vụ từ admin, theo dõi streak và hệ thống giao dịch điểm chi tiết.

### Thông tin cơ bản

- **Port**: 7009
- **Database**: `ppointdb` (NeonDB PostgreSQL)
- **Status**: ✅ Production Ready
- **Version**: 1.0.0
- **Dependencies**:
  - Auth Service (Authentication)
  - User Service (User profiles)
  - Wallet Service (Point-to-wallet conversion)

## Tính năng chính

### 1. Daily Points System

- **Daily Points**: Điểm tự động hàng ngày
- **Streak Bonus**: Thưởng cho chuỗi ngày liên tiếp
- **Auto-claim**: Tự động nhận điểm hoặc manual claim
- **Streak Tracking**: Theo dõi số ngày liên tiếp
- **Streak Reset**: Reset khi bỏ lỡ ngày

### 2. Task Management

- **Admin Tasks**: Admin tạo nhiệm vụ cho users
- **Task Assignment**: Gán nhiệm vụ cho specific users
- **Task Categories**: Phân loại nhiệm vụ
- **Priority Levels**: Low, Medium, High, Critical
- **Due Dates**: Deadline cho nhiệm vụ
- **Progress Tracking**: Theo dõi tiến độ hoàn thành

### 3. Point Transactions

- **Transaction Types**: Earned, Spent, Bonus, Penalty, Daily
- **Source Tracking**: Task, Daily, Bonus, Admin, Exchange
- **Balance History**: Track balance before/after
- **Reversible Transactions**: Có thể hoàn tác
- **Transaction Metadata**: Additional data storage

### 4. Points Balance Management

- **Total Points**: Tổng điểm tích lũy
- **Available Points**: Điểm có thể sử dụng
- **Spent Points**: Điểm đã tiêu
- **Pending Points**: Điểm chờ xác nhận
- **Organization Context**: Points per organization

### 5. Point Configuration

- **Daily Points Config**: Số điểm hàng ngày
- **Streak Bonus Rules**: Công thức tính streak bonus
- **Task Multipliers**: Hệ số nhân điểm task
- **Org-specific Config**: Cấu hình riêng cho organization
- **Time-based Config**: Valid from/to dates

## API Endpoints

### Points Balance

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/points/balance` | Get user points balance | ✅ |
| GET | `/api/points/balance/:userId` | Get user balance (Admin) | ✅ Admin |
| POST | `/api/points/adjust` | Adjust points (Admin) | ✅ Admin |
| GET | `/api/points/leaderboard` | Get top users | ❌ Public |

### Daily Points

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/points/daily/claim` | Claim daily points | ✅ |
| GET | `/api/points/daily/status` | Check claim status | ✅ |
| GET | `/api/points/daily/history` | Get daily history | ✅ |
| GET | `/api/points/streak` | Get current streak | ✅ |

### Tasks

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/tasks` | List available tasks | ✅ |
| GET | `/api/tasks/:id` | Get task detail | ✅ |
| POST | `/api/tasks` | Create task (Admin) | ✅ Admin |
| PUT | `/api/tasks/:id` | Update task (Admin) | ✅ Admin |
| DELETE | `/api/tasks/:id` | Delete task (Admin) | ✅ Admin |
| POST | `/api/tasks/:id/assign` | Assign task (Admin) | ✅ Admin |
| GET | `/api/tasks/my` | Get my tasks | ✅ |
| POST | `/api/tasks/:id/start` | Start task | ✅ |
| POST | `/api/tasks/:id/complete` | Complete task | ✅ |
| POST | `/api/tasks/:id/approve` | Approve completion (Admin) | ✅ Admin |
| POST | `/api/tasks/:id/reject` | Reject completion (Admin) | ✅ Admin |

### Task Categories

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/tasks/categories` | List categories | ✅ |
| POST | `/api/tasks/categories` | Create category (Admin) | ✅ Admin |
| PUT | `/api/tasks/categories/:id` | Update category (Admin) | ✅ Admin |
| DELETE | `/api/tasks/categories/:id` | Delete category (Admin) | ✅ Admin |

### Transactions

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/points/transactions` | Get transaction history | ✅ |
| GET | `/api/points/transactions/:id` | Get transaction detail | ✅ |
| POST | `/api/points/transfer` | Transfer points | ✅ |
| POST | `/api/points/transactions/:id/reverse` | Reverse transaction (Admin) | ✅ Admin |

### Configuration

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/points/config` | Get point config | ✅ |
| PUT | `/api/points/config` | Update config (Admin) | ✅ Admin |
| GET | `/api/points/config/org/:orgId` | Get org config (Admin) | ✅ Admin |

### Analytics

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/points/analytics` | Get points analytics | ✅ |
| GET | `/api/points/analytics/org` | Get org analytics (Admin) | ✅ Admin |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Basic health check |
| GET | `/health/detailed` | Detailed health metrics |

## Database Schema

P-Point Service sử dụng **7 tables** trong database `ppointdb`:

### 1. UserPoints
**Mục đích**: User points balance và streak tracking

```prisma
model UserPoints {
  id              String    @id @default(cuid())
  userId          String
  organizationId  String?
  totalPoints     BigInt    @default(0)
  availablePoints BigInt    @default(0)
  spentPoints     BigInt    @default(0)
  pendingPoints   BigInt    @default(0)
  dailyStreak     Int       @default(0)
  lastDailyPoints DateTime? @db.Date
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@unique([userId, organizationId])
  @@index([userId])
  @@index([organizationId])
  @@index([totalPoints])
}
```

**Key Fields**:
- `totalPoints`: Tổng điểm tích lũy (không giảm)
- `availablePoints`: Điểm có thể sử dụng
- `spentPoints`: Điểm đã tiêu
- `pendingPoints`: Điểm chờ approval
- `dailyStreak`: Số ngày liên tiếp claim points
- `lastDailyPoints`: Ngày claim gần nhất

### 2. Tasks
**Mục đích**: Task definitions from admins

```prisma
model Tasks {
  id             String    @id @default(cuid())
  title          String
  description    String?   @db.Text
  organizationId String?
  createdBy      String
  pointsReward   Int
  status         String    @default("pending")
  dueDate        DateTime? @db.Date
  priority       String    @default("medium")
  categoryId     String?
  assignedTo     String?
  completedAt    DateTime?
  completedBy    String?
  metadata       Json?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  
  // Relations
  userTasks UserTasks[]
  category  TaskCategories? @relation(fields: [categoryId], references: [id])
  
  @@index([organizationId])
  @@index([createdBy])
  @@index([assignedTo])
  @@index([status])
  @@index([dueDate])
  @@index([priority])
}
```

**Task Status**:
- `draft`: Nháp
- `pending`: Chờ assignment
- `in_progress`: Đang thực hiện
- `completed`: Hoàn thành
- `cancelled`: Đã hủy

**Priority Levels**:
- `low`: Thấp
- `medium`: Trung bình  
- `high`: Cao
- `critical`: Khẩn cấp

### 3. UserTasks
**Mục đích**: Task assignments và progress

```prisma
model UserTasks {
  id              String    @id @default(cuid())
  userId          String
  taskId          String
  status          String    @default("assigned")
  progressData    Json?
  pointsEarned    Int       @default(0)
  assignedAt      DateTime  @default(now())
  startedAt       DateTime?
  completedAt     DateTime?
  approvedAt      DateTime?
  approvedBy      String?
  completionNotes String?   @db.Text
  feedback        String?   @db.Text
  attachments     Json?
  
  // Relations
  task Tasks @relation(fields: [taskId], references: [id], onDelete: Cascade)
  
  @@unique([userId, taskId])
  @@index([userId])
  @@index([taskId])
  @@index([status])
}
```

**User Task Status**:
- `assigned`: Đã gán
- `in_progress`: Đang làm
- `completed`: Hoàn thành
- `approved`: Đã duyệt
- `rejected`: Bị từ chối

### 4. PointTransactions
**Mục đích**: Detailed transaction history

```prisma
model PointTransactions {
  id              String   @id @default(cuid())
  userId          String
  transactionType String
  amount          Int      // Positive for earned, negative for spent
  sourceType      String
  sourceId        String?
  description     String?  @db.Text
  metadata        Json?
  balanceBefore   BigInt?
  balanceAfter    BigInt?
  organizationId  String?
  processedBy     String?
  isReversible    Boolean  @default(true)
  createdAt       DateTime @default(now())
  
  @@index([userId])
  @@index([transactionType])
  @@index([sourceType])
  @@index([createdAt])
  @@index([organizationId])
}
```

**Transaction Types**:
- `earned`: Kiếm được
- `spent`: Tiêu
- `bonus`: Thưởng
- `penalty`: Phạt
- `daily`: Điểm hàng ngày

**Source Types**:
- `task`: Từ nhiệm vụ
- `daily`: Điểm hàng ngày
- `bonus`: Thưởng admin
- `admin`: Admin adjustment
- `exchange`: Đổi sang wallet

### 5. DailyPointsHistory
**Mục đích**: Daily points distribution tracking

```prisma
model DailyPointsHistory {
  id             String   @id @default(cuid())
  userId         String
  organizationId String?
  basePoints     Int
  streakBonus    Int      @default(0)
  totalAwarded   Int
  pointsDate     DateTime @db.Date
  streakCount    Int      @default(1)
  claimedAt      DateTime @default(now())
  isAutoClaimed  Boolean  @default(false)
  
  @@unique([userId, pointsDate])
  @@index([userId])
  @@index([pointsDate])
  @@index([organizationId])
}
```

### 6. PointConfigurations
**Mục đích**: System configuration per organization

```prisma
model PointConfigurations {
  id             String   @id @default(cuid())
  organizationId String?  // null for global
  configType     String
  configValue    Json
  isActive       Boolean  @default(true)
  createdBy      String?
  validFrom      DateTime @default(now())
  validTo        DateTime?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  
  @@index([organizationId])
  @@index([configType])
  @@index([isActive])
}
```

**Config Types**:
- `daily_points`: Base daily points
- `streak_bonus`: Streak calculation formula
- `task_multiplier`: Point multipliers

**Example Config**:
```json
{
  "configType": "daily_points",
  "configValue": {
    "basePoints": 100,
    "maxStreak": 30,
    "streakFormula": "basePoints * (1 + streakCount * 0.1)",
    "resetHour": 0
  }
}
```

### 7. TaskCategories
**Mục đích**: Task categorization

```prisma
model TaskCategories {
  id             String   @id @default(cuid())
  name           String
  description    String?  @db.Text
  organizationId String?
  colorCode      String?
  icon           String?
  sortOrder      Int      @default(0)
  isActive       Boolean  @default(true)
  createdBy      String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  
  // Relations
  tasks Tasks[]
  
  @@index([organizationId])
  @@index([isActive])
  @@index([sortOrder])
}
```

## Daily Points Flow

### 1. Check Claim Eligibility

```
GET /api/points/daily/status
→ Returns: {
    canClaim: true/false,
    lastClaimed: "2024-01-15",
    currentStreak: 5,
    nextClaimAt: "2024-01-16T00:00:00Z"
  }
```

### 2. Claim Daily Points

```
POST /api/points/daily/claim
→ Calculate points:
  - basePoints = 100
  - streakBonus = basePoints * streakCount * 0.1
  - totalPoints = basePoints + streakBonus
→ Create transaction
→ Update user balance
→ Update streak
→ Save history
```

### 3. Streak Calculation

```typescript
if (today - lastClaimed == 1 day) {
  streak = currentStreak + 1;
} else if (today - lastClaimed > 1 day) {
  streak = 1; // Reset streak
} else {
  // Already claimed today
}

streakBonus = basePoints * Math.min(streak, maxStreak) * 0.1;
```

## Task Workflow

### 1. Admin Creates Task

```
POST /api/tasks
{
  "title": "Complete profile",
  "description": "Fill all profile fields",
  "pointsReward": 500,
  "priority": "medium",
  "categoryId": "cat-123",
  "dueDate": "2024-12-31"
}
```

### 2. Assign to Users

**Auto-assign** hoặc **Manual assign**:
```
POST /api/tasks/:id/assign
{
  "userIds": ["user-1", "user-2"]
}
```

### 3. User Completes Task

```
POST /api/tasks/:id/complete
{
  "completionNotes": "All fields filled",
  "attachments": ["file-1", "file-2"]
}
→ Status = "completed"
→ Points = "pending"
```

### 4. Admin Reviews

**Approve**:
```
POST /api/tasks/:id/approve
{
  "feedback": "Well done!"
}
→ Award points
→ Update balance
→ Create transaction
```

**Reject**:
```
POST /api/tasks/:id/reject
{
  "feedback": "Please complete all fields"
}
→ Status = "in_progress"
→ No points awarded
```

## Point Transfer & Exchange

### Transfer Points

```
POST /api/points/transfer
{
  "toUserId": "user-2",
  "amount": 1000,
  "note": "Gift points"
}
→ Deduct from sender
→ Add to recipient
→ Create 2 transactions
```

### Exchange to Wallet

Integration với Wallet Service:
```
POST /api/points/exchange
{
  "amount": 10000,
  "targetCurrency": "USD"
}
→ Calculate exchange rate
→ Call Wallet Service
→ Deduct points
→ Add to wallet
→ Create transaction
```

## Configuration Management

### Daily Points Config

```json
{
  "configType": "daily_points",
  "configValue": {
    "basePoints": 100,
    "maxStreak": 30,
    "streakMultiplier": 0.1,
    "resetHour": 0,
    "timezone": "UTC",
    "enabled": true
  }
}
```

### Streak Bonus Config

```json
{
  "configType": "streak_bonus",
  "configValue": {
    "formula": "basePoints * Math.min(streak, maxStreak) * multiplier",
    "maxStreak": 30,
    "multiplier": 0.1,
    "milestones": {
      "7": { "bonus": 500, "badge": "week-warrior" },
      "30": { "bonus": 3000, "badge": "month-master" }
    }
  }
}
```

### Task Multiplier Config

```json
{
  "configType": "task_multiplier",
  "configValue": {
    "priority": {
      "low": 1.0,
      "medium": 1.2,
      "high": 1.5,
      "critical": 2.0
    },
    "category": {
      "onboarding": 1.5,
      "engagement": 1.2,
      "content": 1.0
    }
  }
}
```

## Analytics & Reporting

### User Analytics

```
GET /api/points/analytics
→ Returns: {
    totalEarned: 10000,
    totalSpent: 3000,
    currentBalance: 7000,
    currentStreak: 15,
    longestStreak: 25,
    tasksCompleted: 50,
    averageDaily: 150,
    monthlyTrend: [...]
  }
```

### Organization Analytics

```
GET /api/points/analytics/org
→ Returns: {
    totalUsers: 1000,
    activeUsers: 750,
    totalPointsIssued: 1000000,
    averageBalance: 1000,
    topUsers: [...],
    taskCompletionRate: 85,
    dailyClaimRate: 90
  }
```

## Security Features

### 1. Transaction Validation
- **Balance Check**: Ensure sufficient points
- **Double-spend Prevention**: Transaction locks
- **Audit Trail**: Complete transaction history

### 2. Task Security
- **Ownership**: Only assigned users can complete
- **Admin-only**: Task creation/approval
- **Proof Validation**: Check attachments

### 3. Points Integrity
- **Immutable Total**: totalPoints only increases
- **Balance Formula**: available = total - spent - pending
- **Reversible Flag**: Mark certain transactions

## Configuration

### Environment Variables

```env
# Server
PORT=7009
HOST=0.0.0.0
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/ppointdb?sslmode=require

# Services
AUTH_SERVICE_URL=http://localhost:7001
USER_SERVICE_URL=http://localhost:7002
WALLET_SERVICE_URL=http://localhost:7015

# Points Config
DEFAULT_DAILY_POINTS=100
DEFAULT_STREAK_MULTIPLIER=0.1
MAX_STREAK_DAYS=30
POINTS_RESET_HOUR=0

# Task Config
MAX_TASK_POINTS=10000
TASK_APPROVAL_REQUIRED=true
```

## Development

### Start Service

```bash
# Development
npm run dev

# Production
npm run build
npm start

# Database
npm run db:migrate
npm run db:generate
npm run db:studio
```

## Error Handling

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INSUFFICIENT_POINTS` | 400 | Không đủ điểm |
| `ALREADY_CLAIMED_TODAY` | 409 | Đã claim hôm nay |
| `TASK_NOT_FOUND` | 404 | Task không tồn tại |
| `TASK_NOT_ASSIGNED` | 403 | Task chưa được gán |
| `TASK_ALREADY_COMPLETED` | 409 | Task đã hoàn thành |
| `INVALID_POINTS_AMOUNT` | 400 | Số điểm không hợp lệ |
| `TRANSACTION_NOT_REVERSIBLE` | 400 | Không thể hoàn tác transaction |

## Best Practices

### 1. Daily Points
- **Claim daily**: Maintain streak
- **Set reminders**: Don't miss days
- **Track progress**: Monitor streak milestones

### 2. Task Management
- **Clear instructions**: Detailed task descriptions
- **Realistic deadlines**: Achievable due dates
- **Fair rewards**: Points match difficulty

### 3. Points Usage
- **Save for big items**: Don't spend impulsively
- **Track spending**: Monitor point usage
- **Maximize earning**: Complete high-value tasks

## Related Documentation

- [P-Point Service Details](../09-ppoint-service/README.md)
- [API Specification](../09-ppoint-service/api-specification.md)
- [Database Design](../09-ppoint-service/database-design.md)
- [Wallet Service Integration](./wallet-service.md)

