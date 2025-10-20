# Organization Endpoints Documentation

## 📋 Overview

Organization endpoints quản lý organizations, members, và organization request approval workflow.

## Organization Operations

### Get Organizations

**GET** `/api/organizations`

Lấy danh sách organizations.

**Authentication**: Required

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "org-123",
      "name": "My Organization",
      "slug": "my-org",
      "description": "Organization description",
      "subscription": "premium",
      "isActive": true,
      "createdAt": "2025-01-XX..."
    }
  ]
}
```

### Get Organization by ID

**GET** `/api/organizations/:id`

Lấy chi tiết organization.

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "org-123",
    "name": "My Organization",
    "slug": "my-org",
    "description": "...",
    "subscription": "premium",
    "memberCount": 25,
    "isActive": true
  }
}
```

### Get Organization Members

**GET** `/api/organizations/:id/members`

Lấy danh sách members.

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "userId": "user-1",
      "firstName": "John",
      "lastName": "Doe",
      "displayName": "John Doe",
      "roles": [
        {
          "id": "role-1",
          "name": "Organization Admin",
          "level": 8
        }
      ],
      "joinedAt": "2025-01-XX..."
    }
  ]
}
```

### Add Organization Member

**POST** `/api/organizations/:id/members`

Thêm member vào organization.

**Authorization**: Organization Admin

**Request Body:**
```json
{
  "userId": "user-123",
  "roleId": "role-456"
}
```

**Response:** `201 Created`

### Remove Organization Member

**DELETE** `/api/organizations/:id/members/:userId`

Remove member khỏi organization.

**Authorization**: Organization Admin

**Response:** `200 OK`

### Assign Organization Owner

**PUT** `/api/organizations/:id/owner`

Assign Organization Admin role làm owner.

**Authorization**: Super Admin only

**Request Body:**
```json
{
  "userId": "user-123"
}
```

**Response:** `200 OK`

## Organization Request Workflow

### Submit Organization Request

**POST** `/api/organization-requests`

Submit request để tạo organization mới.

**Authentication**: Required

**Request Body:**
```json
{
  "organizationData": {
    "name": "My New Organization",
    "slug": "my-new-org",
    "businessType": "startup",
    "industry": "Technology",
    "sizeCategory": "small",
    "expectedUsers": 25,
    "website": "https://example.com",
    "email": "contact@example.com",
    "phoneNumber": "+1234567890",
    "address": "123 Main St",
    "city": "San Francisco",
    "country": "USA"
  },
  "businessJustification": "Building innovative SaaS product...",
  "documents": [
    "https://storage.com/business-plan.pdf"
  ]
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "id": "request-123",
    "status": "pending",
    "businessType": "startup",
    "expectedUsers": 25,
    "createdAt": "2025-01-XX..."
  },
  "message": "Organization request submitted successfully. You will be notified once reviewed."
}
```

### Get User's Requests

**GET** `/api/organization-requests`

Lấy requests của user.

**Query Parameters:**
- `status` - pending, approved, rejected, needs_info
- `limit` - Default: 10
- `offset` - Default: 0

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "requests": [ ],
    "total": 5,
    "hasMore": false
  }
}
```

### Submit Modification Request

**POST** `/api/organization-requests/modify/:organizationId`

Request modifications cho existing organization.

**Authorization**: Organization Admin

**Request Body:**
```json
{
  "organizationData": {
    "name": "Updated Organization Name",
    "subscription": "enterprise",
    "businessType": "corporation"
  },
  "businessJustification": "Scaling up operations...",
  "documents": []
}
```

**Response:** `201 Created`

## Admin Organization Management

### Get All Organizations (Admin)

**GET** `/api/admin/organizations`

Lấy tất cả organizations (Super Admin).

