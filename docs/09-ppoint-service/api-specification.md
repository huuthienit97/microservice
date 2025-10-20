# P-Point Service - API Specification

## 🌍 API Overview

**Base URL**: `http://localhost:7009`  
**API Documentation**: `http://localhost:7009/api-docs`  
**API Version**: `v1`  
**Authentication**: JWT Bearer Token  
**Content Type**: `application/json`

## 🔐 Authentication & Authorization

### Authentication Flow
```http
Authorization: Bearer <jwt_token>
```

### Permission Levels
- **Super Admin (Level 100)**: Full system access, global tasks
- **Org Admin (Level 85)**: Organization-specific tasks và configurations
- **Manager (Level 70)**: Team task management  
- **Member (Level 20)**: Basic task completion và point tracking

## 📋 API Endpoints Overview

| Category | Endpoint Count | Description |
|----------|----------------|-------------|
| **Health** | 1 | Service health monitoring |
| **Points** | 6 | User points management |
| **Tasks** | 8 | Task creation and management |
| **Daily Points** | 3 | Daily points system |
| **Analytics** | 4 | Points và task analytics |
| **Admin** | 5 | Admin configuration |
| **Total** | **27** | Complete API coverage |

## 🏥 Health Endpoints

### GET /health
**Description**: Service health check  
**Authentication**: None  
**Permission**: Public

```http
GET /health
```

**Response**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2025-01-30T10:00:00Z",
    "version": "1.0.0",
    "uptime": "5d 12h 30m",
    "database": "connected",
    "services": {
      "auth_service": "connected",
      "user_service": "connected"
    }
  }
}
```

## 💰 Points Management Endpoints

### GET /api/points/balance
**Description**: Lấy thông tin điểm của user hiện tại  
**Authentication**: Required  
**Permission**: Any authenticated user

```http
GET /api/points/balance
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "data": {
    "user_id": "cmdpdyxk8000dj9341cmsp684",
    "organization_id": "org_123",
    "total_points": 1250,
    "available_points": 980,
    "spent_points": 220,
    "pending_points": 50,
    "daily_streak": 15,
    "last_daily_points": "2025-01-30",
    "next_daily_points": "2025-01-31T00:00:00Z"
  }
}
```

### GET /api/points/history
**Description**: Lịch sử giao dịch điểm  
**Authentication**: Required  
**Permission**: Any authenticated user

```http
GET /api/points/history?page=1&limit=20&type=earned&start_date=2025-01-01&end_date=2025-01-31
Authorization: Bearer <token>
```

**Query Parameters**:
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20, max: 100)
- `type` (optional): Transaction type filter
- `start_date` (optional): Start date filter (YYYY-MM-DD)
- `end_date` (optional): End date filter (YYYY-MM-DD)

**Response**:
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": "trans_123",
        "transaction_type": "earned",
        "amount": 50,
        "source_type": "task",
        "source_id": "task_456",
        "description": "Completed marketing campaign task",
        "created_at": "2025-01-30T14:30:00Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 5,
      "total_items": 98,
      "items_per_page": 20
    }
  }
}
```

### POST /api/points/manual-adjustment
**Description**: Manual point adjustment (Admin only)  
**Authentication**: Required  
**Permission**: Super Admin or Org Admin

```http
POST /api/points/manual-adjustment
Authorization: Bearer <token>
Content-Type: application/json

{
  "user_id": "cmdpdyxk8000dj9341cmsp684",
  "amount": 100,
  "transaction_type": "bonus",
  "description": "Performance bonus for Q1",
  "reason": "Exceptional performance"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "transaction_id": "trans_789",
    "user_id": "cmdpdyxk8000dj9341cmsp684",
    "amount": 100,
    "new_balance": 1080,
    "description": "Performance bonus for Q1"
  }
}
```

## 📋 Task Management Endpoints

### GET /api/tasks
**Description**: Lấy danh sách tasks (available, assigned, hoặc all)  
**Authentication**: Required  
**Permission**: Any authenticated user

```http
GET /api/tasks?status=available&category=learning&page=1&limit=10
Authorization: Bearer <token>
```

**Query Parameters**:
- `status` (optional): `available`, `assigned`, `completed`, `all`
- `category` (optional): Task category filter
- `organization_id` (optional): Organization filter (Admin only)
- `page`, `limit`: Pagination

