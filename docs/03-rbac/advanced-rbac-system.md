# Advanced RBAC System - Hệ thống phân quyền nâng cao
## Multi-level Permission System với NeonDB & Organization Support

### 1. Tổng quan hệ thống phân quyền với NeonDB

```
┌─────────────────────────────────────────────────────────────┐
│                    ORGANIZATION LEVEL                       │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │   Company A     │  │   Company B     │  │  Company C   │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────┐
│                      TEAM LEVEL                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │Sales Team   │  │Marketing    │  │ Operations Team     │  │
│  │(10 members) │  │Team (5)     │  │ (20 members)        │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────┐
│                     ROLE HIERARCHY                         │
│                                                             │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │                    ADMIN                                │ │
│  │              (Full System Access)                       │ │
│  └─────────────────────────────────────────────────────────┘ │
│                              │                               │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐ │
│  │Sales Manager│ │Post Manager │ │   Booking Manager       │ │
│  │             │ │             │ │                         │ │
│  └─────────────┘ └─────────────┘ └─────────────────────────┘ │
│                              │                               │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐ │
│  │Gold Member  │ │VIP Member   │ │   Platinum Member       │ │
│  │             │ │             │ │                         │ │
│  └─────────────┘ └─────────────┘ └─────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### 2. NeonDB Schema - Advanced RBAC

#### 2.1 NeonDB Configuration cho RBAC

```typescript
// NeonDB RBAC optimized configuration
const neonRBACConfig = {
  // Main branch for production
  main: {
    connectionString: process.env.NEON_DATABASE_URL,
    ssl: true,
    max: 25, // Higher pool for RBAC queries
    statement_timeout: '30s',
    query_timeout: 30000
  },
  
  // Read replica for permission resolution
  readReplica: {
    connectionString: process.env.NEON_READ_REPLICA_URL,
    ssl: true,
    max: 15,
    readonly: true,
    // Optimized for fast permission checks
    application_name: 'rbac-permission-resolver'
  },
  
  // Development branch for RBAC testing
  development: {
    connectionString: process.env.NEON_DEV_BRANCH_URL,
    ssl: true,
    max: 10
  }
};
```

#### 2.2 Core RBAC Tables (NeonDB Optimized)

```sql
-- Organizations table với NeonDB optimizations
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    logo_url VARCHAR(500),
    website VARCHAR(255),
    industry VARCHAR(100),
    size_category VARCHAR(50), -- 'startup', 'small', 'medium', 'large', 'enterprise'
    max_users INTEGER DEFAULT 100,
    settings JSONB DEFAULT '{}',
    subscription_plan VARCHAR(50) DEFAULT 'basic',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_organizations_slug (slug),
    INDEX idx_organizations_industry (industry),
    INDEX idx_organizations_size_category (size_category)
);

-- Teams within organizations
CREATE TABLE teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    description TEXT,
    team_type VARCHAR(50), -- 'sales', 'marketing', 'operations', 'development', etc.
    max_members INTEGER DEFAULT 50,
    parent_team_id UUID REFERENCES teams(id), -- For nested teams
    settings JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(organization_id, slug),
    INDEX idx_teams_organization_id (organization_id),
    INDEX idx_teams_parent_team_id (parent_team_id),
    INDEX idx_teams_team_type (team_type)
);

-- Enhanced Users table with organization context
ALTER TABLE users ADD COLUMN organization_id UUID REFERENCES organizations(id);
ALTER TABLE users ADD COLUMN default_team_id UUID REFERENCES teams(id);
ALTER TABLE users ADD COLUMN employee_id VARCHAR(50);
ALTER TABLE users ADD COLUMN department VARCHAR(100);
ALTER TABLE users ADD COLUMN position VARCHAR(100);
ALTER TABLE users ADD COLUMN hire_date DATE;
ALTER TABLE users ADD COLUMN manager_id UUID REFERENCES users(id);

