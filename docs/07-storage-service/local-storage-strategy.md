# LOCAL STORAGE STRATEGY - DEDICATED SERVER

## 🏗️ **Local Storage Architecture**

### Storage Structure Design
```
/var/storage/microservice-files/
├── users/                           # User-based organization
│   ├── {user-id}/                   # Individual user directories
│   │   ├── 2024/                    # Year-based subfolders
│   │   │   ├── 01/                  # Month-based subfolders
│   │   │   │   ├── {file-uuid}.ext  # Actual files
│   │   │   │   └── {file-uuid}.ext.meta # Metadata files
│   │   │   └── 02/
│   │   └── 2025/
│   └── shared/                      # Shared files across users
├── thumbnails/                      # Generated thumbnails
│   ├── small/                       # 150px thumbnails
│   ├── medium/                      # 300px thumbnails
│   └── large/                       # 600px thumbnails
├── previews/                        # Preview files
│   ├── pdf/                         # PDF page previews
│   ├── video/                       # Video frame previews
│   └── documents/                   # Document previews
├── temp/                           # Temporary upload files
│   └── processing/                 # Files being processed
└── deleted/                        # Soft-deleted files (7-day retention)
    └── {date}/                     # Organized by deletion date
```

### File Path Generation Strategy
```typescript
// utils/storage-path.utils.ts
export class StoragePathUtils {
  static generateFilePath(userId: string, originalName: string): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const fileId = crypto.randomUUID();
    const ext = path.extname(originalName);
    
    return `users/${userId}/${year}/${month}/${fileId}${ext}`;
  }
  
  static generateThumbnailPath(fileId: string, size: 'small' | 'medium' | 'large'): string {
    return `thumbnails/${size}/${fileId}.jpg`;
  }
  
  static generatePreviewPath(fileId: string, type: string): string {
    return `previews/${type}/${fileId}.preview`;
  }
  
  static getDeletedFilePath(originalPath: string): string {
    const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const fileName = path.basename(originalPath);
    return `deleted/${date}/${fileName}`;
  }
}
```

## 💾 **Storage Management System**

### Disk Space Monitoring
```typescript
// services/disk-monitoring.service.ts
export class DiskMonitoringService {
  private basePath: string;
  private alertThresholds = {
    warning: 0.8,    // 80% full
    critical: 0.95   // 95% full
  };

  async getStorageStats(): Promise<StorageStats> {
    try {
      const stats = await fs.promises.statfs(this.basePath);
      const totalSpace = stats.blocks * stats.bsize;
      const availableSpace = stats.bavail * stats.bsize;
      const usedSpace = totalSpace - availableSpace;
      const usagePercent = (usedSpace / totalSpace);

      return {
        totalSpace,
        usedSpace,
        availableSpace,
        usagePercent,
        status: this.getStorageStatus(usagePercent),
        formattedStats: {
          total: this.formatBytes(totalSpace),
          used: this.formatBytes(usedSpace),
          available: this.formatBytes(availableSpace),
          usagePercent: `${(usagePercent * 100).toFixed(2)}%`
        }
      };
    } catch (error) {
      throw new Error(`Could not get storage stats: ${error.message}`);
    }
  }

  private getStorageStatus(usagePercent: number): 'healthy' | 'warning' | 'critical' {
    if (usagePercent >= this.alertThresholds.critical) return 'critical';
    if (usagePercent >= this.alertThresholds.warning) return 'warning';
    return 'healthy';
  }

  async checkStorageHealth(): Promise<StorageHealthReport> {
    const stats = await this.getStorageStats();
    const issues: string[] = [];
    
    if (stats.status === 'critical') {
      issues.push('Critical: Storage is 95% full');
    } else if (stats.status === 'warning') {
      issues.push('Warning: Storage is 80% full');
    }
    
    // Check for large files that could be compressed
    const largeFolders = await this.findLargeFolders();
    if (largeFolders.length > 0) {
      issues.push(`Large folders detected: ${largeFolders.join(', ')}`);
    }
    
    return {
      status: stats.status,
      storageStats: stats,
      issues,
      recommendations: this.generateRecommendations(stats.status, issues)
    };
  }

  private generateRecommendations(status: string, issues: string[]): string[] {
    const recommendations: string[] = [];
    
    if (status === 'critical') {
      recommendations.push('Immediately clean up deleted files');
      recommendations.push('Consider moving old files to archive storage');
      recommendations.push('Implement file compression for large documents');
    } else if (status === 'warning') {
      recommendations.push('Schedule regular cleanup of deleted files');
      recommendations.push('Review and compress large files');
      recommendations.push('Consider implementing file archiving');
    }
    
    return recommendations;
  }
}
```