**Response**:
```json
{
  "success": true,
  "data": {
    "tasks": [
      {
        "id": "task_123",
        "title": "Complete Product Training",
        "description": "Watch all product training videos and pass quiz",
        "task_type": "organization",
        "category": "learning",
        "point_reward": 50,
        "status": "active",
        "requirements": {
          "type": "video_completion",
          "videos": ["video1", "video2"],
          "quiz_score": 80
        },
        "start_date": "2025-01-25",
        "due_date": "2025-02-15",
        "created_by": "admin_user",
        "created_at": "2025-01-25T10:00:00Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 3,
      "total_items": 28
    }
  }
}
```

### POST /api/tasks
**Description**: Tạo task mới (Admin only)  
**Authentication**: Required  
**Permission**: Super Admin (global tasks) or Org Admin (org tasks)

```http
POST /api/tasks
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Monthly Sales Report",
  "description": "Submit monthly sales report with analysis",
  "task_type": "organization",
  "category_id": "cat_sales",
  "point_reward": 75,
  "requirements": {
    "type": "file_submission",
    "file_types": ["pdf", "docx"],
    "max_file_size": "10MB"
  },
  "start_date": "2025-02-01",
  "due_date": "2025-02-28",
  "assign_to": ["user1", "user2"] // Optional: specific users
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "task_id": "task_456",
    "title": "Monthly Sales Report",
    "point_reward": 75,
    "assigned_users": 25,
    "status": "active",
    "created_at": "2025-01-30T15:00:00Z"
  }
}
```

### GET /api/tasks/:taskId
**Description**: Chi tiết một task cụ thể  
**Authentication**: Required  
**Permission**: Any authenticated user

**Response**:
```json
{
  "success": true,
  "data": {
    "task": {
      "id": "task_123",
      "title": "Complete Product Training",
      "description": "Watch all product training videos and pass quiz",
      "task_type": "organization",
      "point_reward": 50,
      "requirements": {
        "type": "video_completion",
        "videos": ["video1", "video2"],
        "quiz_score": 80
      },
      "due_date": "2025-02-15",
      "created_by": "admin_user"
    },
    "user_progress": {
      "status": "in_progress",
      "progress_data": {
        "videos_completed": ["video1"],
        "quiz_attempts": 1,
        "best_quiz_score": 65
      },
      "assigned_at": "2025-01-30T10:00:00Z",
      "started_at": "2025-01-30T11:00:00Z"
    }
  }
}
```

### POST /api/tasks/:taskId/start
**Description**: Bắt đầu làm một task  
**Authentication**: Required  
**Permission**: Any authenticated user

```http
POST /api/tasks/task_123/start
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "data": {
    "user_task_id": "ut_789",
    "task_id": "task_123",
    "status": "in_progress",
    "started_at": "2025-01-30T16:00:00Z"
  }
}
```

### POST /api/tasks/:taskId/submit
**Description**: Submit task completion  
**Authentication**: Required  
**Permission**: Any authenticated user

```http
POST /api/tasks/task_123/submit
Authorization: Bearer <token>
Content-Type: application/json

{
  "completion_data": {
    "quiz_score": 85,
    "videos_completed": ["video1", "video2"],
    "submission_file": "report.pdf"
  },
  "completion_notes": "Completed all requirements successfully"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "user_task_id": "ut_789",
    "status": "completed",
    "points_pending": 50,
    "completed_at": "2025-01-30T17:00:00Z",
    "awaiting_approval": true
  }
}
```

### POST /api/tasks/:taskId/approve
**Description**: Approve task completion (Admin only)  
**Authentication**: Required  
**Permission**: Super Admin or Org Admin

```http
POST /api/tasks/task_123/approve
Authorization: Bearer <token>
Content-Type: application/json

{
  "user_id": "cmdpdyxk8000dj9341cmsp684",
  "approved": true,
  "points_awarded": 50,
  "feedback": "Excellent work on the training completion"
}
```

## ⏰ Daily Points Endpoints

### POST /api/daily-points/claim
**Description**: Claim daily points manually  
**Authentication**: Required  
**Permission**: Any authenticated user

```http
POST /api/daily-points/claim
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "data": {
    "base_points": 10,
    "streak_bonus": 5,
    "total_awarded": 15,
    "current_streak": 16,
    "next_claim_available": "2025-01-31T00:00:00Z"
  }
}
```

