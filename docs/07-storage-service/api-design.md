# STORAGE-SERVICE API DESIGN

## 🎯 **API Architecture Overview**

### Base Configuration
- **Port**: 7003
- **Base URL**: `http://localhost:7003`
- **API Prefix**: `/api`
- **Swagger**: `http://localhost:7003/api-docs`
- **Authentication**: JWT Bearer tokens từ auth-service
- **Authorization**: RBAC integration từ user-service

## 📚 **Complete API Endpoints**

### 1. 🗂️ **File Management Endpoints**

#### Upload Files
```typescript
POST /api/files/upload
Content-Type: multipart/form-data
Authorization: Bearer <token>

Request Body:
- files: File[] (multiple files support)
- folder_id?: string (target folder, defaults to root)
- replace_existing?: boolean (overwrite existing file)
- generate_thumbnail?: boolean (default: true for images)

Response 201:
{
  "success": true,
  "data": {
    "uploaded_files": [
      {
        "id": "file-uuid",
        "name": "document.pdf",
        "original_name": "My Document.pdf",
        "file_size": 2048576,
        "mime_type": "application/pdf",
        "file_type": "document",
        "storage_path": "users/user-id/2024/01/file-uuid.pdf",
        "checksum": "sha256-hash",
        "processing_status": "processing", // thumbnail generation
        "created_at": "2024-01-01T10:00:00Z"
      }
    ],
    "failed_files": [],
    "quota_info": {
      "used_quota": 1073741824,
      "total_quota": 10737418240,
      "usage_percent": 10.0,
      "remaining_bytes": 9663676416
    }
  },
  "message": "Files uploaded successfully"
}

Error 413: File too large
Error 415: Unsupported file type
Error 507: Insufficient storage space
```

#### Get File Info
```typescript
GET /api/files/:id
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": {
    "id": "file-uuid",
    "name": "document.pdf",
    "original_name": "My Document.pdf",
    "folder": {
      "id": "folder-uuid",
      "name": "Documents",
      "path": "/Documents"
    },
    "owner": {
      "id": "user-uuid",
      "name": "John Doe"
    },
    "file_size": 2048576,
    "file_type": "document",
    "mime_type": "application/pdf",
    "storage_provider": "aws-s3",
    "has_thumbnail": true,
    "has_preview": true,
    "metadata": {
      "pages": 10,
      "author": "John Doe",
      "created_date": "2024-01-01"
    },
    "checksum": "sha256-hash",
    "virus_scan_status": "clean",
    "version": 1,
    "created_at": "2024-01-01T10:00:00Z",
    "updated_at": "2024-01-01T10:00:00Z",
    "access_permissions": {
      "can_read": true,
      "can_write": true,
      "can_delete": true,
      "can_share": true
    }
  }
}
```

#### Download File
```typescript
GET /api/files/:id/download
Authorization: Bearer <token>
Query Parameters:
- version?: number (specific version, default: latest)
- inline?: boolean (display in browser vs download)

Response 200:
Content-Type: [original mime type]
Content-Disposition: attachment; filename="document.pdf"
Content-Length: 2048576
X-File-Checksum: sha256-hash

[File binary data]

// Analytics được log tự động
```

#### Get File Preview
```typescript
GET /api/files/:id/preview
Authorization: Bearer <token>
Query Parameters:
- size?: 'small' | 'medium' | 'large' (default: medium)
- page?: number (for PDF preview, default: 1)

Response 200:
Content-Type: image/jpeg (for thumbnails)
Content-Type: application/pdf (for PDF preview)
Content-Length: xxx

[Preview binary data]
```

#### Update File Metadata
```typescript
PUT /api/files/:id
Authorization: Bearer <token>
Content-Type: application/json

Request Body:
{
  "name": "new-document-name.pdf",
  "description": "Updated description",
  "folder_id": "new-folder-uuid", // Move file
  "metadata": {
    "tags": ["important", "work"],
    "custom_field": "value"
  }
}

Response 200:
{
  "success": true,
  "data": {
    // Updated file object
  },
  "message": "File updated successfully"
}
```

#### Delete File
```typescript
DELETE /api/files/:id
Authorization: Bearer <token>
Query Parameters:
- permanent?: boolean (default: false, soft delete)

Response 200:
{
  "success": true,
  "data": {
    "id": "file-uuid",
    "is_deleted": true,
    "deleted_at": "2024-01-01T10:00:00Z",
    "permanent_deletion_date": "2024-01-08T10:00:00Z" // 7 days later
  },
  "message": "File deleted successfully"
}
```

### 2. 📁 **Folder Management Endpoints**

