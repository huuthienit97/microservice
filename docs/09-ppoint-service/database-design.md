# P-Point Service - Database Design

## 🗄️ Database Overview

**Database Name**: `ppointdb`  
**Database Engine**: NeonDB PostgreSQL  
**Connection Pattern**: Dedicated database per service (microservice pattern)

## 📊 Database Schema Design

### Core Tables Structure

```mermaid
erDiagram
    USER_POINTS {
        string id PK
        string user_id FK
        string organization_id FK
        bigint total_points
        bigint available_points
        bigint spent_points
        bigint pending_points
        integer daily_streak
        date last_daily_points
        timestamp created_at
        timestamp updated_at
    }
    
    TASKS {
        string id PK
        string title
        text description
        string task_type
        string organization_id FK
        string created_by FK
        integer point_reward
        string status
        json requirements
        date start_date
        date due_date
        timestamp created_at
        timestamp updated_at
    }
    
    USER_TASKS {
        string id PK
        string user_id FK
        string task_id FK
        string status
        json progress_data
        integer points_earned
        timestamp assigned_at
        timestamp started_at
        timestamp completed_at
        timestamp approved_at
        string approved_by FK
        text completion_notes
    }
    
    POINT_TRANSACTIONS {
        string id PK
        string user_id FK
        string transaction_type
        integer amount
        string source_type
        string source_id
        string description
        json metadata
        timestamp created_at
    }
    
    DAILY_POINTS_HISTORY {
        string id PK
        string user_id FK
        string organization_id FK
        integer base_points
        integer streak_bonus
        integer total_awarded
        date points_date
        timestamp created_at
    }
    
    POINT_CONFIGURATIONS {
        string id PK
        string organization_id FK
        string config_type
        json config_value
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    
    TASK_CATEGORIES {
        string id PK
        string name
        string description
        string organization_id FK
        string color_code
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    
    USER_POINTS ||--|| USERS : user_id
    TASKS ||--o{ USER_TASKS : task_id
    USER_TASKS ||--|| USERS : user_id
    POINT_TRANSACTIONS ||--|| USERS : user_id
    DAILY_POINTS_HISTORY ||--|| USERS : user_id
</mermaid>

## 📋 Table Definitions

### 1. USER_POINTS
**Purpose**: Theo dõi điểm số tổng thể của mỗi user

```sql
CREATE TABLE user_points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(255) NOT NULL,
    organization_id VARCHAR(255),
    total_points BIGINT DEFAULT 0,
    available_points BIGINT DEFAULT 0,
    spent_points BIGINT DEFAULT 0,
    pending_points BIGINT DEFAULT 0,
    daily_streak INTEGER DEFAULT 0,
    last_daily_points DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(user_id, organization_id),
    INDEX idx_user_points_user_id (user_id),
    INDEX idx_user_points_org_id (organization_id)
);
```

**Columns Explanation**:
- `total_points`: Tổng điểm đã kiếm được từ trước đến nay
- `available_points`: Điểm có thể sử dụng (total - spent - pending)
- `spent_points`: Điểm đã chi tiêu
- `pending_points`: Điểm đang pending (từ tasks chưa được approve)
- `daily_streak`: Số ngày liên tiếp nhận daily points

### 2. TASKS
**Purpose**: Quản lý các nhiệm vụ được tạo bởi Admin

```sql
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    task_type VARCHAR(50) NOT NULL, -- 'global', 'organization', 'personal'
    organization_id VARCHAR(255),
    created_by VARCHAR(255) NOT NULL,
    point_reward INTEGER NOT NULL,
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'paused', 'completed', 'cancelled'
    requirements JSON, -- Task completion requirements
    start_date DATE,
    due_date DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    INDEX idx_tasks_org_id (organization_id),
    INDEX idx_tasks_created_by (created_by),
    INDEX idx_tasks_status (status),
    INDEX idx_tasks_due_date (due_date)
);
```

**Task Types**:
- `global`: Tasks for all users (created by Super Admin)
- `organization`: Tasks for specific organization (created by Org Admin)
- `personal`: Individual tasks (future enhancement)

### 3. USER_TASKS
**Purpose**: Tracking assignment và progress của tasks cho users

```sql
CREATE TABLE user_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(255) NOT NULL,
    task_id UUID NOT NULL REFERENCES tasks(id),
    status VARCHAR(50) DEFAULT 'assigned', -- 'assigned', 'in_progress', 'completed', 'approved', 'rejected'
    progress_data JSON, -- Task progress tracking
    points_earned INTEGER DEFAULT 0,
    assigned_at TIMESTAMP DEFAULT NOW(),
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    approved_at TIMESTAMP,
    approved_by VARCHAR(255),
    completion_notes TEXT,
    
    UNIQUE(user_id, task_id),
    INDEX idx_user_tasks_user_id (user_id),
    INDEX idx_user_tasks_task_id (task_id),
    INDEX idx_user_tasks_status (status)
);
```

### 4. POINT_TRANSACTIONS
**Purpose**: Lịch sử giao dịch điểm chi tiết

```sql
CREATE TABLE point_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(255) NOT NULL,
    transaction_type VARCHAR(50) NOT NULL, -- 'earned', 'spent', 'bonus', 'penalty', 'daily'
    amount INTEGER NOT NULL,
    source_type VARCHAR(50) NOT NULL, -- 'task', 'daily', 'bonus', 'admin', 'exchange'
    source_id VARCHAR(255),
    description TEXT,
    metadata JSON,
    created_at TIMESTAMP DEFAULT NOW(),
    
    INDEX idx_transactions_user_id (user_id),
    INDEX idx_transactions_type (transaction_type),
    INDEX idx_transactions_source (source_type),
    INDEX idx_transactions_created_at (created_at)
);
```

### 5. DAILY_POINTS_HISTORY
**Purpose**: Tracking daily points distribution

```sql
CREATE TABLE daily_points_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(255) NOT NULL,
    organization_id VARCHAR(255),
    base_points INTEGER NOT NULL,
    streak_bonus INTEGER DEFAULT 0,
    total_awarded INTEGER NOT NULL,
    points_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(user_id, points_date),
    INDEX idx_daily_points_user_id (user_id),
    INDEX idx_daily_points_date (points_date),
    INDEX idx_daily_points_org_id (organization_id)
);
```

### 6. POINT_CONFIGURATIONS
**Purpose**: Cấu hình hệ thống điểm cho từng organization

```sql
CREATE TABLE point_configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id VARCHAR(255),
    config_type VARCHAR(50) NOT NULL, -- 'daily_points', 'streak_bonus', 'task_multiplier'
    config_value JSON NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    INDEX idx_point_config_org_id (organization_id),
    INDEX idx_point_config_type (config_type)
);
```

**Config Examples**:
```json
// Daily points configuration
{
  "base_amount": 10,
  "max_streak_days": 30,
  "streak_multiplier": 1.5
}

