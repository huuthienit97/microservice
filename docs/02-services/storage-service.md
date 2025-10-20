# Storage Service - File Management & Cloud Storage

## Tổng quan

**Storage Service** là dịch vụ quản lý file và cloud storage trong hệ thống microservice. Service cung cấp các tính năng upload, download, sharing, versioning và preview generation cho files với hỗ trợ local storage và cloud storage providers.

### Thông tin cơ bản

- **Port**: 7003
- **Database**: `storagedb` (NeonDB PostgreSQL)
- **Status**: ✅ Production Ready
- **Version**: 1.0.0
- **Storage**: Local file system (with cloud-ready architecture)
- **Dependencies**:
  - Auth Service (JWT authentication)
  - User Service (User quota management)

## Tính năng chính

### 1. File Management

- **File Upload**: Support nhiều loại files (images, videos, documents, archives)
- **File Download**: Secure download với authentication
- **File Preview**: Thumbnail và preview generation
- **File Versioning**: Track file versions và changes
- **File Organization**: Folder hierarchy và file categorization
- **Duplicate Detection**: Checksum-based duplicate prevention
- **Bulk Operations**: Upload/download multiple files

### 2. Storage Quota Management

- **User Quotas**: Default 10GB per user
- **Quota Tracking**: Real-time usage monitoring
- **Warning System**: Notifications khi gần hết quota
- **Quota Upgrades**: Support cho tier-based quotas

### 3. File Sharing

- **Public Sharing**: Generate public share links
- **Private Sharing**: Share với specific users
- **Password Protection**: Optional password cho shares
- **Expiration**: Time-limited shares
- **Download Limits**: Max download count
- **IP Restrictions**: Whitelist specific IPs
- **Access Tracking**: Analytics cho shared files

### 4. Folder Management

- **Folder Hierarchy**: Nested folder structure
- **Folder Sharing**: Share entire folders
- **Folder Colors**: Visual organization
- **Root Folders**: Per-user root folders
- **Folder Permissions**: Access control

### 5. Media Processing

- **Image Processing**: Thumbnail generation, resizing
- **Preview Generation**: PDF, video, image previews
- **Metadata Extraction**: EXIF, file properties
- **Virus Scanning**: File security checking

## API Endpoints

### File Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/storage/upload` | Upload file(s) | ✅ |
| GET | `/api/storage/files/:fileId` | Get file metadata | ✅ |
| GET | `/api/storage/files/:fileId/download` | Download file | ✅ |
| DELETE | `/api/storage/files/:fileId` | Delete file | ✅ |
| PUT | `/api/storage/files/:fileId` | Update file metadata | ✅ |
| GET | `/api/storage/files` | List user files | ✅ |
| GET | `/api/storage/files/:fileId/preview` | Get file preview | ✅ |
| POST | `/api/storage/files/bulk-upload` | Upload multiple files | ✅ |
| POST | `/api/storage/files/bulk-delete` | Delete multiple files | ✅ |

### Folder Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/storage/folders` | Create folder | ✅ |
| GET | `/api/storage/folders/:folderId` | Get folder details | ✅ |
| PUT | `/api/storage/folders/:folderId` | Update folder | ✅ |
| DELETE | `/api/storage/folders/:folderId` | Delete folder | ✅ |
| GET | `/api/storage/folders` | List folders | ✅ |
| GET | `/api/storage/folders/:folderId/files` | List files in folder | ✅ |
| GET | `/api/storage/folders/tree` | Get folder tree | ✅ |

### Sharing Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/storage/share` | Create share link | ✅ |
| GET | `/api/storage/share/:shareToken` | Access shared file | ❌ Public |
| DELETE | `/api/storage/share/:shareId` | Revoke share | ✅ |
| GET | `/api/storage/shares` | List user shares | ✅ |
| PUT | `/api/storage/share/:shareId` | Update share settings | ✅ |
| GET | `/api/storage/share/:shareToken/download` | Download shared file | ❌ Public |
| POST | `/api/storage/share/:shareId/verify-password` | Verify share password | ❌ Public |

