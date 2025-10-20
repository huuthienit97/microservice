# Organization Workflow Architecture

## 📋 Overview

Organization workflow quản lý lifecycle của organizations từ request submission đến approval và management.

## 🔄 Organization Request Approval Flow

### Flow Diagram

```
User submits request
        ↓
  [Validation]
  - Check slug uniqueness
  - Check pending requests
        ↓
  [Template Application]
  - Apply business type template
  - Set limits và features
        ↓
  [Request Created]
  Status: PENDING
        ↓
Super Admin reviews
        ↓
   [Decision]
    /        \
Approve    Reject
   ↓          ↓
Create Org  Notify user
   ↓
Assign requester as owner
   ↓
User can manage organization
```

## 🎯 Request Lifecycle

### 1. Request Submission

**By**: Any authenticated user

**Process:**
```typescript
1. Validate organization data
   - Name, slug, business type
   - Industry, size category
   - Contact information

2. Check constraints
   - Slug must be unique
   - User cannot have pending request
   
3. Apply business type template
   - Set maxUsers, maxTeams, maxProjects
   - Set subscription tier
   - Apply feature settings
   
4. Create request (status: PENDING)

5. Notify Super Admins
```

### 2. Admin Review

**By**: Super Admin

**Process:**
```typescript
1. Get pending requests
   - Filter by status, business type
   - Sort by date, expected users
   
2. Review request details
   - Organization data
   - Business justification
   - Supporting documents
   
3. Make decision
   - Approve với optional customizations
   - Reject với reason
   - Request more information
```

### 3. Request Approval

**Process:**
```typescript
1. Validate request
   - Must be PENDING status
   - Request must exist
   
2. Create/Update organization
   - Apply organization data
   - Apply admin customizations
   - Set subscription, limits
   
3. Assign requester as owner
   - Update user profile
   - Assign Organization Admin role
   
4. Update request status
   - Status: APPROVED
   - Set reviewer, review notes
   - Set reviewed timestamp
   
5. Notify requester
   - Send approval notification
   - Include organization details
```

### 4. Request Rejection

**Process:**
```typescript
1. Update request status
   - Status: REJECTED
   - Set reviewer, review notes
   - Set rejection reason
   
2. Notify requester
   - Send rejection notification
   - Include reason và feedback
```

## 🏢 Business Type Templates

### Template System

Mỗi business type có predefined configuration:

```typescript
interface BusinessTypeTemplate {
  maxUsers: number;        // Max users allowed
  maxTeams: number;        // Max teams allowed
  maxProjects: number;     // Max projects allowed
  subscription: string;    // Subscription tier
  settings: {
    features: string[];    // Enabled features
  };
}
```

### Available Templates

**1. Small Business**
```json
{
  "maxUsers": 50,
  "maxTeams": 5,
  "maxProjects": 25,
  "subscription": "basic",
  "features": [
    "basic_user_management",
    "simple_team_structure",
    "file_storage_5gb"
  ]
}
```

**2. Corporation**
```json
{
  "maxUsers": 1000,
  "maxTeams": 50,
  "maxProjects": 200,
  "subscription": "premium",
  "features": [
    "advanced_user_management",
    "complex_hierarchy",
    "sso_integration",
    "file_storage_100gb"
  ]
}
```

**3. Conglomerate**
```json
{
  "maxUsers": -1,          // Unlimited
  "maxTeams": -1,          // Unlimited
  "maxProjects": -1,       // Unlimited
  "subscription": "enterprise",
  "features": [
    "multi_org_management",
    "subsidiary_management",
    "enterprise_sso",
    "white_label"
  ]
}
```

**4. Educational**
```json
{
  "maxUsers": 5000,
  "maxTeams": 100,
  "maxProjects": 500,
  "subscription": "educational",
  "features": [
    "student_management",
    "faculty_management",
    "parent_portal",
    "unlimited_storage"
  ]
}
```

## 🔄 Modification Request Flow

### When to Use

Organization Admin muốn upgrade subscription, increase limits, hoặc change configuration.

