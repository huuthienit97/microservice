# Admin Storage Management - Administrator Guide

## Tổng quan
Admin Storage Management cung cấp comprehensive interface cho administrators quản lý system-wide storage với các tính năng:

- **System Statistics**: Overview toàn hệ thống storage
- **File Type Analytics**: Breakdown theo loại file
- **User Quota Management**: Monitor và manage user limits
- **Storage Health Monitoring**: Service status và performance
- **Administrative Actions**: Cleanup, reports, management

## Dashboard Sections

### 1. Overview Tab
Comprehensive system-wide storage statistics:

```tsx
interface StorageStats {
  totalFiles: number;        // Total files across all users
  totalFolders: number;      // Total folders
  totalSize: number;         // Total storage used (bytes)
  fileTypeBreakdown: {
    image: { count: number; size: number; };
    document: { count: number; size: number; };
    video: { count: number; size: number; };
    audio: { count: number; size: number; };
    other: { count: number; size: number; };
  };
}
```

**Visual Elements:**
- Main statistics cards
- File type distribution charts
- Progress bars for type breakdown
- Real-time data updates

### 2. Recent Files Tab
Monitor recent file activity:

```tsx
<RecentFiles
  files={files}
  loading={filesLoading}
  onRefresh={refreshData}
/>
```

**Features:**
- Last 10 uploaded files
- File metadata display
- Quick file information
- Refresh capability

### 3. Settings Tab
System configuration management:

**Global Settings:**
- Default user quota (10GB)
- Maximum file size (100MB)
- Retention policy (30 days)
- Storage provider config

## Storage Statistics Component

### StorageStatsCard
```tsx
interface StorageStatsCardProps {
  stats: StorageStats;
  className?: string;
}
```

**Displays:**
- Total files, folders, storage size
- File type distribution với percentages
- Visual progress bars
- Color-coded categories

## Administrative Hooks

### useStorageStats()
```tsx
const {
  stats,           // StorageStats | null
  loading,         // boolean
  error,           // string | null
  refreshStats     // () => Promise<void>
} = useStorageStats();
```

**Features:**
- Automatic data loading
- Error handling
- Manual refresh capability
- Loading states

## Quick Actions

### Administrative Functions
1. **Cleanup Deleted Files**: Permanently remove soft-deleted files
2. **Generate Storage Report**: Export detailed analytics
3. **User Quota Management**: Adjust individual user limits

```tsx
// Example implementation
const handleCleanupDeleted = async () => {
  // Implementation would call admin API
  // to permanently delete soft-deleted files
};

const handleGenerateReport = async () => {
  // Generate và download storage analytics report
};

const handleQuotaManagement = () => {
  // Navigate to user quota management interface
};
```

## System Health Monitoring

### Service Status Display
```tsx
// Service status indicators
const services = [
  { name: 'Auth Service', status: 'online', url: 'localhost:7001' },
  { name: 'User Service', status: 'online', url: 'localhost:7002' },
  { name: 'Storage Service', status: 'online', url: 'localhost:7003' }
];
```

**Status Indicators:**
- **Green**: Service online và healthy
- **Yellow**: Service responding but slow
- **Red**: Service offline hoặc error

## API Endpoints (Admin)

### Storage Statistics
```typescript
// GET /api/files/admin/stats
interface StorageStatsResponse {
  success: boolean;
  data: StorageStats;
  timestamp: string;
}
```

**Required Permissions:**
- Role level: 70+ (Manager)
- Roles: `super_admin`, `org_admin`

### User Quota Management
```typescript
// GET /api/admin/quotas
interface UserQuotaResponse {
  userId: string;
  email: string;
  used: number;
  total: number;
  percentage: number;
  lastUpdated: string;
}
```

## File Type Analytics

### Breakdown Display
Visual representation of storage usage by type:

```tsx
const fileTypeColors = {
  image: 'bg-green-500',      // Green for images
  document: 'bg-blue-500',    // Blue for documents  
  video: 'bg-red-500',        // Red for videos
  audio: 'bg-yellow-500',     // Yellow for audio
  other: 'bg-gray-500'        // Gray for others
};
```

**Metrics Displayed:**
- File count per type
- Storage size per type  
- Percentage of total storage
- Visual progress bars