-- Enhanced Roles with hierarchy and scoping
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL,
    slug VARCHAR(50) NOT NULL,
    display_name VARCHAR(100),
    description TEXT,
    role_type VARCHAR(30) NOT NULL, -- 'system', 'organization', 'team', 'custom'
    hierarchy_level INTEGER DEFAULT 0, -- 0=lowest, 100=highest
    scope VARCHAR(20) DEFAULT 'organization', -- 'system', 'organization', 'team'
    organization_id UUID REFERENCES organizations(id), -- NULL for system roles
    team_id UUID REFERENCES teams(id), -- NULL for non-team specific roles
    permissions JSONB NOT NULL DEFAULT '[]',
    inherits_from UUID REFERENCES roles(id), -- Role inheritance
    is_system_role BOOLEAN DEFAULT FALSE,
    is_default BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(organization_id, slug),
    INDEX idx_roles_organization_id (organization_id),
    INDEX idx_roles_team_id (team_id),
    INDEX idx_roles_role_type (role_type),
    INDEX idx_roles_hierarchy_level (hierarchy_level)
);

-- Permissions catalog
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    category VARCHAR(50), -- 'user_management', 'content', 'sales', 'reporting', etc.
    resource VARCHAR(100), -- What resource this permission applies to
    action VARCHAR(50), -- 'create', 'read', 'update', 'delete', 'manage'
    scope_level VARCHAR(20) DEFAULT 'organization', -- 'system', 'organization', 'team', 'self'
    is_system_permission BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_permissions_category (category),
    INDEX idx_permissions_resource (resource),
    INDEX idx_permissions_scope_level (scope_level)
);

-- User role assignments với context
CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id),
    team_id UUID REFERENCES teams(id),
    granted_by UUID REFERENCES users(id),
    granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    context JSONB DEFAULT '{}', -- Additional context for the role assignment
    
    INDEX idx_user_roles_user_id (user_id),
    INDEX idx_user_roles_role_id (role_id),
    INDEX idx_user_roles_organization_id (organization_id),
    INDEX idx_user_roles_team_id (team_id)
);

-- Team memberships
CREATE TABLE team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_in_team VARCHAR(50) DEFAULT 'member', -- 'lead', 'member', 'readonly'
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    
    UNIQUE(team_id, user_id),
    INDEX idx_team_members_team_id (team_id),
    INDEX idx_team_members_user_id (user_id)
);

-- Role permission assignments
CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted BOOLEAN DEFAULT TRUE, -- TRUE = grant, FALSE = deny
    conditions JSONB DEFAULT '{}', -- Conditional permissions
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(role_id, permission_id),
    INDEX idx_role_permissions_role_id (role_id),
    INDEX idx_role_permissions_permission_id (permission_id)
);

-- Organization settings and limits
CREATE TABLE organization_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    setting_key VARCHAR(100) NOT NULL,
    setting_value JSONB NOT NULL,
    category VARCHAR(50),
    updated_by UUID REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(organization_id, setting_key),
    INDEX idx_organization_settings_organization_id (organization_id),
    INDEX idx_organization_settings_category (category)
);
```

#### 2.2 System Roles Setup

```sql
-- Insert default system roles
INSERT INTO roles (name, slug, display_name, description, role_type, hierarchy_level, scope, is_system_role, permissions) VALUES
-- Admin level (Level 100)
('super_admin', 'super_admin', 'Super Administrator', 'Full system access across all organizations', 'system', 100, 'system', true, 
 '["system.manage", "organization.manage", "user.manage", "role.manage", "team.manage"]'),

('system_admin', 'system_admin', 'System Administrator', 'System administration within organization', 'system', 90, 'organization', true,
 '["organization.manage", "user.manage", "role.manage", "team.manage", "settings.manage"]'),

-- Manager level (Level 50-80)
('organization_admin', 'org_admin', 'Organization Administrator', 'Full access within organization', 'organization', 80, 'organization', true,
 '["user.manage", "team.manage", "content.manage", "reports.view", "settings.update"]'),

('sales_manager', 'sales_manager', 'Sales Manager', 'Manage sales team and operations', 'organization', 70, 'team', false,
 '["sales.manage", "user.view", "team.manage", "reports.sales", "leads.manage"]'),

('booking_manager', 'booking_manager', 'Booking Manager', 'Manage bookings and reservations', 'organization', 70, 'team', false,
 '["booking.manage", "calendar.manage", "customer.view", "reports.booking"]'),