### Flow

```
Organization Admin submits modification
        ↓
  [Validation]
  - User must be org admin
  - No pending modification
        ↓
  [Store Changes]
  - New organization data
  - Original data (for comparison)
        ↓
  [Request Created]
  Status: PENDING, Type: MODIFY
        ↓
Super Admin reviews changes
        ↓
   [Approve]
      ↓
  Update organization
      ↓
  Apply new configuration
```

### Modification Request Data

```typescript
{
  requestType: "modify",
  organizationId: "existing-org-id",
  organizationData: {
    // New values
    name: "Updated Name",
    subscription: "enterprise",
    maxUsers: 2000
  },
  verificationData: {
    originalData: {
      // Original values for comparison
      name: "Original Name",
      subscription: "premium",
      maxUsers: 1000
    }
  }
}
```

## 👥 Organization Member Management

### Add Member Flow

```
1. Admin adds user to organization
   ↓
2. Update user profile
   - Set organizationId
   ↓
3. Assign role
   - Create UserRole với organization scope
   ↓
4. User can access organization resources
```

### Remove Member Flow

```
1. Admin removes user
   ↓
2. Update user profile
   - Set organizationId = null
   ↓
3. Deactivate organization roles
   - UserRole.isActive = false
   ↓
4. User loses organization access
```

### Owner Assignment

```
1. Super Admin assigns owner
   ↓
2. Verify organization has no owner
   ↓
3. Add user to organization (if not member)
   ↓
4. Assign "Organization Admin" role
   ↓
5. User becomes organization owner
```

**Rules:**
- Each organization can have only ONE owner
- Owner has Organization Admin role
- Owner cannot be removed unless transferring ownership

## 🏗️ Organization Hierarchy

### Parent-Child Relationships

```
Conglomerate Org (Parent)
  ├─ Subsidiary 1 (Child)
  │   ├─ Department A
  │   └─ Department B
  └─ Subsidiary 2 (Child)
      ├─ Division X
      └─ Division Y
```

### Database Structure

```typescript
Organization {
  id: string
  parentOrgId: string | null
  subsidiaries: string[]
  childOrgs: Organization[]   // Relation
  parentOrg: Organization     // Relation
}
```

## 📊 Request Statistics

### Summary Tracking

```typescript
{
  "pending": {
    "startup": 10,
    "corporation": 5,
    "educational": 2
  },
  "approved": {
    "startup": 50,
    "corporation": 20
  },
  "rejected": {
    "startup": 5
  }
}
```

### Admin Dashboard Metrics

- Total pending requests
- Requests by business type
- Average approval time
- Approval/rejection ratio
- Expected users across all requests

## 🔐 Authorization Rules

### Who Can Do What

**Submit Organization Request:**
- Any authenticated user
- Cannot have pending request
- Slug must be unique

**Submit Modification Request:**
- Organization Admin only
- Must be admin of target organization
- Cannot have pending modification

**Approve/Reject Request:**
- Super Admin only
- Requires `organizations:write` permission

**Manage Organization:**
- Super Admin - All organizations
- Organization Admin - Own organization only

## Code Examples

### Complete Request Workflow

```typescript
// User submits request
const request = await OrganizationRequestService.createRequest(
  userId,
  {
    organizationData: {
      name: 'My Startup',
      slug: 'my-startup',
      businessType: 'startup',
      industry: 'Technology',
      sizeCategory: 'small',
      expectedUsers: 10
    },
    businessJustification: 'Building innovative product',
    documents: []
  }
);

// Admin reviews
const requests = await OrganizationRequestService.getAdminRequests({
  status: 'pending',
  limit: 20
});

// Admin approves
const result = await OrganizationRequestService.approveRequest(
  requestId,
  adminUserId,
  {
    reviewNotes: 'Approved - good business case',
    customizations: {
      subscription: 'premium' // Upgrade from basic
    }
  }
);

// Organization created, user is owner
const org = result.data.organization;
const userProfile = await UserService.getUserProfile(userId);
// userProfile.organizationId === org.id
```