#### Create Folder
```typescript
POST /api/folders
Authorization: Bearer <token>
Content-Type: application/json

Request Body:
{
  "name": "New Folder",
  "parent_id": "parent-folder-uuid", // null for root
  "description": "Folder description",
  "color": "#3B82F6"
}

Response 201:
{
  "success": true,
  "data": {
    "id": "folder-uuid",
    "name": "New Folder",
    "parent_id": "parent-folder-uuid",
    "path": "/Documents/New Folder",
    "depth": 2,
    "color": "#3B82F6",
    "description": "Folder description",
    "file_count": 0,
    "subfolder_count": 0,
    "total_size": 0,
    "created_at": "2024-01-01T10:00:00Z"
  },
  "message": "Folder created successfully"
}
```

#### Get Folder Contents
```typescript
GET /api/folders/:id
Authorization: Bearer <token>
Query Parameters:
- page?: number (default: 1)
- limit?: number (default: 50, max: 200)
- sort?: 'name' | 'size' | 'created_at' | 'updated_at' (default: name)
- order?: 'asc' | 'desc' (default: asc)
- type?: 'files' | 'folders' | 'all' (default: all)
- file_type?: 'image' | 'document' | 'video' | 'audio'

Response 200:
{
  "success": true,
  "data": {
    "folder": {
      "id": "folder-uuid",
      "name": "Documents",
      "path": "/Documents",
      "parent_id": null,
      "depth": 1,
      "color": "#3B82F6",
      "file_count": 15,
      "subfolder_count": 3,
      "total_size": 52428800,
      "created_at": "2024-01-01T10:00:00Z"
    },
    "contents": {
      "folders": [
        {
          "id": "subfolder-uuid",
          "name": "Images",
          "file_count": 25,
          "total_size": 104857600,
          "created_at": "2024-01-01T10:00:00Z"
        }
      ],
      "files": [
        {
          "id": "file-uuid",
          "name": "document.pdf",
          "file_size": 2048576,
          "file_type": "document",
          "mime_type": "application/pdf",
          "has_thumbnail": true,
          "created_at": "2024-01-01T10:00:00Z"
        }
      ]
    },
    "pagination": {
      "current_page": 1,
      "per_page": 50,
      "total_items": 18,
      "total_pages": 1,
      "has_next": false,
      "has_prev": false
    }
  }
}
```

#### Get Folder Tree
```typescript
GET /api/folders/:id/tree
Authorization: Bearer <token>
Query Parameters:
- max_depth?: number (default: 5)
- include_files?: boolean (default: false)

Response 200:
{
  "success": true,
  "data": {
    "tree": {
      "id": "root-folder-uuid",
      "name": "Root",
      "path": "/",
      "depth": 0,
      "children": [
        {
          "id": "documents-uuid",
          "name": "Documents",
          "path": "/Documents",
          "depth": 1,
          "file_count": 15,
          "children": [
            {
              "id": "work-uuid",
              "name": "Work",
              "path": "/Documents/Work",
              "depth": 2,
              "file_count": 8,
              "children": []
            }
          ]
        }
      ]
    }
  }
}
```

### 3. 🔗 **File Sharing Endpoints**

#### Create Share
```typescript
POST /api/shares
Authorization: Bearer <token>
Content-Type: application/json

Request Body:
{
  "file_id": "file-uuid", // Either file_id or folder_id
  "folder_id": "folder-uuid",
  "share_type": "link", // 'user', 'public', 'link', 'organization'
  "shared_with": "user-uuid", // Required for 'user' type
  "permission_type": "download", // 'view', 'download', 'edit'
  "expires_at": "2024-02-01T00:00:00Z", // Optional expiration
  "max_downloads": 10, // Optional download limit
  "share_password": "optional-password",
  "share_title": "Custom Share Title",
  "share_description": "Share description",
  "can_reshare": false,
  "allowed_ips": ["192.168.1.0/24"] // IP restrictions
}

Response 201:
{
  "success": true,
  "data": {
    "id": "share-uuid",
    "share_type": "link",
    "share_token": "abc123def456", // For public/link shares
    "share_url": "http://localhost:7003/api/shares/abc123def456",
    "permission_type": "download",
    "expires_at": "2024-02-01T00:00:00Z",
    "max_downloads": 10,
    "current_downloads": 0,
    "has_password": true,
    "created_at": "2024-01-01T10:00:00Z",
    
    // File/Folder info
    "target": {
      "type": "file", // or "folder"
      "id": "file-uuid",
      "name": "document.pdf",
      "file_size": 2048576
    }
  },
  "message": "Share created successfully"
}
```