### Quota Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/storage/quota` | Get user quota | ✅ |
| GET | `/api/storage/quota/usage` | Get storage usage | ✅ |
| PUT | `/api/storage/quota` | Update quota (Admin) | ✅ Admin |

### File Versioning

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/storage/files/:fileId/versions` | List file versions | ✅ |
| POST | `/api/storage/files/:fileId/versions` | Create new version | ✅ |
| GET | `/api/storage/files/:fileId/versions/:versionId` | Get specific version | ✅ |
| POST | `/api/storage/files/:fileId/versions/:versionId/restore` | Restore version | ✅ |

### Analytics

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/storage/analytics` | Get storage analytics | ✅ |
| GET | `/api/storage/analytics/shares` | Share analytics | ✅ |
| GET | `/api/storage/analytics/files/:fileId` | File access logs | ✅ |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Basic health check |
| GET | `/health/detailed` | Detailed health metrics |

## Database Schema

Storage Service sử dụng **7 tables** trong database `storagedb`:

### 1. StorageQuota
**Mục đích**: User storage quotas

```prisma
model StorageQuota {
  id              Int      @id @default(autoincrement())
  userId          String   @unique
  totalQuota      BigInt   @default(10737418240) // 10GB
  usedQuota       BigInt   @default(0)
  warningSent     Boolean  @default(false)
  lastCalculated  DateTime @default(now())
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}
```

### 2. Folder
**Mục đích**: Folder hierarchy

```prisma
model Folder {
  id          String    @id
  name        String
  parentId    String?
  ownerId     String
  path        String
  depth       Int       @default(0)
  isRoot      Boolean   @default(false)
  color       String    @default("#3B82F6")
  description String?
  isDeleted   Boolean   @default(false)
  deletedAt   DateTime?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  parent       Folder?      @relation("FolderHierarchy", fields: [parentId], references: [id])
  children     Folder[]     @relation("FolderHierarchy")
  files        File[]
  folderShares FileShare[]
}
```

### 3. File
**Mục đích**: File metadata và storage

```prisma
model File {
  id                String    @id
  name              String
  originalName      String
  slug              String
  folderId          String?
  ownerId           String
  fileType          String
  mimeType          String
  fileExtension     String
  fileSize          BigInt
  storageProvider   String    @default("local")
  storagePath       String
  storageBucket     String?
  thumbnailPath     String?
  previewPath       String?
  hasThumbnail      Boolean   @default(false)
  hasPreview        Boolean   @default(false)
  previewGenerated  Boolean   @default(false)
  thumbnailSizes    String?
  previewMetadata   Json      @default("{}")
  metadata          Json      @default("{}")
  checksum          String
  virusScanStatus   String    @default("pending")
  virusScanDate     DateTime?
  version           Int       @default(1)
  parentFileId      String?
  status            String    @default("active")
  isDeleted         Boolean   @default(false)
  deletedAt         DateTime?
  processingStatus  String    @default("completed")
  uploadIp          String?
  uploadUserAgent   String?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  
  folder           Folder?       @relation(fields: [folderId], references: [id])
  parentFile       File?         @relation("FileVersions", fields: [parentFileId], references: [id])
  fileVersions     File[]        @relation("FileVersions")
  versions         FileVersion[]
  fileShares       FileShare[]
  accessLogs       FileAccessLog[]
}
```

### 4. FileShare
**Mục đích**: File/folder sharing

```prisma
model FileShare {
  id               String    @id
  fileId           String?
  folderId         String?
  sharedBy         String
  sharedWith       String?
  shareType        String    // "public", "private", "password"
  permissionType   String    // "view", "download", "edit"
  canReshare       Boolean   @default(false)
  canComment       Boolean   @default(false)
  shareToken       String?   @unique
  sharePassword    String?
  shareTitle       String?
  shareDescription String?
  expiresAt        DateTime?
  maxDownloads     Int?
  currentDownloads Int       @default(0)
  allowedIps       Json?
  isActive         Boolean   @default(true)
  isDeleted        Boolean   @default(false)
  deletedAt        DateTime?
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt
  
  file       File?           @relation(fields: [fileId], references: [id])
  folder     Folder?         @relation(fields: [folderId], references: [id])
  accessLogs FileAccessLog[]
}
```