// Task multiplier configuration
{
  "difficulty_multipliers": {
    "easy": 1.0,
    "medium": 1.5,
    "hard": 2.0
  }
}
```

### 7. TASK_CATEGORIES
**Purpose**: Phân loại nhiệm vụ

```sql
CREATE TABLE task_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    organization_id VARCHAR(255),
    color_code VARCHAR(7), -- Hex color for UI
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    INDEX idx_task_categories_org_id (organization_id),
    INDEX idx_task_categories_active (is_active)
);
```

## 🔗 Database Relationships

### Inter-Service References
- `user_id`: References users trong User Service (usersdb)
- `organization_id`: References organizations trong User Service
- `created_by`, `approved_by`: References users trong User Service

### Internal Relationships
- `user_tasks.task_id` → `tasks.id`
- `point_transactions.source_id` → Various tables based on `source_type`

## 📈 Performance Optimization

### Indexes Strategy
```sql
-- Composite indexes for common queries
CREATE INDEX idx_user_points_lookup ON user_points(user_id, organization_id);
CREATE INDEX idx_user_tasks_active ON user_tasks(user_id, status) WHERE status IN ('assigned', 'in_progress');
CREATE INDEX idx_transactions_recent ON point_transactions(user_id, created_at DESC);
CREATE INDEX idx_daily_points_streak ON daily_points_history(user_id, points_date DESC);

-- Partial indexes for active records
CREATE INDEX idx_tasks_active ON tasks(organization_id, status) WHERE status = 'active';
CREATE INDEX idx_configs_active ON point_configurations(organization_id, config_type) WHERE is_active = true;
```

### Query Optimization
- **User Points Summary**: Single query với aggregation
- **Task Progress**: Efficient joins với proper indexing
- **Point History**: Partitioning by date ranges
- **Daily Processing**: Batch operations với pagination

## 🛡️ Data Integrity

### Constraints
```sql
-- Ensure positive points
ALTER TABLE user_points ADD CONSTRAINT chk_positive_points 
    CHECK (total_points >= 0 AND available_points >= 0);

-- Ensure valid task dates
ALTER TABLE tasks ADD CONSTRAINT chk_task_dates 
    CHECK (due_date >= start_date);

-- Ensure valid point transactions
ALTER TABLE point_transactions ADD CONSTRAINT chk_transaction_amount 
    CHECK ((transaction_type = 'spent' AND amount < 0) OR 
           (transaction_type IN ('earned', 'bonus') AND amount > 0));
```

### Triggers
```sql
-- Auto-update user_points when transactions occur
CREATE TRIGGER trigger_update_user_points 
    AFTER INSERT ON point_transactions
    FOR EACH ROW EXECUTE FUNCTION update_user_points_balance();

-- Auto-update updated_at timestamp
CREATE TRIGGER trigger_updated_at_user_points
    BEFORE UPDATE ON user_points
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();
```

## 📊 Sample Data

### Point Configurations
```sql
-- Global daily points config
INSERT INTO point_configurations (organization_id, config_type, config_value, is_active) VALUES
(NULL, 'daily_points', '{"base_amount": 10, "streak_multiplier": 1.2, "max_streak_bonus": 50}', true),
('org1', 'daily_points', '{"base_amount": 15, "streak_multiplier": 1.5, "max_streak_bonus": 100}', true);

-- Task categories
INSERT INTO task_categories (name, description, organization_id, color_code) VALUES
('Learning', 'Educational tasks and training', NULL, '#3B82F6'),
('Sales', 'Sales related activities', 'org1', '#10B981'),
('Marketing', 'Marketing campaigns and content', 'org1', '#F59E0B');
```

## 🔄 Migration Strategy

### Phase 1: Core Tables
1. Create basic tables: `user_points`, `tasks`, `user_tasks`
2. Implement basic point tracking
3. Add daily points functionality

### Phase 2: Advanced Features
1. Add `point_transactions` for detailed history
2. Implement `point_configurations` for customization
3. Add `task_categories` for organization

### Phase 3: Optimization
1. Add performance indexes
2. Implement triggers and constraints
3. Add data archival strategy

## 📈 Scalability Considerations

### Horizontal Scaling
- **Sharding Strategy**: Shard by `organization_id` 
- **Read Replicas**: Separate read queries for reporting
- **Caching Layer**: Redis for frequently accessed data

### Data Archival
- **Point Transactions**: Archive transactions older than 2 years
- **Daily Points History**: Keep 1 year active, archive older data
- **Completed Tasks**: Archive after 6 months

---

*Database thiết kế để support high performance và scalability cho P-Point system.*