#### Access Shared File
```typescript
GET /api/shares/:shareToken
Query Parameters:
- password?: string (if password protected)

Response 200:
{
  "success": true,
  "data": {
    "share": {
      "id": "share-uuid",
      "share_type": "link",
      "permission_type": "download",
      "share_title": "Custom Share Title",
      "share_description": "Share description",
      "expires_at": "2024-02-01T00:00:00Z",
      "max_downloads": 10,
      "current_downloads": 5,
      "shared_by": {
        "name": "John Doe",
        "avatar": "/api/avatars/user-uuid"
      }
    },
    "target": {
      "type": "file",
      "id": "file-uuid",
      "name": "document.pdf",
      "file_size": 2048576,
      "file_type": "document",
      "mime_type": "application/pdf",
      "has_preview": true,
      "has_thumbnail": true
    },
    "download_url": "/api/shares/abc123def456/download",
    "preview_url": "/api/shares/abc123def456/preview"
  }
}

Error 401: Password required
Error 403: Share expired or limit exceeded
Error 404: Share not found or inactive
```

#### Download Shared File
```typescript
GET /api/shares/:shareToken/download
Query Parameters:
- password?: string (if password protected)

Response 200:
Content-Type: [original mime type]
Content-Disposition: attachment; filename="document.pdf"
[File binary data]

// Download count được increment tự động
```

#### Get My Shares
```typescript
GET /api/shares/my-shares
Authorization: Bearer <token>
Query Parameters:
- type?: 'created' | 'received' (default: created)
- status?: 'active' | 'expired' | 'all' (default: active)
- page?: number (default: 1)
- limit?: number (default: 20)

Response 200:
{
  "success": true,
  "data": {
    "shares": [
      {
        "id": "share-uuid",
        "share_type": "link",
        "share_token": "abc123def456",
        "share_url": "http://localhost:7003/api/shares/abc123def456",
        "permission_type": "download",
        "expires_at": "2024-02-01T00:00:00Z",
        "max_downloads": 10,
        "current_downloads": 3,
        "is_active": true,
        "target": {
          "type": "file",
          "name": "document.pdf",
          "file_size": 2048576
        },
        "created_at": "2024-01-01T10:00:00Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "per_page": 20,
      "total_items": 15,
      "total_pages": 1
    }
  }
}
```

### 4. 💾 **Storage Management Endpoints**

#### Get Quota Information
```typescript
GET /api/storage/quota
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": {
    "user_id": "user-uuid",
    "total_quota": 10737418240, // 10GB in bytes
    "used_quota": 2147483648, // 2GB in bytes
    "usage_percent": 20.0,
    "remaining_bytes": 8589934592,
    "formatted": {
      "total_quota": "10 GB",
      "used_quota": "2 GB",
      "remaining": "8 GB"
    },
    "warning_threshold": 8589934592, // 80% threshold
    "is_warning": false,
    "last_calculated": "2024-01-01T09:55:00Z",
    "breakdown": {
      "files": {
        "total_count": 150,
        "total_size": 2147483648,
        "by_type": {
          "image": {"count": 75, "size": 1073741824},
          "document": {"count": 50, "size": 536870912},
          "video": {"count": 20, "size": 536870912},
          "other": {"count": 5, "size": 0}
        }
      }
    }
  }
}
```

#### Get Storage Analytics
```typescript
GET /api/storage/analytics
Authorization: Bearer <token>
Query Parameters:
- period?: '7d' | '30d' | '90d' | '1y' (default: 30d)
- granularity?: 'day' | 'week' | 'month' (default: day)

Response 200:
{
  "success": true,
  "data": {
    "period": "30d",
    "total_uploads": 45,
    "total_downloads": 127,
    "storage_growth": [
      {
        "date": "2024-01-01",
        "storage_used": 1073741824,
        "files_added": 5,
        "files_deleted": 1
      }
    ],
    "file_type_distribution": {
      "image": 50.0,
      "document": 25.0,
      "video": 20.0,
      "other": 5.0
    },
    "top_accessed_files": [
      {
        "id": "file-uuid",
        "name": "important-doc.pdf",
        "access_count": 25,
        "last_accessed": "2024-01-01T10:00:00Z"
      }
    ]
  }
}
```

### 5. 👨‍💼 **Admin Endpoints**