### 5. FileAccessLog
**Mục đích**: Access tracking & analytics

```prisma
model FileAccessLog {
  id                BigInt    @id @default(autoincrement())
  fileId            String?
  shareId           String?
  userId            String?
  sessionId         String?
  action            String
  accessType        String
  ipAddress         String
  userAgent         String?
  referer           String?
  countryCode       String?
  fileName          String?
  fileSize          BigInt?
  responseStatus    Int?
  responseTimeMs    Int?
  bytesTransferred  BigInt?
  createdAt         DateTime  @default(now())
  
  file  File?      @relation(fields: [fileId], references: [id])
  share FileShare? @relation(fields: [shareId], references: [id])
}
```

### 6. FileVersion
**Mục đích**: File version history

```prisma
model FileVersion {
  id            String   @id
  fileId        String
  versionNumber Int
  name          String
  originalName  String
  fileSize      BigInt
  checksum      String
  mimeType      String
  storagePath   String
  changeLog     String?
  changeType    String
  metadata      Json     @default("{}")
  isDeleted     Boolean  @default(false)
  deletedAt     DateTime?
  createdBy     String
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  file File @relation(fields: [fileId], references: [id])
}
```

### 7. StorageSetting
**Mục đích**: System configuration

```prisma
model StorageSetting {
  id           Int      @id @default(autoincrement())
  settingKey   String   @unique
  settingValue Json
  description  String?
  isPublic     Boolean  @default(false)
  updatedBy    String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}
```

## File Upload Flow

### 1. Upload Request
```
POST /api/storage/upload
Content-Type: multipart/form-data

- file: [binary]
- folderId: [optional]
- metadata: [optional JSON]
```

### 2. Processing Steps
1. **Validation**: Check file type, size, quota
2. **Checksum**: Calculate MD5/SHA256
3. **Duplicate Check**: Check if file exists
4. **Storage**: Save to local/cloud storage
5. **Database**: Create file record
6. **Preview**: Generate thumbnail (async)
7. **Virus Scan**: Scan file (async)
8. **Quota Update**: Update user usage

### 3. Response
```json
{
  "success": true,
  "data": {
    "id": "file-id",
    "name": "document.pdf",
    "size": 1024000,
    "url": "/api/storage/files/file-id/download",
    "previewUrl": "/api/storage/files/file-id/preview"
  }
}
```

## File Sharing Flow

### 1. Create Share
```
POST /api/storage/share
{
  "fileId": "file-id",
  "shareType": "public",
  "permissionType": "download",
  "expiresAt": "2024-12-31T23:59:59Z",
  "maxDownloads": 100,
  "password": "optional-password"
}
```

### 2. Share Link
```
https://app.com/shared/{shareToken}
```

### 3. Access Shared File
```
GET /api/storage/share/{shareToken}
- Verify token
- Check expiration
- Verify password (if required)
- Check download limit
- Check IP (if restricted)
- Log access
- Return file
```

## Storage Providers

### Local Storage (Current)

**Upload Directory**: `/uploads`

**Structure**:
```
uploads/
├── users/
│   ├── {userId}/
│   │   ├── files/
│   │   ├── thumbnails/
│   │   └── previews/
```

**Features**:
- ✅ Fast local access
- ✅ No external dependencies
- ✅ Full control
- ❌ Limited scalability
- ❌ No geo-distribution

### Cloud Storage (Future)

**Supported Providers**:
- AWS S3
- Google Cloud Storage
- Azure Blob Storage
- DigitalOcean Spaces

**Benefits**:
- ✅ Unlimited scalability
- ✅ CDN integration
- ✅ Geo-distribution
- ✅ Automatic backups

## Security Features