### Automated Cleanup System
```typescript
// jobs/storage-cleanup.job.ts
export class StorageCleanupJob {
  async cleanupDeletedFiles(): Promise<CleanupResult> {
    const deletedPath = path.join(process.env.LOCAL_STORAGE_PATH!, 'deleted');
    const retentionDays = 7;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    
    let totalCleaned = 0;
    let totalSize = 0;
    
    try {
      const dateFolders = await fs.promises.readdir(deletedPath);
      
      for (const dateFolder of dateFolders) {
        const folderDate = new Date(dateFolder);
        
        if (folderDate < cutoffDate) {
          const folderPath = path.join(deletedPath, dateFolder);
          const folderStats = await this.getFolderSize(folderPath);
          
          await fs.promises.rm(folderPath, { recursive: true });
          
          totalCleaned += folderStats.fileCount;
          totalSize += folderStats.totalSize;
        }
      }
      
      return {
        success: true,
        filesDeleted: totalCleaned,
        sizeFreed: totalSize,
        formattedSize: this.formatBytes(totalSize)
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        filesDeleted: 0,
        sizeFreed: 0
      };
    }
  }

  async cleanupTempFiles(): Promise<CleanupResult> {
    const tempPath = path.join(process.env.LOCAL_STORAGE_PATH!, 'temp');
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    const cutoffTime = Date.now() - maxAge;
    
    let totalCleaned = 0;
    let totalSize = 0;
    
    try {
      const files = await fs.promises.readdir(tempPath, { withFileTypes: true });
      
      for (const file of files) {
        if (file.isFile()) {
          const filePath = path.join(tempPath, file.name);
          const stats = await fs.promises.stat(filePath);
          
          if (stats.mtime.getTime() < cutoffTime) {
            await fs.promises.unlink(filePath);
            totalCleaned++;
            totalSize += stats.size;
          }
        }
      }
      
      return {
        success: true,
        filesDeleted: totalCleaned,
        sizeFreed: totalSize,
        formattedSize: this.formatBytes(totalSize)
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        filesDeleted: 0,
        sizeFreed: 0
      };
    }
  }
}
```

## 🔄 **Backup & Redundancy Strategy**

### Automated Backup System
```bash
#!/bin/bash
# backup-storage.sh - Daily backup script

STORAGE_PATH="/var/storage/microservice-files"
BACKUP_PATH="/var/backups/storage"
DATE=$(date +%Y%m%d)
LOG_FILE="/var/log/storage-backup.log"

# Create backup directory
mkdir -p "$BACKUP_PATH/$DATE"

# Log backup start
echo "[$(date)] Starting storage backup to $BACKUP_PATH/$DATE" >> $LOG_FILE

# Incremental backup using rsync
rsync -av --delete \
  --exclude="temp/*" \
  --exclude="deleted/*" \
  --link-dest="$BACKUP_PATH/latest" \
  "$STORAGE_PATH/" \
  "$BACKUP_PATH/$DATE/"

# Update latest symlink
ln -sfn "$BACKUP_PATH/$DATE" "$BACKUP_PATH/latest"

# Clean old backups (keep 30 days)
find "$BACKUP_PATH" -maxdepth 1 -type d -name "????????" -mtime +30 -exec rm -rf {} \;

# Log backup completion
BACKUP_SIZE=$(du -sh "$BACKUP_PATH/$DATE" | cut -f1)
echo "[$(date)] Backup completed. Size: $BACKUP_SIZE" >> $LOG_FILE

# Verify backup integrity
if [ -d "$BACKUP_PATH/$DATE/users" ]; then
    echo "[$(date)] Backup verification: SUCCESS" >> $LOG_FILE
else
    echo "[$(date)] Backup verification: FAILED" >> $LOG_FILE
    exit 1
fi
```

### Database Backup Integration
```typescript
// services/backup.service.ts
export class BackupService {
  async performFullBackup(): Promise<BackupResult> {
    const backupId = `backup_${Date.now()}`;
    const backupPath = path.join('/var/backups/storage', backupId);
    
    try {
      // 1. Create database backup
      const dbBackup = await this.backupDatabase();
      
      // 2. Create file system backup
      const fsBackup = await this.backupFileSystem(backupPath);
      
      // 3. Create backup manifest
      const manifest = {
        id: backupId,
        timestamp: new Date().toISOString(),
        databaseBackup: dbBackup,
        fileSystemBackup: fsBackup,
        totalFiles: fsBackup.fileCount,
        totalSize: fsBackup.totalSize,
        checksums: await this.calculateChecksums(backupPath)
      };
      
      await fs.promises.writeFile(
        path.join(backupPath, 'manifest.json'),
        JSON.stringify(manifest, null, 2)
      );
      
      return {
        success: true,
        backupId,
        backupPath,
        manifest
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        backupId: null
      };
    }
  }

  async restoreFromBackup(backupId: string): Promise<RestoreResult> {
    const backupPath = path.join('/var/backups/storage', backupId);
    const manifestPath = path.join(backupPath, 'manifest.json');
    
    try {
      // Verify backup exists and is valid
      const manifest = JSON.parse(
        await fs.promises.readFile(manifestPath, 'utf-8')
      );
      
      // Verify checksums
      const isValid = await this.verifyChecksums(backupPath, manifest.checksums);
      if (!isValid) {
        throw new Error('Backup integrity check failed');
      }
      
      // 1. Restore database
      await this.restoreDatabase(manifest.databaseBackup);
      
      // 2. Restore file system
      await this.restoreFileSystem(backupPath);
      
      return {
        success: true,
        restoredFiles: manifest.totalFiles,
        restoredSize: manifest.totalSize
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}
```

