# News Feed Service - Ecosystem Integration

## 🌐 Integration Overview

News Feed Service tích hợp chặt chẽ với các microservices khác trong hệ thống để tạo nên một platform hoàn chỉnh.

## 🔗 Service Dependencies

### 1. Auth Service Integration (Port 7001)

#### Authentication Flow
```typescript
// middleware/auth.middleware.ts
import { verifyToken } from '@services/auth-service/client';

export async function authenticateRequest(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    // Verify token with Auth Service
    const payload = await verifyToken(token);
    req.user = {
      id: payload.userId,
      email: payload.email,
      roles: payload.roles
    };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}
```

#### Session Management
```typescript
// services/session.service.ts
export class SessionService {
  async validateSession(sessionId: string): Promise<boolean> {
    const response = await authServiceClient.get(`/sessions/${sessionId}`);
    return response.data.isValid;
  }

  async refreshSession(refreshToken: string): Promise<TokenPair> {
    const response = await authServiceClient.post('/auth/refresh', {
      refreshToken
    });
    return response.data;
  }
}
```

### 2. User Service Integration (Port 7002)

#### User Profile Enrichment
```typescript
// services/user-enrichment.service.ts
export class UserEnrichmentService {
  private userCache = new Map<string, UserProfile>();

  async enrichPost(post: Post): Promise<EnrichedPost> {
    const user = await this.getUserProfile(post.user_id);
    
    return {
      ...post,
      user: {
        id: user.id,
        username: user.username,
        display_name: user.displayName,
        avatar_url: user.avatarUrl,
        is_verified: user.isVerified,
        bio: user.bio
      }
    };
  }

  async getUserProfile(userId: string): Promise<UserProfile> {
    // Check cache first
    if (this.userCache.has(userId)) {
      return this.userCache.get(userId)!;
    }

    // Fetch from User Service
    const response = await userServiceClient.get(`/profiles/${userId}`);
    const profile = response.data;
    
    // Cache for 5 minutes
    this.userCache.set(userId, profile);
    setTimeout(() => this.userCache.delete(userId), 5 * 60 * 1000);
    
    return profile;
  }

  async checkPermissions(userId: string, resource: string, action: string): Promise<boolean> {
    const response = await userServiceClient.post('/permissions/check', {
      userId,
      resource,
      action
    });
    return response.data.allowed;
  }
}
```

#### Follow Relationship Sync
```typescript
// services/follow-sync.service.ts
export class FollowSyncService {
  async syncFollowAction(followerId: string, followingId: string, action: 'follow' | 'unfollow') {
    // Update local database
    if (action === 'follow') {
      await this.followRepository.create({ followerId, followingId });
    } else {
      await this.followRepository.delete({ followerId, followingId });
    }

    // Notify User Service
    await userServiceClient.post('/relationships/sync', {
      followerId,
      followingId,
      action,
      timestamp: new Date()
    });
  }
}
```

### 3. Storage Service Integration (Port 7003)

#### Media Upload Integration
```typescript
// services/media.service.ts
export class MediaService {
  async uploadPostMedia(files: Express.Multer.File[], userId: string): Promise<MediaUploadResult[]> {
    const results: MediaUploadResult[] = [];

    for (const file of files) {
      // Upload to Storage Service
      const formData = new FormData();
      formData.append('file', file.buffer, file.originalname);
      formData.append('folder', 'news-feed/posts');
      formData.append('userId', userId);

      const response = await storageServiceClient.post('/files/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${getServiceToken()}`
        }
      });

      // Process response
      const uploadedFile = response.data;
      
      // Generate thumbnails for images
      if (file.mimetype.startsWith('image/')) {
        await this.generateThumbnails(uploadedFile.id);
      }

      results.push({
        url: uploadedFile.url,
        thumbnailUrl: uploadedFile.thumbnailUrl,
        metadata: {
          size: uploadedFile.size,
          mimeType: uploadedFile.mimeType,
          dimensions: uploadedFile.dimensions
        }
      });
    }

    return results;
  }

  async deletePostMedia(mediaUrls: string[]): Promise<void> {
    const fileIds = mediaUrls.map(url => this.extractFileId(url));
    
    await Promise.all(
      fileIds.map(fileId => 
        storageServiceClient.delete(`/files/${fileId}`)
      )
    );
  }
}
```

#### CDN Integration
```typescript
// config/cdn.config.ts
export const CDN_CONFIG = {
  baseUrl: process.env.CDN_BASE_URL || 'https://cdn.example.com',
  imageTransforms: {
    thumbnail: 'w=150,h=150,fit=cover',
    preview: 'w=600,h=400,fit=contain',
    full: 'w=1200,q=85'
  }
};