## Security & Permissions

### Access Control
```typescript
// Required minimum role levels
const adminPermissions = {
  viewStats: 70,        // Manager+
  manageQuotas: 85,     // Org Admin+
  systemSettings: 100   // Super Admin only
};
```

### Audit Logging
All admin actions được logged:
- User identification
- Action performed
- Timestamp
- Success/failure status
- Changed values (before/after)

## Performance Considerations

### Data Loading
- **Lazy loading** for statistics
- **Caching** for frequently accessed data
- **Pagination** for large datasets
- **Debounced refresh** to prevent spam

### Browser Performance
- **Virtual scrolling** for large file lists
- **Memoized components** to prevent re-renders
- **Compressed responses** from API
- **Optimized images** và thumbnails

## Monitoring & Alerts

### System Alerts
1. **Storage Threshold**: When system storage > 80%
2. **User Quota Warnings**: Users approaching limits
3. **Service Health**: When services go offline
4. **Error Rate Monitoring**: High error rates

### Dashboard Widgets
```tsx
// Example alert component
<AlertWidget
  type="warning"
  title="High Storage Usage"
  message="System storage is at 85% capacity"
  actionLabel="View Details"
  onAction={() => navigate('/admin/storage?tab=overview')}
/>
```

## Configuration Management

### Environment Variables
```env
# Admin-specific configurations
NEXT_PUBLIC_ADMIN_STORAGE_REFRESH_INTERVAL=30000  # 30 seconds
NEXT_PUBLIC_ADMIN_MAX_RECENT_FILES=50
NEXT_PUBLIC_ADMIN_STATS_CACHE_DURATION=300000     # 5 minutes
```

### Feature Flags
```typescript
const adminFeatures = {
  enableRealtimeStats: true,
  enableBulkOperations: true,
  enableAdvancedReports: true,
  enableQuotaManagement: true
};
```

## Troubleshooting

### Common Issues

1. **Statistics Not Loading**
   - Check Storage Service connectivity
   - Verify admin permissions
   - Check browser console for errors

2. **Slow Dashboard Performance**
   - Enable stats caching
   - Reduce refresh frequency
   - Check network latency

3. **Permission Denied Errors**
   - Verify user role level >= 70
   - Check JWT token validity
   - Confirm service authentication

### Debug Tools
```typescript
// Enable debug mode
localStorage.setItem('admin_debug', 'true');

// View storage service logs
console.log('Storage Stats:', await storageService.getStorageStats());

// Check permissions
console.log('User Permissions:', user.roles);
```

## Best Practices

### Performance
1. **Cache statistics** for 5-minute intervals
2. **Lazy load** heavy components
3. **Debounce** refresh actions
4. **Paginate** large datasets

### Security
1. **Validate permissions** on every action
2. **Log all admin activities**
3. **Sanitize user inputs**
4. **Use HTTPS** in production

### User Experience
1. **Show loading states** for all async operations
2. **Provide clear error messages**
3. **Implement retry mechanisms**
4. **Use progressive loading** for large datasets

## Testing Strategy

### Unit Tests
```bash
# Test admin components
npm test -- src/app/admin/storage

# Test admin hooks
npm test -- hooks/useStorageStats
```

### Integration Tests
```bash
# Test admin API integration
npm run test:integration -- admin-storage

# Test permission enforcement  
npm run test:security -- admin-permissions
```

### E2E Tests
```bash
# Test admin workflows
npm run test:e2e -- admin-storage-management

# Test different role levels
npm run test:e2e -- admin-permissions
```

## Deployment

### Production Checklist
- [ ] Configure admin API endpoints
- [ ] Set up proper RBAC permissions
- [ ] Enable audit logging
- [ ] Configure monitoring alerts
- [ ] Test statistics accuracy
- [ ] Verify performance metrics
- [ ] Set up backup procedures

### Monitoring Setup
```typescript
// Example monitoring configuration
const adminMonitoring = {
  statsRefreshRate: 30000,      // 30 seconds
  errorThreshold: 5,            // 5 errors per minute
  responseTimeAlert: 2000,      // 2 seconds
  storageThreshold: 85          // 85% usage alert
};
```