**Query Parameters:**
- `limit` - Default: 20
- `offset` - Default: 0
- `search` - Search by name/slug

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "organizations": [
      {
        "id": "org-1",
        "name": "Organization One",
        "slug": "org-one",
        "memberCount": 25,
        "roleAssignmentCount": 30,
        "subscription": "premium"
      }
    ],
    "pagination": {
      "total": 50,
      "limit": 20,
      "offset": 0,
      "hasMore": true
    }
  }
}
```

### Create Organization (Admin)

**POST** `/api/admin/organizations`

Tạo organization mới (Super Admin).

**Request Body:**
```json
{
  "name": "New Organization",
  "slug": "new-org",
  "description": "Organization description",
  "subscription": "premium",
  "settings": {
    "feature1": true
  }
}
```

**Response:** `201 Created`

### Update Organization (Admin)

**PUT** `/api/admin/organizations/:id`

Cập nhật organization.

**Request Body:**
```json
{
  "name": "Updated Name",
  "subscription": "enterprise",
  "isActive": true
}
```

**Response:** `200 OK`

### Delete Organization (Admin)

**DELETE** `/api/admin/organizations/:id`

Xóa organization.

**Response:** `200 OK`

**Error**: Cannot delete organization with active members

## Organization Request Admin Operations

### Get All Requests (Admin)

**GET** `/api/organization-requests/admin`

Lấy tất cả organization requests.

**Query Parameters:**
- `status` - Default: pending
- `businessType` - Filter by type
- `limit` - Default: 20
- `offset` - Default: 0
- `sortBy` - createdAt, expectedUsers, businessType
- `sortOrder` - asc, desc

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "requests": [
      {
        "id": "request-1",
        "requester": {
          "userId": "user-1",
          "firstName": "John",
          "lastName": "Doe"
        },
        "organizationData": { },
        "businessType": "startup",
        "status": "pending",
        "createdAt": "2025-01-XX..."
      }
    ],
    "total": 10,
    "hasMore": false,
    "summary": {
      "pending": {
        "startup": 5,
        "corporation": 3
      },
      "approved": {
        "startup": 20
      }
    }
  }
}
```

### Approve Request (Admin)

**PUT** `/api/organization-requests/:id/approve`

Approve organization request.

**Request Body:**
```json
{
  "reviewNotes": "Approved - looks good",
  "customizations": {
    "subscription": "premium"
  }
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "organization": {
      "id": "org-new",
      "name": "New Organization",
      "slug": "new-org"
    },
    "request": {
      "id": "request-1",
      "status": "approved",
      "reviewedAt": "2025-01-XX..."
    }
  },
  "message": "Organization request approved and organization created successfully"
}
```

### Reject Request (Admin)

**PUT** `/api/organization-requests/:id/reject`

Reject organization request.

**Request Body:**
```json
{
  "reviewNotes": "Please provide more information about your business model",
  "rejectionReason": "Insufficient documentation"
}
```

**Response:** `200 OK`

## Business Type Information

### Get Business Types

**GET** `/api/organization-requests/business-types`

Lấy danh sách business types và configurations.

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "small_business": {
      "displayName": "Small Business",
      "description": "Small businesses and local companies",
      "maxUsers": 50,
      "maxTeams": 5,
      "features": ["basic_user_management", "simple_team_structure"]
    },
    "corporation": {
      "displayName": "Corporation",
      "maxUsers": 1000,
      "maxTeams": 50,
      "features": ["advanced_user_management", "sso_integration"]
    }
  }
}
```

## Code Examples

### Complete Organization Request Workflow

```javascript
// 1. User submits request
const submitRequest = await axios.post(
  'http://localhost:7002/api/organization-requests',
  {
    organizationData: {
      name: 'My Startup',
      slug: 'my-startup',
      businessType: 'startup',
      industry: 'Technology',
      sizeCategory: 'small',
      expectedUsers: 10
    },
    businessJustification: 'Building innovative product'
  },
  { headers: { Authorization: `Bearer ${userToken}` } }
);

// 2. Admin reviews pending requests
const pendingRequests = await axios.get(
  'http://localhost:7002/api/organization-requests/admin?status=pending',
  { headers: { Authorization: `Bearer ${adminToken}` } }
);

// 3. Admin approves request
const approveResult = await axios.put(
  `http://localhost:7002/api/organization-requests/${requestId}/approve`,
  {
    reviewNotes: 'Approved',
    customizations: { subscription: 'premium' }
  },
  { headers: { Authorization: `Bearer ${adminToken}` } }
);

// 4. User is now organization owner
const userProfile = await axios.get(
  `http://localhost:7002/api/profiles/${userId}`,
  { headers: { Authorization: `Bearer ${userToken}` } }
);
// userProfile.data.organizationId === approveResult.data.organization.id
```