// utils/media.utils.ts
export function getCDNUrl(originalUrl: string, transform?: string): string {
  if (!transform) return originalUrl;
  
  const fileId = extractFileId(originalUrl);
  return `${CDN_CONFIG.baseUrl}/${fileId}?${CDN_CONFIG.imageTransforms[transform]}`;
}
```

### 4. PPoint Service Integration (Port 7009)

#### Gamification Integration
```typescript
// services/gamification.service.ts
export class GamificationService {
  async awardPoints(userId: string, action: string, metadata?: any): Promise<void> {
    const pointsConfig = {
      'post_created': 10,
      'post_liked': 1,
      'post_reposted': 5,
      'got_follower': 2,
      'trending_post': 50,
      'verified_account': 100
    };

    const points = pointsConfig[action] || 0;
    if (points === 0) return;

    await ppointServiceClient.post('/points/award', {
      userId,
      points,
      action,
      source: 'news-feed',
      metadata: {
        ...metadata,
        timestamp: new Date()
      }
    });
  }

  async checkAchievements(userId: string): Promise<Achievement[]> {
    const response = await ppointServiceClient.get(`/users/${userId}/achievements`);
    return response.data.achievements;
  }

  async createLeaderboard(): Promise<Leaderboard> {
    const topUsers = await this.postRepository.getTopCreators({
      period: 'week',
      limit: 100
    });

    await ppointServiceClient.post('/leaderboards/update', {
      type: 'weekly_creators',
      entries: topUsers.map((user, index) => ({
        userId: user.id,
        rank: index + 1,
        score: user.postsCount,
        metadata: {
          likesReceived: user.totalLikes,
          repostsReceived: user.totalReposts
        }
      }))
    });
  }
}
```

### 5. Blog Service Integration (Port 7004)

#### Cross-Platform Content Sharing
```typescript
// services/blog-integration.service.ts
export class BlogIntegrationService {
  async sharePostToBlog(postId: string, userId: string): Promise<void> {
    const post = await this.postRepository.findById(postId);
    
    if (post.user_id !== userId) {
      throw new Error('Unauthorized');
    }

    // Convert post to blog format
    const blogData = {
      title: this.generateBlogTitle(post.content),
      content: this.convertToMarkdown(post),
      excerpt: post.content.substring(0, 150),
      tags: this.extractHashtags(post.content),
      author_id: userId,
      source: 'news-feed',
      source_id: postId,
      media: post.media_urls
    };

    await blogServiceClient.post('/blogs', blogData);
  }

  async importBlogPosts(userId: string): Promise<void> {
    const blogs = await blogServiceClient.get(`/users/${userId}/blogs`);
    
    for (const blog of blogs.data) {
      // Create a special "blog post" in news feed
      await this.createBlogPost({
        user_id: userId,
        content: `📝 New blog post: ${blog.title}\n\n${blog.excerpt}\n\nRead more: ${blog.url}`,
        content_type: 'blog_share',
        metadata: {
          blog_id: blog.id,
          blog_url: blog.url,
          cover_image: blog.coverImage
        }
      });
    }
  }
}
```

### 6. Notification Service Integration (Future)

#### Multi-Channel Notifications
```typescript
// services/notification-dispatcher.service.ts
export class NotificationDispatcherService {
  async dispatchNotification(notification: Notification): Promise<void> {
    const userSettings = await this.getUserNotificationSettings(notification.user_id);

    // In-app notification (always sent)
    await this.saveNotification(notification);

    // Email notification
    if (userSettings.emailEnabled && this.shouldSendEmail(notification.type)) {
      await this.sendEmailNotification(notification);
    }

    // Push notification
    if (userSettings.pushEnabled) {
      await this.sendPushNotification(notification);
    }

    // SMS notification (for critical alerts)
    if (userSettings.smsEnabled && notification.priority === 'high') {
      await this.sendSMSNotification(notification);
    }
  }