#### System Storage Overview
```typescript
GET /api/admin/storage/overview
Authorization: Bearer <admin-token>

Response 200:
{
  "success": true,
  "data": {
    "total_users": 1250,
    "active_users": 987,
    "total_files": 125000,
    "total_storage_used": 1099511627776, // 1TB
    "total_storage_allocated": 13743895347200, // 12.8TB (1250 users * 10GB)
    "storage_efficiency": 8.0, // Actual usage vs allocated
    "by_file_type": {
      "image": {"count": 62500, "size": 549755813888},
      "document": {"count": 37500, "size": 329853677568},
      "video": {"count": 12500, "size": 164926838784},
      "other": {"count": 12500, "size": 54975581389}
    },
    "growth_metrics": {
      "daily_uploads": 450,
      "daily_downloads": 1200,
      "storage_growth_per_day": 5368709120 // 5GB per day
    }
  }
}
```

#### Update User Quota
```typescript
PUT /api/admin/users/:userId/quota
Authorization: Bearer <admin-token>
Content-Type: application/json

Request Body:
{
  "total_quota": 21474836480, // 20GB in bytes
  "reason": "Premium upgrade"
}

Response 200:
{
  "success": true,
  "data": {
    "user_id": "user-uuid",
    "old_quota": 10737418240,
    "new_quota": 21474836480,
    "current_usage": 2147483648,
    "updated_by": "admin-uuid",
    "updated_at": "2024-01-01T10:00:00Z"
  },
  "message": "User quota updated successfully"
}
```

### 6. 🔍 **Search & Filter Endpoints**

#### Search Files
```typescript
GET /api/search
Authorization: Bearer <token>
Query Parameters:
- q: string (search query)
- file_type?: 'image' | 'document' | 'video' | 'audio'
- folder_id?: string (search within folder)
- date_from?: string (ISO date)
- date_to?: string (ISO date)
- size_min?: number (bytes)
- size_max?: number (bytes)
- shared?: boolean (only shared files)
- page?: number (default: 1)
- limit?: number (default: 20)

Response 200:
{
  "success": true,
  "data": {
    "results": [
      {
        "id": "file-uuid",
        "name": "search-result.pdf",
        "file_size": 2048576,
        "file_type": "document",
        "folder": {
          "id": "folder-uuid",
          "name": "Documents",
          "path": "/Documents"
        },
        "highlighted_content": "...matching text excerpt...",
        "relevance_score": 0.95,
        "created_at": "2024-01-01T10:00:00Z"
      }
    ],
    "facets": {
      "file_types": {
        "document": 15,
        "image": 8,
        "video": 2
      },
      "folders": {
        "Documents": 12,
        "Images": 8,
        "Videos": 2
      }
    },
    "pagination": {
      "current_page": 1,
      "per_page": 20,
      "total_items": 25,
      "total_pages": 2
    }
  }
}
```

## 🔒 **Authentication & Authorization**

### JWT Token Validation
```typescript
// Middleware: validateToken
Authorization: Bearer <jwt-token>

// Token payload structure:
{
  "user_id": "user-uuid",
  "email": "user@example.com",
  "role": "member", // Super Admin, Org Admin, Manager, Member
  "permissions": ["storage.read", "storage.write", "storage.share"],
  "iat": 1704067200,
  "exp": 1704070800
}
```

### Permission Matrix
```typescript
// Storage permissions by role:
const PERMISSIONS = {
  'super_admin': ['*'], // All permissions
  'org_admin': [
    'storage.read', 'storage.write', 'storage.delete',
    'storage.share', 'storage.admin.view', 'quota.update'
  ],
  'manager': [
    'storage.read', 'storage.write', 'storage.delete',
    'storage.share', 'team.files.view'
  ],
  'member': [
    'storage.read', 'storage.write', 'storage.share'
  ]
};
```

## 📊 **Response Standards**

### Success Response Format
```typescript
{
  "success": true,
  "data": T, // Response data
  "message"?: string, // Optional success message
  "pagination"?: PaginationInfo, // For paginated responses
  "meta"?: Record<string, any> // Additional metadata
}
```

### Error Response Format
```typescript
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details"?: any, // Additional error details
    "validation_errors"?: ValidationError[] // For validation failures
  },
  "request_id": "uuid", // For debugging
  "timestamp": "2024-01-01T10:00:00Z"
}
```

### Common HTTP Status Codes
- `200 OK`: Successful operation
- `201 Created`: Resource created successfully
- `400 Bad Request`: Invalid request data
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource conflict (duplicate name, etc.)
- `413 Payload Too Large`: File too large
- `415 Unsupported Media Type`: Invalid file type
- `422 Unprocessable Entity`: Validation errors
- `507 Insufficient Storage`: Quota exceeded
- `500 Internal Server Error`: Server error

---

**Next Steps:**
1. Implement service structure theo microservice pattern hiện tại
2. Setup file upload với Multer và AWS S3/MinIO
3. Implement preview generation pipeline
4. Tạo Swagger documentation
5. Integration testing với auth-service và user-service 