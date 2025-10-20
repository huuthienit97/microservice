# News Feed Service - Frontend Integration

## 🎨 Frontend Components Architecture

### Component Structure
```
components/
├── news-feed/
│   ├── posts/
│   │   ├── PostCard.tsx
│   │   ├── PostComposer.tsx
│   │   ├── PostThread.tsx
│   │   ├── PostActions.tsx
│   │   └── PostMedia.tsx
│   ├── feed/
│   │   ├── HomeFeed.tsx
│   │   ├── UserTimeline.tsx
│   │   ├── TrendingFeed.tsx
│   │   └── FeedLoader.tsx
│   ├── interactions/
│   │   ├── LikeButton.tsx
│   │   ├── RepostButton.tsx
│   │   ├── ReplyButton.tsx
│   │   └── ShareButton.tsx
│   ├── users/
│   │   ├── UserCard.tsx
│   │   ├── FollowButton.tsx
│   │   ├── UserList.tsx
│   │   └── UserMentions.tsx
│   ├── search/
│   │   ├── SearchBar.tsx
│   │   ├── SearchResults.tsx
│   │   └── TrendingTopics.tsx
│   └── notifications/
│       ├── NotificationList.tsx
│       ├── NotificationItem.tsx
│       └── NotificationBadge.tsx
```

## 🔧 Service Integration

### 1. News Feed Service Client
```typescript
// lib/news-feed.service.ts
import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_NEWS_FEED_API || 'http://localhost:7020';

export class NewsFeedService {
  private token: string | null = null;
  private axiosInstance: AxiosInstance;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_BASE,
      timeout: 10000,
    });

    // Request interceptor
    this.axiosInstance.interceptors.request.use((config) => {
      if (this.token) {
        config.headers.Authorization = `Bearer ${this.token}`;
      }
      return config;
    });
  }

  setAuthToken(token: string) {
    this.token = token;
  }

  // Posts
  async createPost(data: CreatePostData): Promise<Post> {
    const response = await this.axiosInstance.post('/api/posts', data);
    return response.data.data;
  }

  async getPost(postId: string): Promise<Post> {
    const response = await this.axiosInstance.get(`/api/posts/${postId}`);
    return response.data.data;
  }

  async deletePost(postId: string): Promise<void> {
    await this.axiosInstance.delete(`/api/posts/${postId}`);
  }

  // Feed
  async getHomeFeed(params: FeedParams): Promise<FeedResponse> {
    const response = await this.axiosInstance.get('/api/feed/home', { params });
    return response.data.data;
  }

  async getUserTimeline(userId: string, params: TimelineParams): Promise<FeedResponse> {
    const response = await this.axiosInstance.get(`/api/users/${userId}/posts`, { params });
    return response.data.data;
  }

  // Interactions
  async likePost(postId: string): Promise<void> {
    await this.axiosInstance.post(`/api/posts/${postId}/like`);
  }

  async unlikePost(postId: string): Promise<void> {
    await this.axiosInstance.delete(`/api/posts/${postId}/like`);
  }

  async repost(postId: string, comment?: string): Promise<void> {
    await this.axiosInstance.post(`/api/posts/${postId}/repost`, { comment });
  }

  // Follow
  async followUser(userId: string): Promise<void> {
    await this.axiosInstance.post(`/api/users/${userId}/follow`);
  }

  async unfollowUser(userId: string): Promise<void> {
    await this.axiosInstance.delete(`/api/users/${userId}/follow`);
  }

  // Search
  async searchPosts(query: string, filters?: SearchFilters): Promise<Post[]> {
    const response = await this.axiosInstance.get('/api/search/posts', {
      params: { q: query, ...filters }
    });
    return response.data.data.posts;
  }

  // Notifications
  async getNotifications(params: NotificationParams): Promise<NotificationResponse> {
    const response = await this.axiosInstance.get('/api/notifications', { params });
    return response.data.data;
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    await this.axiosInstance.put(`/api/notifications/${notificationId}/read`);
  }
}

export const newsFeedService = new NewsFeedService();
```

### 2. WebSocket Integration
```typescript
// lib/websocket.service.ts
import { io, Socket } from 'socket.io-client';

export class WebSocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Function[]> = new Map();

  connect(token: string) {
    this.socket = io('ws://localhost:7020', {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this.emit('subscribe:timeline', {});
    });

    this.socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    // Handle real-time events
    this.socket.on('new:post', this.handleNewPost.bind(this));
    this.socket.on('update:post', this.handlePostUpdate.bind(this));
    this.socket.on('notification', this.handleNotification.bind(this));
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  off(event: string, callback: Function) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  emit(event: string, data: any) {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  private handleNewPost(data: any) {
    this.notifyListeners('new:post', data);
  }

  private handlePostUpdate(data: any) {
    this.notifyListeners('update:post', data);
  }

  private handleNotification(data: any) {
    this.notifyListeners('notification', data);
  }

  private notifyListeners(event: string, data: any) {
    const callbacks = this.listeners.get(event) || [];
    callbacks.forEach(callback => callback(data));
  }
}

export const wsService = new WebSocketService();
```