  private async sendEmailNotification(notification: Notification): Promise<void> {
    await emailServiceClient.post('/send', {
      to: notification.user.email,
      template: 'news-feed-notification',
      data: {
        type: notification.type,
        actor: notification.actor,
        message: notification.message,
        actionUrl: `${FRONTEND_URL}/posts/${notification.post_id}`
      }
    });
  }
}
```

## 🔄 Event-Driven Architecture

### Event Bus Implementation
```typescript
// services/event-bus.service.ts
import { EventEmitter } from 'events';
import Bull from 'bull';

export class EventBusService extends EventEmitter {
  private queues: Map<string, Bull.Queue> = new Map();

  constructor() {
    super();
    this.initializeQueues();
  }

  private initializeQueues() {
    const eventTypes = [
      'post.created',
      'post.liked',
      'post.reposted',
      'user.followed',
      'post.trending'
    ];

    eventTypes.forEach(eventType => {
      const queue = new Bull(eventType, {
        redis: {
          host: process.env.REDIS_HOST,
          port: parseInt(process.env.REDIS_PORT || '6379')
        }
      });

      queue.process(async (job) => {
        await this.processEvent(eventType, job.data);
      });

      this.queues.set(eventType, queue);
    });
  }

  async publishEvent(eventType: string, data: any): Promise<void> {
    const queue = this.queues.get(eventType);
    if (queue) {
      await queue.add(data, {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000
        }
      });
    }

    // Local event emission
    this.emit(eventType, data);
  }

  private async processEvent(eventType: string, data: any): Promise<void> {
    switch (eventType) {
      case 'post.created':
        await this.handlePostCreated(data);
        break;
      case 'post.liked':
        await this.handlePostLiked(data);
        break;
      case 'post.trending':
        await this.handlePostTrending(data);
        break;
      // ... other event handlers
    }
  }

  private async handlePostCreated(data: PostCreatedEvent): Promise<void> {
    // Award points
    await this.gamificationService.awardPoints(data.userId, 'post_created');
    
    // Update user stats
    await userServiceClient.post('/stats/increment', {
      userId: data.userId,
      field: 'posts_count'
    });

    // Check for achievements
    await this.checkAndAwardAchievements(data.userId);
  }
}
```

## 🔐 Inter-Service Authentication

### Service-to-Service Auth
```typescript
// config/service-auth.config.ts
export const SERVICE_AUTH = {
  secret: process.env.SERVICE_SECRET,
  issuer: 'news-feed-service',
  audience: ['auth-service', 'user-service', 'storage-service', 'ppoint-service'],
  expiresIn: '5m'
};

// utils/service-token.utils.ts
import jwt from 'jsonwebtoken';

export function generateServiceToken(targetService: string): string {
  return jwt.sign(
    {
      service: SERVICE_AUTH.issuer,
      target: targetService,
      permissions: ['read', 'write']
    },
    SERVICE_AUTH.secret,
    {
      expiresIn: SERVICE_AUTH.expiresIn,
      issuer: SERVICE_AUTH.issuer,
      audience: targetService
    }
  );
}

// middleware/service-auth.middleware.ts
export function authenticateService(req: Request, res: Response, next: NextFunction) {
  const token = req.headers['x-service-token'];
  
  if (!token) {
    return res.status(401).json({ error: 'Service token required' });
  }

  try {
    const payload = jwt.verify(token, SERVICE_AUTH.secret, {
      issuer: SERVICE_AUTH.audience,
      audience: SERVICE_AUTH.issuer
    });
    
    req.service = payload;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid service token' });
  }
}
```

## 📊 Monitoring & Observability

### Distributed Tracing
```typescript
// utils/tracing.utils.ts
import { Tracer } from '@opentelemetry/api';