### GET /api/daily-points/status
**Description**: Daily points claim status  
**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": {
    "can_claim": false,
    "last_claimed": "2025-01-30T08:00:00Z",
    "next_available": "2025-01-31T00:00:00Z",
    "current_streak": 15,
    "points_today": 15
  }
}
```

### POST /api/daily-points/process-all
**Description**: Process daily points for all users (Cron job endpoint)  
**Authentication**: Required  
**Permission**: System/Admin only

## 📊 Analytics Endpoints

### GET /api/analytics/dashboard
**Description**: User analytics dashboard  
**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": {
    "points_summary": {
      "total_earned": 1250,
      "this_month": 320,
      "this_week": 85
    },
    "tasks_summary": {
      "completed": 25,
      "pending": 3,
      "completion_rate": 89.3
    },
    "streak_info": {
      "current_streak": 15,
      "best_streak": 28,
      "streak_bonus_earned": 150
    },
    "recent_activities": [
      {
        "type": "task_completed",
        "description": "Completed marketing campaign task",
        "points": 50,
        "date": "2025-01-30T14:30:00Z"
      }
    ]
  }
}
```

### GET /api/analytics/leaderboard
**Description**: Points leaderboard  
**Authentication**: Required

```http
GET /api/analytics/leaderboard?period=month&organization_id=org_123&limit=10
```

### GET /api/analytics/admin/overview
**Description**: Admin analytics overview  
**Authentication**: Required  
**Permission**: Admin only

**Response**:
```json
{
  "success": true,
  "data": {
    "total_users": 150,
    "active_users_today": 89,
    "total_points_awarded": 125000,
    "tasks_created": 45,
    "tasks_completed": 890,
    "completion_rate": 78.5,
    "top_performers": [
      {
        "user_id": "user123",
        "name": "John Doe",
        "points": 2450,
        "tasks_completed": 35
      }
    ]
  }
}
```

## ⚙️ Admin Configuration Endpoints

### GET /api/admin/configurations
**Description**: Lấy cấu hình hệ thống  
**Authentication**: Required  
**Permission**: Admin

### POST /api/admin/configurations
**Description**: Cập nhật cấu hình hệ thống  
**Authentication**: Required  
**Permission**: Super Admin

```http
POST /api/admin/configurations
Authorization: Bearer <token>
Content-Type: application/json

{
  "organization_id": "org_123",
  "config_type": "daily_points",
  "config_value": {
    "base_amount": 15,
    "streak_multiplier": 1.5,
    "max_streak_bonus": 100
  }
}
```

### GET /api/admin/task-categories
**Description**: Quản lý task categories

### POST /api/admin/task-categories
**Description**: Tạo task category mới

### GET /api/admin/users/:userId/points
**Description**: Xem chi tiết points của user (Admin only)

## 🔒 Error Responses

### Standard Error Format
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_POINTS",
    "message": "User does not have enough points for this transaction",
    "details": {
      "required": 100,
      "available": 50
    }
  },
  "timestamp": "2025-01-30T10:00:00Z"
}
```

### Common Error Codes
- `AUTHENTICATION_REQUIRED`: JWT token missing
- `INSUFFICIENT_PERMISSIONS`: User lacks required permissions
- `TASK_NOT_FOUND`: Requested task doesn't exist
- `TASK_ALREADY_COMPLETED`: User already completed this task
- `TASK_EXPIRED`: Task deadline has passed
- `INSUFFICIENT_POINTS`: Not enough points for transaction
- `DAILY_POINTS_ALREADY_CLAIMED`: Daily points already claimed today
- `INVALID_TASK_STATUS`: Task status transition invalid

## 📝 Request/Response Examples

### Complete Task Flow Example

1. **Get Available Tasks**:
```http
GET /api/tasks?status=available
```

2. **Start Task**:
```http
POST /api/tasks/task_123/start
```

3. **Submit Completion**:
```http
POST /api/tasks/task_123/submit
{
  "completion_data": { "quiz_score": 85 },
  "completion_notes": "All requirements met"
}
```

4. **Admin Approval**:
```http
POST /api/tasks/task_123/approve
{
  "user_id": "user_123",
  "approved": true,
  "points_awarded": 50
}
```

5. **Check Points Balance**:
```http
GET /api/points/balance
```

## 🚀 Performance Considerations

### Response Times
- **Points Balance**: < 100ms
- **Task List**: < 200ms
- **Task Submission**: < 300ms
- **Analytics**: < 500ms

### Rate Limiting
- **General API**: 100 requests/minute per user
- **Daily Points Claim**: 1 request/day per user
- **Task Submission**: 10 requests/minute per user

### Caching Strategy
- **User Points**: Cache for 5 minutes
- **Task List**: Cache for 15 minutes
- **Configuration**: Cache for 1 hour

---

*API được thiết kế để support scalable và efficient P-Point system operations.*