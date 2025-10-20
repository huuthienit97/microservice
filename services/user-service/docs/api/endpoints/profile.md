# Profile Management Endpoints

## 📋 Overview

Profile endpoints quản lý user profile data, avatar upload, và batch operations.

**Base Path**: `/api/profiles`

## Endpoints

### Create User Profile

**POST** `/api/profiles`

Tạo user profile mới.

**Authentication**: Required  
**Authorization**: None (users can create their own profile)

**Request Body:**
```json
{
  "userId": "user-123",
  "firstName": "John",
  "lastName": "Doe",
  "organizationId": "org-456" // Optional
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "id": "profile-789",
    "userId": "user-123",
    "firstName": "John",
    "lastName": "Doe",
    "displayName": "John Doe",
    "organizationId": "org-456",
    "createdAt": "2025-01-XX...",
    "updatedAt": "2025-01-XX..."
  },
  "message": "User profile created successfully"
}
```

### Get User Profile

**GET** `/api/profiles/:userId`

Lấy user profile theo userId.

**Authentication**: Required

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "profile-789",
    "userId": "user-123",
    "firstName": "John",
    "lastName": "Doe",
    "displayName": "John Doe",
    "bio": "Software Developer",
    "phone": "+1234567890",
    "avatarUrl": "https://storage.com/avatar.jpg",
    "organizationId": "org-456",
    "organization": {
      "id": "org-456",
      "name": "My Organization",
      "slug": "my-org"
    },
    "createdAt": "2025-01-XX...",
    "updatedAt": "2025-01-XX..."
  }
}
```

### Batch Get User Profiles

**POST** `/api/profiles/batch`

Lấy multiple user profiles trong một request.

**Authentication**: Required

**Request Body:**
```json
{
  "userIds": ["user-1", "user-2", "user-3"]
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "userId": "user-1",
      "firstName": "User",
      "lastName": "One",
      "displayName": "User One",
      "avatarUrl": "..."
    },
    {
      "userId": "user-2",
      "firstName": "User",
      "lastName": "Two",
      "displayName": "User Two",
      "avatarUrl": "..."
    }
  ]
}
```

### Update User Profile

**PUT** `/api/profiles/:userId`

Cập nhật user profile.

**Authentication**: Required  
**Authorization**: Own profile or Admin

**Request Body:**
```json
{
  "firstName": "Updated",
  "lastName": "Name",
  "bio": "Updated bio",
  "phone": "+9876543210",
  "dateOfBirth": "1990-01-01T00:00:00.000Z",
  "address": "123 Main St",
  "city": "New York",
  "country": "USA",
  "timezone": "America/New_York",
  "language": "en",
  "preferences": {
    "theme": "dark",
    "notifications": true
  }
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "profile-789",
    "userId": "user-123",
    "firstName": "Updated",
    "lastName": "Name",
    "bio": "Updated bio",
    "updatedAt": "2025-01-XX..."
  },
  "message": "Profile updated successfully"
}
```

### Delete User Profile

**DELETE** `/api/profiles/:userId`

Xóa user profile (soft delete).

**Authentication**: Required  
**Authorization**: Admin only

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Profile deleted successfully"
}
```

## Avatar Management

### Upload Avatar

**POST** `/api/profiles/:userId/avatar`

Upload avatar image.

**Authentication**: Required  
**Authorization**: Own profile or Admin  
**Content-Type**: `multipart/form-data`

**Request:**
```bash
curl -X POST http://localhost:7002/api/profiles/user-123/avatar \
  -H "Authorization: Bearer <token>" \
  -F "avatar=@/path/to/avatar.jpg"
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "urls": {
      "small": "https://storage.com/avatar-small.jpg",
      "medium": "https://storage.com/avatar-medium.jpg",
      "large": "https://storage.com/avatar-large.jpg"
    },
    "avatarUrl": "https://storage.com/avatar-medium.jpg"
  },
  "message": "Avatar uploaded successfully"
}
```

**File Constraints:**
- Max size: 5MB
- Allowed types: JPEG, PNG, GIF, WebP

### Delete Avatar

**DELETE** `/api/profiles/:userId/avatar`

Xóa avatar.

**Authentication**: Required  
**Authorization**: Own profile or Admin

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Avatar deleted successfully"
}
```

## Error Examples

### Validation Error (400)

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "firstName",
        "message": "First name is required"
      }
    ]
  }
}
```

### Unauthorized (401)

```json
{
  "success": false,
  "error": {
    "code": "NO_TOKEN",
    "message": "Access token is required"
  }
}
```

### Forbidden (403)

```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_PERMISSIONS",
    "message": "Permission 'users:write' is required for this action"
  }
}
```

### Not Found (404)

```json
{
  "success": false,
  "error": {
    "code": "PROFILE_NOT_FOUND",
    "message": "User profile not found"
  }
}
```

## Code Examples

### JavaScript/Node.js

```javascript
const axios = require('axios');

const token = 'your-jwt-token';
const baseURL = 'http://localhost:7002/api';

// Get profile
const profile = await axios.get(`${baseURL}/profiles/user-123`, {
  headers: { Authorization: `Bearer ${token}` }
});

// Update profile
const updated = await axios.put(`${baseURL}/profiles/user-123`, {
  firstName: 'Updated',
  bio: 'New bio'
}, {
  headers: { Authorization: `Bearer ${token}` }
});

// Batch get profiles
const profiles = await axios.post(`${baseURL}/profiles/batch`, {
  userIds: ['user-1', 'user-2', 'user-3']
}, {
  headers: { Authorization: `Bearer ${token}` }
});
```

### Python

```python
import requests

token = 'your-jwt-token'
base_url = 'http://localhost:7002/api'
headers = {'Authorization': f'Bearer {token}'}

# Get profile
response = requests.get(f'{base_url}/profiles/user-123', headers=headers)
profile = response.json()

# Update profile
updated = requests.put(
    f'{base_url}/profiles/user-123',
    json={'firstName': 'Updated', 'bio': 'New bio'},
    headers=headers
)
```

### cURL

```bash
# Get profile
curl -H "Authorization: Bearer <token>" \
  http://localhost:7002/api/profiles/user-123

# Update profile
curl -X PUT http://localhost:7002/api/profiles/user-123 \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"firstName": "Updated", "bio": "New bio"}'

# Batch get
curl -X POST http://localhost:7002/api/profiles/batch \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"userIds": ["user-1", "user-2"]}'
```