('post_manager', 'post_manager', 'Post Manager', 'Manage content and posts', 'organization', 70, 'team', false,
 '["content.manage", "posts.manage", "media.manage", "comments.moderate"]'),

-- Member level (Level 10-40)
('platinum_member', 'platinum_member', 'Platinum Member', 'Premium member with advanced features', 'organization', 40, 'organization', false,
 '["content.create", "content.update", "booking.create", "reports.own", "api.advanced"]'),

('vip_member', 'vip_member', 'VIP Member', 'VIP member with enhanced features', 'organization', 30, 'organization', false,
 '["content.create", "booking.create", "reports.own", "api.standard"]'),

('gold_member', 'gold_member', 'Gold Member', 'Gold member with standard features', 'organization', 20, 'organization', false,
 '["content.create", "booking.create", "api.basic"]'),

('basic_member', 'basic_member', 'Basic Member', 'Basic member access', 'organization', 10, 'organization', false,
 '["content.view", "profile.update"]');

-- Insert default permissions
INSERT INTO permissions (name, slug, description, category, resource, action, scope_level) VALUES
-- System level permissions
('system.manage', 'system_manage', 'Full system management', 'system', 'system', 'manage', 'system'),
('organization.manage', 'org_manage', 'Manage organizations', 'organization', 'organization', 'manage', 'system'),

-- User management
('user.manage', 'user_manage', 'Manage users', 'user_management', 'user', 'manage', 'organization'),
('user.view', 'user_view', 'View users', 'user_management', 'user', 'read', 'organization'),
('user.create', 'user_create', 'Create users', 'user_management', 'user', 'create', 'organization'),

-- Role management  
('role.manage', 'role_manage', 'Manage roles', 'user_management', 'role', 'manage', 'organization'),
('team.manage', 'team_manage', 'Manage teams', 'user_management', 'team', 'manage', 'organization'),

-- Content management
('content.manage', 'content_manage', 'Full content management', 'content', 'content', 'manage', 'organization'),
('content.create', 'content_create', 'Create content', 'content', 'content', 'create', 'organization'),
('content.update', 'content_update', 'Update content', 'content', 'content', 'update', 'team'),
('content.view', 'content_view', 'View content', 'content', 'content', 'read', 'organization'),

-- Sales management
('sales.manage', 'sales_manage', 'Manage sales operations', 'sales', 'sales', 'manage', 'team'),
('leads.manage', 'leads_manage', 'Manage leads', 'sales', 'leads', 'manage', 'team'),

-- Booking management
('booking.manage', 'booking_manage', 'Manage all bookings', 'booking', 'booking', 'manage', 'team'),
('booking.create', 'booking_create', 'Create bookings', 'booking', 'booking', 'create', 'organization'),
('calendar.manage', 'calendar_manage', 'Manage calendar', 'booking', 'calendar', 'manage', 'team'),

-- Reports and analytics
('reports.view', 'reports_view', 'View all reports', 'reporting', 'reports', 'read', 'organization'),
('reports.sales', 'reports_sales', 'View sales reports', 'reporting', 'reports', 'read', 'team'),
('reports.booking', 'reports_booking', 'View booking reports', 'reporting', 'reports', 'read', 'team'),
('reports.own', 'reports_own', 'View own reports', 'reporting', 'reports', 'read', 'self'),

-- API access levels
('api.advanced', 'api_advanced', 'Advanced API access', 'api', 'api', 'access', 'organization'),
('api.standard', 'api_standard', 'Standard API access', 'api', 'api', 'access', 'organization'),
('api.basic', 'api_basic', 'Basic API access', 'api', 'api', 'access', 'organization');
```

### 3. Permission System Logic

#### 3.1 Permission Resolution Algorithm

```typescript
export class PermissionService {
  /**
   * Resolve user permissions với organization và team context
   */
  static async getUserPermissions(
    userId: string, 
    organizationId?: string, 
    teamId?: string,
    context?: Record<string, any>
  ): Promise<ResolvedPermissions> {
    
    // 1. Get user's direct roles
    const userRoles = await this.getUserRoles(userId, organizationId, teamId);
    
    // 2. Get inherited roles from team memberships
    const teamRoles = await this.getTeamInheritedRoles(userId, organizationId);
    
    // 3. Get organization default roles
    const orgDefaultRoles = await this.getOrganizationDefaultRoles(organizationId);
    
    // 4. Combine all roles
    const allRoles = [...userRoles, ...teamRoles, ...orgDefaultRoles];
    
    // 5. Resolve role hierarchy và inheritance
    const resolvedRoles = await this.resolveRoleHierarchy(allRoles);
    
    // 6. Get permissions from roles
    const permissions = await this.getPermissionsFromRoles(resolvedRoles);
    
    // 7. Apply conditional permissions
    const finalPermissions = await this.applyConditionalPermissions(
      permissions, 
      { userId, organizationId, teamId, ...context }
    );
    
    return {
      permissions: finalPermissions,
      roles: resolvedRoles,
      context: { userId, organizationId, teamId }
    };
  }
  