## 🎯 React Components

### 1. Post Composer Component
```tsx
// components/news-feed/posts/PostComposer.tsx
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { newsFeedService } from '@/lib/news-feed.service';

interface PostComposerProps {
  onPostCreated?: (post: Post) => void;
  replyTo?: string;
  quotedPost?: Post;
}

export function PostComposer({ onPostCreated, replyTo, quotedPost }: PostComposerProps) {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [isPosting, setIsPosting] = useState(false);

  const handleSubmit = async () => {
    if (!content.trim() && mediaUrls.length === 0) return;

    setIsPosting(true);
    try {
      const post = await newsFeedService.createPost({
        content,
        media_urls: mediaUrls,
        reply_to_post_id: replyTo,
        quoted_post_id: quotedPost?.id,
      });

      setContent('');
      setMediaUrls([]);
      onPostCreated?.(post);
    } catch (error) {
      console.error('Failed to create post:', error);
    } finally {
      setIsPosting(false);
    }
  };

  const handleMediaUpload = async (files: FileList) => {
    // Upload to Storage Service and get URLs
    const urls = await uploadMediaFiles(files);
    setMediaUrls([...mediaUrls, ...urls]);
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex gap-3">
        <img
          src={user?.avatar_url || '/default-avatar.png'}
          alt={user?.display_name}
          className="w-12 h-12 rounded-full"
        />
        <div className="flex-1">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's happening?"
            className="w-full p-2 border rounded-lg resize-none"
            rows={3}
            maxLength={280}
          />
          
          {quotedPost && (
            <div className="mt-2 p-3 border rounded-lg bg-gray-50">
              <QuotedPostPreview post={quotedPost} />
            </div>
          )}

          {mediaUrls.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              {mediaUrls.map((url, index) => (
                <MediaPreview key={index} url={url} onRemove={() => removeMedia(index)} />
              ))}
            </div>
          )}

          <div className="mt-3 flex justify-between items-center">
            <div className="flex gap-2">
              <MediaUploadButton onUpload={handleMediaUpload} />
              <EmojiButton onSelect={(emoji) => setContent(content + emoji)} />
              <PollButton />
            </div>

            <div className="flex items-center gap-3">
              <span className={`text-sm ${content.length > 260 ? 'text-red-500' : 'text-gray-500'}`}>
                {280 - content.length}
              </span>
              <button
                onClick={handleSubmit}
                disabled={isPosting || (!content.trim() && mediaUrls.length === 0)}
                className="px-4 py-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:opacity-50"
              >
                {replyTo ? 'Reply' : 'Post'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

### 2. Home Feed Component
```tsx
// components/news-feed/feed/HomeFeed.tsx
import { useEffect, useState, useCallback } from 'react';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import { newsFeedService } from '@/lib/news-feed.service';
import { wsService } from '@/lib/websocket.service';
import { PostCard } from '../posts/PostCard';
import { FeedLoader } from './FeedLoader';

export function HomeFeed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [newPostsCount, setNewPostsCount] = useState(0);

  // Load initial feed
  useEffect(() => {
    loadFeed();
  }, []);

  // WebSocket integration
  useEffect(() => {
    wsService.on('new:post', handleNewPost);
    wsService.on('update:post', handlePostUpdate);

    return () => {
      wsService.off('new:post', handleNewPost);
      wsService.off('update:post', handlePostUpdate);
    };
  }, [posts]);

  const loadFeed = async () => {
    if (isLoading || !hasMore) return;

    setIsLoading(true);
    try {
      const response = await newsFeedService.getHomeFeed({
        page,
        limit: 20,
        algorithm: 'chronological'
      });

      setPosts(prev => [...prev, ...response.posts]);
      setPage(prev => prev + 1);
      setHasMore(response.pagination.has_more);
    } catch (error) {
      console.error('Failed to load feed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewPost = useCallback((post: Post) => {
    setNewPostsCount(prev => prev + 1);
  }, []);

  const handlePostUpdate = useCallback((update: PostUpdate) => {
    setPosts(prev => prev.map(post => 
      post.id === update.post_id 
        ? { ...post, ...update.changes }
        : post
    ));
  }, []);

  const showNewPosts = () => {
    // Reload feed to show new posts
    setPosts([]);
    setPage(1);
    setHasMore(true);
    setNewPostsCount(0);
    loadFeed();
  };

  // Infinite scroll
  const { observerRef } = useInfiniteScroll(loadFeed, {
    threshold: 0.5,
    rootMargin: '100px',
  });

  return (
    <div className="max-w-2xl mx-auto">
      {newPostsCount > 0 && (
        <button
          onClick={showNewPosts}
          className="w-full py-3 bg-blue-50 text-blue-600 hover:bg-blue-100 transition"
        >
          Show {newPostsCount} new {newPostsCount === 1 ? 'post' : 'posts'}
        </button>
      )}

      <div className="space-y-4">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>

      {isLoading && <FeedLoader />}
      
      {!isLoading && hasMore && (
        <div ref={observerRef} className="h-10" />
      )}

      {!hasMore && posts.length > 0 && (
        <div className="text-center py-8 text-gray-500">
          You've reached the end
        </div>
      )}
    </div>
  );
}
```

### 3. Post Card Component
```tsx
// components/news-feed/posts/PostCard.tsx
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { PostActions } from './PostActions';
import { PostMedia } from './PostMedia';
import { UserAvatar } from '@/components/ui/UserAvatar';