### Redundancy Options

#### Option 1: RAID Configuration
```bash
# Setup RAID 1 (Mirroring) for storage directory
# Requires 2 identical drives

# Create RAID 1 array
mdadm --create --verbose /dev/md0 --level=1 --raid-devices=2 /dev/sdb /dev/sdc

# Format and mount
mkfs.ext4 /dev/md0
mkdir -p /var/storage
mount /dev/md0 /var/storage

# Add to fstab for automatic mounting
echo '/dev/md0 /var/storage ext4 defaults 0 2' >> /etc/fstab
```

#### Option 2: Real-time Replication
```bash
#!/bin/bash
# sync-to-replica.sh - Real-time sync to replica server

STORAGE_PATH="/var/storage/microservice-files"
REPLICA_HOST="replica-server.example.com"
REPLICA_PATH="/var/storage/microservice-files"

# Use inotify to watch for changes and sync immediately
inotifywait -m -r -e create,modify,delete,move "$STORAGE_PATH" |
while read path action file; do
    echo "[$(date)] $action detected: $path$file"
    
    # Sync changes to replica server
    rsync -av --delete "$STORAGE_PATH/" "$REPLICA_HOST:$REPLICA_PATH/"
    
    if [ $? -eq 0 ]; then
        echo "[$(date)] Sync to replica: SUCCESS"
    else
        echo "[$(date)] Sync to replica: FAILED"
    fi
done
```

## 🔒 **Security & Performance Optimizations**

### File System Permissions
```typescript
// Security configuration
const STORAGE_CONFIG = {
  filePermissions: 0o644,      // rw-r--r--
  dirPermissions: 0o755,       // rwxr-xr-x
  owner: 'storage-service',    // Service user
  group: 'storage-group',      // Service group
  
  // Restrict access to storage directory
  storageAccessRules: {
    allowedUsers: ['storage-service', 'backup-user'],
    deniedPaths: ['/var/storage/temp', '/var/storage/deleted'],
    requireSudo: ['/var/storage/backups']
  }
};
```

### Performance Optimization
```typescript
// Performance configuration
const PERFORMANCE_CONFIG = {
  // Use SSD for frequently accessed files
  hotStoragePath: '/var/storage/hot',        // SSD storage
  coldStoragePath: '/var/storage/cold',      // HDD storage
  
  // File compression for large documents
  enableCompression: true,
  compressionThreshold: 1024 * 1024, // 1MB
  
  // Caching frequently accessed files
  enableFileCache: true,
  maxCacheSize: 512 * 1024 * 1024,   // 512MB
  cacheExpiry: 3600,                  // 1 hour
  
  // Batch operations for better I/O
  batchSize: 100,
  maxConcurrentOperations: 10
};
```

## 📊 **Monitoring & Alerting**

### Storage Health Dashboard
```typescript
// API endpoint for storage health
GET /api/admin/storage/health

Response:
{
  "status": "healthy", // healthy, warning, critical
  "diskUsage": {
    "total": "1TB",
    "used": "400GB", 
    "available": "600GB",
    "usagePercent": 40
  },
  "fileStats": {
    "totalFiles": 125000,
    "totalFolders": 8500,
    "averageFileSize": "3.2MB",
    "largestFile": "95MB"
  },
  "performance": {
    "avgReadTime": "15ms",
    "avgWriteTime": "45ms",
    "cacheHitRate": "85%"
  },
  "backup": {
    "lastBackup": "2024-01-01T02:00:00Z",
    "backupSize": "380GB",
    "status": "success"
  }
}
```

### Automated Alerts
```bash
# System alerts for storage issues

# Disk space alert (90% full)
* * * * * /usr/local/bin/check-storage-space.sh

# Backup failure alert
0 3 * * * /usr/local/bin/verify-backup.sh

# File system integrity check
0 4 * * 0 /usr/local/bin/fsck-storage.sh
```

## 🚀 **Implementation Priority**

### Phase 1: Basic Local Storage (Week 1)
- ✅ Implement LocalStorageProvider
- ✅ Create directory structure
- ✅ Basic file operations (upload, download, delete)
- ✅ File permissions and security

### Phase 2: Advanced Features (Week 2)
- ✅ Disk space monitoring
- ✅ Automated cleanup jobs
- ✅ File compression for large files
- ✅ Performance optimization

### Phase 3: Backup System (Week 3)
- ✅ Automated backup scripts
- ✅ Database + file system backup
- ✅ Backup verification and integrity checks
- ✅ Restore functionality

### Phase 4: Redundancy & Monitoring (Week 4)
- ✅ RAID configuration or replication setup
- ✅ Real-time monitoring dashboard
- ✅ Alerting system
- ✅ Performance tuning

---

**Kết luận:** Local storage strategy này cung cấp giải pháp robust và scalable cho việc lưu trữ file trên dedicated server, với backup tự động, monitoring, và redundancy options để đảm bảo data safety và high availability. 