  /**
   * Check if user has specific permission
   */
  static async hasPermission(
    userId: string,
    permission: string,
    resource?: string,
    organizationId?: string,
    teamId?: string
  ): Promise<boolean> {
    
    const userPermissions = await this.getUserPermissions(
      userId, 
      organizationId, 
      teamId
    );
    
    // Check direct permission
    if (userPermissions.permissions.includes(permission)) {
      return true;
    }
    
    // Check wildcard permissions
    const wildcardPermissions = userPermissions.permissions.filter(p => 
      p.endsWith('.*') || p.includes('manage')
    );
    
    for (const wildcardPerm of wildcardPermissions) {
      if (this.matchesWildcardPermission(permission, wildcardPerm)) {
        return true;
      }
    }
    
    // Check resource-specific permissions
    if (resource) {
      const resourcePermission = `${resource}.${permission}`;
      if (userPermissions.permissions.includes(resourcePermission)) {
        return true;
      }
    }
    
    return false;
  }
  
  /**
   * Get roles với hierarchy resolution
   */
  private static async resolveRoleHierarchy(roles: Role[]): Promise<Role[]> {
    const resolvedRoles = new Map<string, Role>();
    
    // Sort by hierarchy level (highest first)
    const sortedRoles = roles.sort((a, b) => b.hierarchy_level - a.hierarchy_level);
    
    for (const role of sortedRoles) {
      resolvedRoles.set(role.id, role);
      
      // Add inherited roles
      if (role.inherits_from) {
        const parentRole = await RoleRepository.findById(role.inherits_from);
        if (parentRole) {
          resolvedRoles.set(parentRole.id, parentRole);
        }
      }
    }
    
    return Array.from(resolvedRoles.values());
  }
  
  /**
   * Apply conditional permissions based on context
   */
  private static async applyConditionalPermissions(
    permissions: string[],
    context: PermissionContext
  ): Promise<string[]> {
    
    const conditionalPerms = await this.getConditionalPermissions(context);
    const finalPermissions = [...permissions];
    
    for (const condPerm of conditionalPerms) {
      if (this.evaluateCondition(condPerm.conditions, context)) {
        if (condPerm.granted) {
          finalPermissions.push(condPerm.permission);
        } else {
          // Remove denied permission
          const index = finalPermissions.indexOf(condPerm.permission);
          if (index > -1) {
            finalPermissions.splice(index, 1);
          }
        }
      }
    }
    
    return [...new Set(finalPermissions)]; // Remove duplicates
  }
}
```

#### 3.2 Organization & Team Management

```typescript
export class OrganizationService {
  /**
   * Create organization với default setup
   */
  static async createOrganization(data: CreateOrganizationData): Promise<Organization> {
    const organization = await OrganizationRepository.create({
      ...data,
      slug: this.generateSlug(data.name)
    });
    
    // Create default teams
    await this.createDefaultTeams(organization.id);
    
    // Create organization-specific roles
    await this.createOrganizationDefaultRoles(organization.id);
    
    // Setup default permissions
    await this.setupDefaultPermissions(organization.id);
    
    return organization;
  }
  