export class TracingService {
  private tracer: Tracer;

  async traceInterServiceCall(
    serviceName: string,
    operation: string,
    fn: () => Promise<any>
  ): Promise<any> {
    const span = this.tracer.startSpan(`${serviceName}.${operation}`);
    
    try {
      span.setAttributes({
        'service.name': 'news-feed',
        'target.service': serviceName,
        'operation': operation
      });

      const result = await fn();
      
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (error) {
      span.setStatus({ 
        code: SpanStatusCode.ERROR,
        message: error.message 
      });
      throw error;
    } finally {
      span.end();
    }
  }
}
```

### Health Checks
```typescript
// routes/health.routes.ts
export const healthRouter = Router();

healthRouter.get('/health', async (req, res) => {
  const checks = await Promise.all([
    checkDatabase(),
    checkRedis(),
    checkAuthService(),
    checkUserService(),
    checkStorageService()
  ]);

  const allHealthy = checks.every(check => check.status === 'healthy');
  
  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'healthy' : 'degraded',
    services: checks,
    timestamp: new Date()
  });
});

async function checkAuthService(): Promise<HealthCheck> {
  try {
    const response = await authServiceClient.get('/health', { timeout: 3000 });
    return { service: 'auth-service', status: 'healthy' };
  } catch (error) {
    return { service: 'auth-service', status: 'unhealthy', error: error.message };
  }
}
```

## 🚀 Deployment Integration

### Docker Compose Configuration
```yaml
# docker-compose.yml
version: '3.8'

services:
  news-feed-service:
    build: ./services/news-feed-service
    ports:
      - "7020:7020"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${NEWS_FEED_DB_URL}
      - REDIS_URL=${REDIS_URL}
      - AUTH_SERVICE_URL=http://auth-service:7001
      - USER_SERVICE_URL=http://user-service:7002
      - STORAGE_SERVICE_URL=http://storage-service:7003
      - PPOINT_SERVICE_URL=http://ppoint-service:7009
    depends_on:
      - postgres
      - redis
      - auth-service
      - user-service
      - storage-service
    networks:
      - microservices-network

networks:
  microservices-network:
    driver: bridge
```

### Environment Configuration
```bash
# .env.production
# Database
DATABASE_URL=postgresql://user:pass@postgres:5432/newsfeeddb

# Redis
REDIS_HOST=redis
REDIS_PORT=6379

# Service URLs
AUTH_SERVICE_URL=http://auth-service:7001
USER_SERVICE_URL=http://user-service:7002
STORAGE_SERVICE_URL=http://storage-service:7003
PPOINT_SERVICE_URL=http://ppoint-service:7009
BLOG_SERVICE_URL=http://blog-service:7004

# Service Authentication
SERVICE_SECRET=your-service-secret
SERVICE_TOKEN_EXPIRY=5m

# External Services
CDN_BASE_URL=https://cdn.example.com
ELASTICSEARCH_URL=http://elasticsearch:9200
```

## 📈 Performance Considerations

### Service Communication Optimization
1. **Connection Pooling**: Maintain persistent connections between services
2. **Circuit Breakers**: Prevent cascade failures
3. **Retry Logic**: Automatic retry with exponential backoff
4. **Caching**: Cache user profiles and frequently accessed data
5. **Batch Operations**: Batch API calls when possible

### Example Circuit Breaker
```typescript
// utils/circuit-breaker.ts
import CircuitBreaker from 'opossum';

const options = {
  timeout: 3000,
  errorThresholdPercentage: 50,
  resetTimeout: 30000
};

export const authServiceBreaker = new CircuitBreaker(authServiceClient.request, options);
export const userServiceBreaker = new CircuitBreaker(userServiceClient.request, options);

// Usage
try {
  const user = await userServiceBreaker.fire({
    method: 'GET',
    url: `/profiles/${userId}`
  });
} catch (error) {
  // Fallback to cached data
  return getCachedUser(userId);
}
```