### 1. Authentication
- **JWT Validation**: All endpoints require valid JWT
- **User Ownership**: Users can only access their files
- **Share Tokens**: Secure random tokens cho public shares

### 2. Authorization
- **File Ownership**: Check if user owns file
- **Folder Permissions**: Inherited from folder
- **Share Permissions**: view, download, edit levels

### 3. File Security
- **Virus Scanning**: ClamAV integration (optional)
- **File Type Validation**: Whitelist/blacklist
- **Size Limits**: Per-file và per-user limits
- **Checksum Verification**: Prevent file corruption

### 4. Share Security
- **Password Protection**: Bcrypt hashed passwords
- **Expiration**: Automatic share expiration
- **IP Restrictions**: Whitelist IPs
- **Download Limits**: Max download count
- **Access Logging**: Track all accesses

## Configuration

### Environment Variables

```env
# Server
PORT=7003
HOST=0.0.0.0
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/storagedb?sslmode=require

# Storage
STORAGE_PROVIDER=local
STORAGE_PATH=./uploads
MAX_FILE_SIZE=104857600 # 100MB
MAX_FILES_PER_UPLOAD=10

# Default Quotas
DEFAULT_USER_QUOTA=10737418240 # 10GB
WARN_QUOTA_PERCENTAGE=90

# File Processing
ENABLE_THUMBNAILS=true
ENABLE_PREVIEWS=true
ENABLE_VIRUS_SCAN=false

# Cloud Storage (Optional)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=us-east-1
AWS_S3_BUCKET=

# Auth Service
AUTH_SERVICE_URL=http://localhost:7001
JWT_SECRET=your-jwt-secret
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

### Local Testing

```bash
# Upload file
curl -X POST http://localhost:7003/api/storage/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/file.pdf"

# Download file
curl http://localhost:7003/api/storage/files/{fileId}/download \
  -H "Authorization: Bearer $TOKEN" \
  -o downloaded.pdf
```

## Performance Optimization

### 1. Database Indexes
- ✅ `userId` - File lookups
- ✅ `folderId` - Folder contents
- ✅ `shareToken` - Share access
- ✅ `checksum` - Duplicate detection
- ✅ `ownerId, isDeleted` - User queries

### 2. Caching
- **File Metadata**: Redis cache (5 min)
- **Folder Tree**: Redis cache (10 min)
- **Share Links**: Redis cache (15 min)

### 3. CDN Integration
- Static assets served via CDN
- Thumbnail caching
- Preview caching

## Error Handling

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `FILE_NOT_FOUND` | 404 | File không tồn tại |
| `QUOTA_EXCEEDED` | 413 | Vượt quá quota |
| `FILE_TOO_LARGE` | 413 | File quá lớn |
| `INVALID_FILE_TYPE` | 400 | File type không được hỗ trợ |
| `SHARE_NOT_FOUND` | 404 | Share link không tồn tại |
| `SHARE_EXPIRED` | 410 | Share đã hết hạn |
| `INVALID_PASSWORD` | 401 | Share password không đúng |
| `DOWNLOAD_LIMIT_EXCEEDED` | 429 | Vượt quá số lần download |
| `CHECKSUM_MISMATCH` | 400 | File bị corrupt |

## Best Practices

### 1. File Organization
- **Use folders**: Organize files logically
- **Naming conventions**: Clear, descriptive names
- **Tags/metadata**: Add searchable metadata

### 2. Quota Management
- **Monitor usage**: Regular quota checks
- **Cleanup old files**: Delete unused files
- **Optimize files**: Compress before upload

### 3. Sharing
- **Set expiration**: Time-limit shares
- **Use passwords**: Protect sensitive files
- **Track access**: Monitor share usage
- **Revoke unused**: Clean up old shares

## Related Documentation

- [Storage Service Details](../07-storage-service/README.md)
- [API Specification](../07-storage-service/api-design.md)
- [Database Design](../07-storage-service/database-design.md)
- [Frontend Integration](../07-storage-service/frontend-integration.md)