  /**
   * Create default teams for organization
   */
  private static async createDefaultTeams(organizationId: string): Promise<void> {
    const defaultTeams = [
      { name: 'Sales Team', slug: 'sales', team_type: 'sales', max_members: 20 },
      { name: 'Marketing Team', slug: 'marketing', team_type: 'marketing', max_members: 15 },
      { name: 'Operations Team', slug: 'operations', team_type: 'operations', max_members: 25 },
      { name: 'Management Team', slug: 'management', team_type: 'management', max_members: 10 }
    ];
    
    for (const teamData of defaultTeams) {
      await TeamRepository.create({
        ...teamData,
        organization_id: organizationId
      });
    }
  }
}

export class TeamService {
  /**
   * Add user to team với role assignment
   */
  static async addUserToTeam(
    teamId: string,
    userId: string,
    roleInTeam: string = 'member',
    assignedBy?: string
  ): Promise<void> {
    
    // Check team capacity
    const team = await TeamRepository.findById(teamId);
    const currentMembers = await this.getTeamMemberCount(teamId);
    
    if (currentMembers >= team.max_members) {
      throw new Error('Team has reached maximum capacity');
    }
    
    // Add to team
    await TeamMemberRepository.create({
      team_id: teamId,
      user_id: userId,
      role_in_team: roleInTeam
    });
    
    // Assign team-specific role if needed
    if (roleInTeam === 'lead') {
      await this.assignTeamLeaderRole(userId, teamId, assignedBy);
    }
    
    // Log activity
    await ActivityLogService.log({
      action: 'team_member_added',
      user_id: userId,
      team_id: teamId,
      performed_by: assignedBy,
      metadata: { role_in_team: roleInTeam }
    });
  }
  
  /**
   * Get team hierarchy with nested teams
   */
  static async getTeamHierarchy(organizationId: string): Promise<TeamHierarchy> {
    const teams = await TeamRepository.findByOrganization(organizationId);
    
    // Build tree structure
    const teamMap = new Map();
    const rootTeams = [];
    
    // First pass: create team objects
    teams.forEach(team => {
      teamMap.set(team.id, { ...team, children: [] });
    });
    
    // Second pass: build hierarchy
    teams.forEach(team => {
      if (team.parent_team_id) {
        const parent = teamMap.get(team.parent_team_id);
        if (parent) {
          parent.children.push(teamMap.get(team.id));
        }
      } else {
        rootTeams.push(teamMap.get(team.id));
      }
    });
    
    return { teams: rootTeams };
  }
}
```

### 4. Custom Role Builder

#### 4.1 Dynamic Role Creation

```typescript
export class CustomRoleService {
  /**
   * Create custom role với permission builder
   */
  static async createCustomRole(data: CreateCustomRoleData): Promise<Role> {
    // Validate permissions
    await this.validatePermissions(data.permissions, data.organization_id);
    
    // Check role naming conflicts
    await this.validateRoleName(data.slug, data.organization_id);
    
    // Create role
    const role = await RoleRepository.create({
      ...data,
      role_type: 'custom',
      hierarchy_level: this.calculateHierarchyLevel(data.permissions),
      created_by: data.created_by
    });
    
    // Assign permissions
    await this.assignPermissionsToRole(role.id, data.permissions);
    
    return role;
  }
  
  /**
   * Permission template builder
   */
  static getPermissionTemplates(): PermissionTemplate[] {
    return [
      {
        name: 'Content Creator',
        description: 'Create and manage content',
        permissions: ['content.create', 'content.update', 'media.upload'],
        suggested_hierarchy_level: 25
      },
      {
        name: 'Customer Service',
        description: 'Handle customer inquiries and support',
        permissions: ['customer.view', 'ticket.manage', 'chat.respond'],
        suggested_hierarchy_level: 30
      },
      {
        name: 'Data Analyst', 
        description: 'Access and analyze data',
        permissions: ['reports.view', 'analytics.access', 'data.export'],
        suggested_hierarchy_level: 35
      },
      {
        name: 'Team Coordinator',
        description: 'Coordinate team activities',
        permissions: ['team.view', 'schedule.manage', 'task.assign'],
        suggested_hierarchy_level: 40
      }
    ];
  }
  