interface PostCardProps {
  post: Post;
  showThread?: boolean;
  isDetailView?: boolean;
}

export function PostCard({ post, showThread = true, isDetailView = false }: PostCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <article className="bg-white rounded-lg shadow hover:shadow-md transition">
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <UserAvatar user={post.user} size="md" />
          
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold hover:underline cursor-pointer">
                {post.user.display_name}
              </h3>
              <span className="text-gray-500">@{post.user.username}</span>
              <span className="text-gray-400">·</span>
              <time className="text-gray-500 text-sm">
                {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
              </time>
            </div>

            {/* Content */}
            <div className="mt-2">
              <p className="text-gray-900 whitespace-pre-wrap">
                <PostContent content={post.content} mentions={post.mentions} />
              </p>

              {/* Media */}
              {post.media_urls.length > 0 && (
                <PostMedia urls={post.media_urls} metadata={post.media_metadata} />
              )}

              {/* Quoted Post */}
              {post.quoted_post && (
                <div className="mt-3 border rounded-lg p-3">
                  <PostCard post={post.quoted_post} showThread={false} />
                </div>
              )}
            </div>

            {/* Actions */}
            <PostActions
              post={post}
              onReply={() => {/* Open reply modal */}}
              onRepost={() => {/* Handle repost */}}
              onLike={() => {/* Handle like */}}
              onShare={() => {/* Handle share */}}
            />

            {/* Thread indicator */}
            {showThread && post.thread_id && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="mt-2 text-blue-500 text-sm hover:underline"
              >
                Show this thread
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Expanded thread */}
      {isExpanded && post.thread_id && (
        <div className="border-t">
          <PostThread threadId={post.thread_id} currentPostId={post.id} />
        </div>
      )}
    </article>
  );
}
```

### 4. Real-time Notifications
```tsx
// components/news-feed/notifications/NotificationProvider.tsx
import { createContext, useContext, useEffect, useState } from 'react';
import { wsService } from '@/lib/websocket.service';
import { toast } from 'react-hot-toast';