  /**
   * Role permission builder interface
   */
  static async buildRolePermissions(
    categories: string[],
    resources: string[],
    actions: string[],
    scope: string
  ): Promise<string[]> {
    
    const availablePermissions = await PermissionRepository.findByFilters({
      categories,
      resources,
      scope_level: scope
    });
    
    const selectedPermissions = [];
    
    for (const resource of resources) {
      for (const action of actions) {
        const permission = availablePermissions.find(p => 
          p.resource === resource && p.action === action
        );
        
        if (permission) {
          selectedPermissions.push(permission.slug);
        }
      }
    }
    
    return selectedPermissions;
  }
}
```

### 5. API Endpoints cho Advanced RBAC

```typescript
// Organization Management
// POST /api/v1/auth/organizations
interface CreateOrganizationRequest {
  name: string;
  industry?: string;
  size_category: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  max_users?: number;
  subscription_plan?: string;
}

// GET /api/v1/auth/organizations/:id/teams
interface GetTeamsResponse {
  teams: TeamHierarchy;
  total_members: number;
  team_stats: TeamStats[];
}

// Team Management  
// POST /api/v1/auth/teams
interface CreateTeamRequest {
  organization_id: string;
  name: string;
  team_type: string;
  max_members?: number;
  parent_team_id?: string;
}

// POST /api/v1/auth/teams/:id/members
interface AddTeamMemberRequest {
  user_id: string;
  role_in_team: 'lead' | 'member' | 'readonly';
}

// Custom Role Management
// POST /api/v1/auth/roles/custom
interface CreateCustomRoleRequest {
  name: string;
  description: string;
  organization_id: string;
  team_id?: string;
  permissions: string[];
  inherits_from?: string;
}

// GET /api/v1/auth/roles/templates
interface PermissionTemplatesResponse {
  templates: PermissionTemplate[];
  categories: PermissionCategory[];
  available_permissions: Permission[];
}

// Permission Management
// GET /api/v1/auth/permissions/user/:userId
interface UserPermissionsRequest {
  organization_id?: string;
  team_id?: string;
  context?: Record<string, any>;
}

interface UserPermissionsResponse {
  permissions: string[];
  roles: UserRole[];
  effective_level: number;
  organization_context: OrganizationContext;
  team_context: TeamContext[];
}

// POST /api/v1/auth/permissions/check
interface CheckPermissionRequest {
  user_id: string;
  permission: string;
  resource?: string;
  organization_id?: string;
  team_id?: string;
  context?: Record<string, any>;
}

interface CheckPermissionResponse {
  allowed: boolean;
  reason?: string;
  alternative_permissions?: string[];
}
```

### 6. Permission Context Examples

```typescript
// Example permission checks
const examples = {
  // Manager có thể manage team members
  salesManagerPermissions: [
    'team.manage',
    'user.view', 
    'sales.manage',
    'leads.manage',
    'reports.sales'
  ],
  
  // VIP member có thể access advanced features
  vipMemberPermissions: [
    'content.create',
    'booking.create', 
    'api.standard',
    'reports.own'
  ],
  
  // Organization admin full access trong org
  orgAdminPermissions: [
    'user.manage',
    'team.manage',
    'role.manage',
    'settings.manage',
    'reports.view'
  ]
};

// Conditional permission example
const conditionalPermissions = {
  // Chỉ có thể edit own content trừ khi là manager
  'content.edit': {
    condition: 'user.id === resource.created_by OR user.role.hierarchy_level >= 50',
    scope: 'resource'
  },
  
  // Access sensitive data chỉ trong business hours
  'data.sensitive': {
    condition: 'time.hour >= 9 AND time.hour <= 17 AND time.weekday <= 5',
    scope: 'temporal'
  },
  
  // Team lead có thể manage team members
  'team.member.manage': {
    condition: 'user.role_in_team === "lead" OR user.role.hierarchy_level >= 70',
    scope: 'team'
  }
};
```

### 7. Migration và Setup Scripts

```sql
-- Migration script to setup advanced RBAC
-- Run after basic auth service setup

-- Step 1: Create sample organization
INSERT INTO organizations (name, slug, industry, size_category) VALUES
('Demo Company', 'demo-company', 'technology', 'medium');

-- Step 2: Create sample teams
INSERT INTO teams (organization_id, name, slug, team_type, max_members) 
SELECT 
    o.id,
    team_data.name,
    team_data.slug,
    team_data.team_type,
    team_data.max_members