const NotificationContext = createContext<{
  unreadCount: number;
  notifications: Notification[];
  markAsRead: (id: string) => void;
}>({
  unreadCount: 0,
  notifications: [],
  markAsRead: () => {},
});

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadNotifications();

    wsService.on('notification', handleNewNotification);

    return () => {
      wsService.off('notification', handleNewNotification);
    };
  }, []);

  const loadNotifications = async () => {
    const response = await newsFeedService.getNotifications({ page: 1, limit: 20 });
    setNotifications(response.notifications);
    setUnreadCount(response.unread_count);
  };

  const handleNewNotification = (notification: Notification) => {
    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);

    // Show toast notification
    toast(notification.message, {
      icon: getNotificationIcon(notification.type),
      duration: 4000,
    });
  };

  const markAsRead = async (id: string) => {
    await newsFeedService.markNotificationRead(id);
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, is_read: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
```

## 🎨 UI/UX Guidelines

### Design System Integration
```scss
// styles/news-feed.module.scss
.post-card {
  @apply bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow;
  
  &:hover {
    .post-actions {
      opacity: 1;
    }
  }
}

.post-content {
  @apply text-gray-900 text-base leading-relaxed;
  
  .mention {
    @apply text-blue-500 hover:underline cursor-pointer;
  }
  
  .hashtag {
    @apply text-blue-500 hover:underline cursor-pointer;
  }
  
  .link {
    @apply text-blue-500 hover:underline;
  }
}

.feed-container {
  @apply max-w-2xl mx-auto px-4 py-6;
  
  @media (min-width: 768px) {
    @apply px-0;
  }
}
```

### Responsive Design
```tsx
// Responsive post layout
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {/* Desktop: 3 columns, Tablet: 2 columns, Mobile: 1 column */}
</div>
```

### Accessibility
- ARIA labels for all interactive elements
- Keyboard navigation support
- Screen reader optimizations
- High contrast mode support

## 🚀 Performance Optimizations

### 1. Virtual Scrolling
```tsx
import { VirtualList } from '@tanstack/react-virtual';

export function OptimizedFeed({ posts }: { posts: Post[] }) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: posts.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 150,
    overscan: 5,
  });

  return (
    <div ref={parentRef} className="h-screen overflow-auto">
      <div style={{ height: `${virtualizer.getTotalSize()}px` }}>
        {virtualizer.getVirtualItems().map((virtualItem) => (
          <div
            key={virtualItem.key}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              transform: `translateY(${virtualItem.start}px)`,
            }}
          >
            <PostCard post={posts[virtualItem.index]} />
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 2. Image Optimization
```tsx
import Image from 'next/image';

export function OptimizedPostImage({ src, alt }: { src: string; alt: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={600}
      height={400}
      loading="lazy"
      placeholder="blur"
      blurDataURL={generateBlurDataURL(src)}
      className="rounded-lg"
    />
  );
}
```

### 3. Caching Strategy
```typescript
// lib/cache.service.ts
export class CacheService {
  private cache = new Map<string, { data: any; expires: number }>();

  set(key: string, data: any, ttl: number = 300000) {
    this.cache.set(key, {
      data,
      expires: Date.now() + ttl,
    });
  }

  get(key: string) {
    const item = this.cache.get(key);
    if (!item) return null;
    
    if (Date.now() > item.expires) {
      this.cache.delete(key);
      return null;
    }
    
    return item.data;
  }

  invalidate(pattern: string) {
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }
}
```

## 📱 Mobile Considerations

### Touch Gestures
```tsx
import { useSwipeable } from 'react-swipeable';

export function SwipeablePostCard({ post }: { post: Post }) {
  const handlers = useSwipeable({
    onSwipedLeft: () => handleReply(),
    onSwipedRight: () => handleLike(),
    preventDefaultTouchmoveEvent: true,
    trackTouch: true,
  });

  return (
    <div {...handlers}>
      <PostCard post={post} />
    </div>
  );
}
```

### Offline Support
```typescript
// lib/offline.service.ts
export class OfflineService {
  async cachePost(post: Post) {
    const cache = await caches.open('news-feed-v1');
    await cache.put(
      `/api/posts/${post.id}`,
      new Response(JSON.stringify(post))
    );
  }

  async getCachedFeed(): Promise<Post[]> {
    const cache = await caches.open('news-feed-v1');
    const keys = await cache.keys();
    const posts = await Promise.all(
      keys.map(async (request) => {
        const response = await cache.match(request);
        return response?.json();
      })
    );
    return posts.filter(Boolean);
  }
}
```

## 🔌 Integration Examples

### 1. With Auth Context
```tsx
export function NewsFeedPage() {
  const { user, token } = useAuth();

  useEffect(() => {
    if (token) {
      newsFeedService.setAuthToken(token);
      wsService.connect(token);
    }

    return () => {
      wsService.disconnect();
    };
  }, [token]);

  if (!user) {
    return <LoginPrompt />;
  }

  return (
    <NotificationProvider>
      <div className="min-h-screen bg-gray-50">
        <NewsFeedHeader />
        <div className="container mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
          <aside className="hidden lg:block">
            <UserProfile user={user} />
            <TrendingTopics />
          </aside>
          <main className="lg:col-span-2">
            <PostComposer />
            <HomeFeed />
          </main>
        </div>
      </div>
    </NotificationProvider>
  );
}
```

### 2. With Storage Service
```typescript
// Integration for media uploads
async function uploadMediaFiles(files: FileList): Promise<string[]> {
  const formData = new FormData();
  Array.from(files).forEach(file => {
    formData.append('files', file);
  });

  const response = await storageService.uploadMultiple(formData, {
    folder: 'news-feed',
    public: true,
  });

  return response.files.map(f => f.url);
}
```

## 📊 Analytics Integration

```typescript
// lib/analytics.ts
export function trackPostEngagement(action: string, postId: string) {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', 'post_engagement', {
      event_category: 'news_feed',
      event_label: action,
      post_id: postId,
    });
  }
}

// Usage in components
<button onClick={() => {
  handleLike();
  trackPostEngagement('like', post.id);
}}>
  Like
</button>
```