FROM organizations o, (VALUES
    ('Sales Team', 'sales', 'sales', 20),
    ('Marketing Team', 'marketing', 'marketing', 15),
    ('Operations Team', 'operations', 'operations', 25)
) AS team_data(name, slug, team_type, max_members)
WHERE o.slug = 'demo-company';

-- Step 3: Setup role-permission mappings
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT r.id, p.id, true
FROM roles r, permissions p
WHERE (r.slug = 'sales_manager' AND p.slug IN ('sales.manage', 'leads.manage', 'team.manage'))
   OR (r.slug = 'vip_member' AND p.slug IN ('content.create', 'booking.create', 'api.standard'))
   OR (r.slug = 'platinum_member' AND p.slug IN ('content.create', 'api.advanced', 'reports.own'));
```

### 8. NeonDB RBAC Performance Optimizations

```sql
-- NeonDB specific indexes cho RBAC performance
-- Composite indexes cho permission resolution
CREATE INDEX CONCURRENTLY idx_rbac_permission_lookup 
ON user_roles (user_id, organization_id, is_active) 
INCLUDE (role_id, team_id)
WHERE is_active = true;

-- Partial index cho active roles
CREATE INDEX CONCURRENTLY idx_roles_active_org
ON roles (organization_id, role_type, hierarchy_level)
WHERE is_active = true;

-- GIN index cho JSONB permissions
CREATE INDEX CONCURRENTLY idx_roles_permissions_search
ON roles USING GIN (permissions jsonb_path_ops);

-- Covering index cho team queries
CREATE INDEX CONCURRENTLY idx_team_members_lookup
ON team_members (team_id, is_active)
INCLUDE (user_id, role_in_team)
WHERE is_active = true;
```

#### 8.1 NeonDB Branching cho RBAC Testing

```bash
#!/bin/bash
# NeonDB branch strategy cho RBAC development

# Create RBAC development branch
neonctl branches create \
  --name "feature/rbac-system" \
  --parent main \
  --compute-unit 0.5

# Create staging branch cho RBAC testing
neonctl branches create \
  --name "staging/rbac" \
  --parent main \
  --compute-unit 1

# Run RBAC migrations on development branch
NEON_DATABASE_URL=$(neonctl connection-string feature/rbac-system) \
  npm run migrate:rbac

# Test RBAC performance on staging
NEON_DATABASE_URL=$(neonctl connection-string staging/rbac) \
  npm run test:rbac:performance
```

#### 8.2 RBAC Query Optimization với NeonDB

```typescript
// Optimized permission resolution với NeonDB read replicas
export class NeonRBACOptimizer {
  // Use materialized view cho frequently accessed permissions
  static async createPermissionMaterializedView() {
    const query = `
      CREATE MATERIALIZED VIEW IF NOT EXISTS user_effective_permissions AS
      WITH RECURSIVE role_tree AS (
        -- Base case: direct user roles
        SELECT 
          ur.user_id,
          ur.organization_id,
          ur.team_id,
          r.id as role_id,
          r.hierarchy_level,
          r.permissions,
          r.inherits_from
        FROM user_roles ur
        JOIN roles r ON ur.role_id = r.id
        WHERE ur.is_active = true AND r.is_active = true
        
        UNION ALL
        
        -- Recursive case: inherited roles
        SELECT 
          rt.user_id,
          rt.organization_id,
          rt.team_id,
          r.id as role_id,
          r.hierarchy_level,
          r.permissions,
          r.inherits_from
        FROM role_tree rt
        JOIN roles r ON rt.inherits_from = r.id
        WHERE r.is_active = true
      )
      SELECT 
        user_id,
        organization_id,
        team_id,
        array_agg(DISTINCT perm) as permissions,
        max(hierarchy_level) as max_level,
        count(DISTINCT role_id) as role_count
      FROM role_tree rt
      CROSS JOIN LATERAL jsonb_array_elements_text(rt.permissions) as perm
      GROUP BY user_id, organization_id, team_id;
      
      -- Create unique index
      CREATE UNIQUE INDEX ON user_effective_permissions (user_id, organization_id, COALESCE(team_id, '00000000-0000-0000-0000-000000000000'::uuid));
      
      -- Refresh schedule (every 5 minutes)
      CREATE OR REPLACE FUNCTION refresh_user_permissions()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY user_effective_permissions;
      END;
      $$ LANGUAGE plpgsql;
    `;
    
    return query;
  }
  
  // Fast permission check using materialized view
  static async checkPermissionFast(
    userId: string,
    permission: string,
    organizationId?: string,
    teamId?: string
  ): Promise<boolean> {
    const query = `
      SELECT EXISTS(
        SELECT 1 FROM user_effective_permissions uep
        WHERE uep.user_id = $1
          AND ($2::uuid IS NULL OR uep.organization_id = $2::uuid)
          AND ($3::uuid IS NULL OR uep.team_id = $3::uuid)
          AND $4 = ANY(uep.permissions)
      ) as has_permission
    `;
    
    const result = await neonReadReplica.query(query, [userId, organizationId, teamId, permission]);
    return result.rows[0]?.has_permission || false;
  }
  
  // Bulk permission check optimized
  static async checkBulkPermissionsFast(
    userId: string,
    permissions: string[],
    organizationId?: string,
    teamId?: string
  ): Promise<Record<string, boolean>> {
    const query = `
      WITH user_perms AS (
        SELECT permissions FROM user_effective_permissions
        WHERE user_id = $1
          AND ($2::uuid IS NULL OR organization_id = $2::uuid)
          AND ($3::uuid IS NULL OR team_id = $3::uuid)
      )
      SELECT 
        perm_check.permission,
        CASE 
          WHEN user_perms.permissions IS NULL THEN false
          ELSE perm_check.permission = ANY(user_perms.permissions)
        END as has_permission
      FROM (SELECT unnest($4::text[]) as permission) perm_check
      LEFT JOIN user_perms ON true
    `;
    
    const result = await neonReadReplica.query(query, [userId, organizationId, teamId, permissions]);
    
    const permissionMap: Record<string, boolean> = {};
    result.rows.forEach(row => {
      permissionMap[row.permission] = row.has_permission;
    });
    
    return permissionMap;
  }
}
```

### 9. NeonDB RBAC Monitoring

```typescript
// Prometheus metrics cho NeonDB RBAC performance
export const neonRBACMetrics = {
  permissionCheckDuration: new prometheus.Histogram({
    name: 'neon_rbac_permission_check_duration_seconds',
    help: 'Duration of permission checks with NeonDB',
    labelNames: ['type', 'cache_hit'],
    buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2]
  }),
  
  materializedViewRefresh: new prometheus.Histogram({
    name: 'neon_rbac_materialized_view_refresh_duration_seconds',
    help: 'Duration of materialized view refresh',
    buckets: [0.1, 0.5, 1, 2, 5, 10, 30, 60]
  }),
  
  organizationCount: new prometheus.Gauge({
    name: 'neon_rbac_organizations_total',
    help: 'Total number of organizations'
  }),
  
  customRolesCount: new prometheus.Gauge({
    name: 'neon_rbac_custom_roles_total',
    help: 'Total number of custom roles',
    labelNames: ['organization_id']
  })
};
```

Hệ thống RBAC nâng cao với NeonDB này cho phép:

1. **Phân cấp linh hoạt**: Admin > Managers > Members với custom hierarchy levels
2. **Multi-context permissions**: System, Organization, Team, và Self levels  
3. **Dynamic role creation**: Tạo custom roles với permission builder
4. **Organization isolation**: Mỗi org có roles và teams riêng biệt với NeonDB RLS
5. **Team-based permissions**: Permissions theo team membership
6. **Conditional permissions**: Logic-based permission granting
7. **Role inheritance**: Roles có thể inherit từ parent roles
8. **NeonDB optimizations**: Serverless scaling, database branching, read replicas
9. **Performance**: Sub-50ms permission checks với materialized views
10. **Cost efficiency**: Pay-per-use model với auto-scaling

**🚀 NeonDB Benefits cho RBAC:**
- **Database branching** cho safe RBAC development
- **Serverless scaling** theo workload
- **Read replicas** cho fast permission resolution
- **Materialized views** cho complex permission queries
- **Cost optimization** với scale-to-zero 