# News Feed Service - API Specification

## 🌐 API Overview

**Base URL**: `http://localhost:7020`  
**API Version**: `v1`  
**Authentication**: JWT Bearer Token from Auth Service

## 📋 API Endpoints

### 1. Posts Management

#### Create Post
```http
POST /api/posts
Authorization: Bearer {token}
Content-Type: application/json

{
  "content": "string (max 280 chars)",
  "media_urls": ["url1", "url2"],
  "visibility": "public|followers|private",
  "reply_to_post_id": "string (optional)",
  "quoted_post_id": "string (optional)"
}

Response 201:
{
  "success": true,
  "data": {
    "id": "cm123...",
    "user_id": "user123",
    "content": "Hello world!",
    "media_urls": [],
    "likes_count": 0,
    "reposts_count": 0,
    "replies_count": 0,
    "created_at": "2024-01-20T10:00:00Z"
  }
}
```

#### Get Post
```http
GET /api/posts/:postId
Authorization: Bearer {token} (optional)

Response 200:
{
  "success": true,
  "data": {
    "id": "cm123...",
    "user": {
      "id": "user123",
      "username": "johndoe",
      "display_name": "John Doe",
      "avatar_url": "https://..."
    },
    "content": "Hello world!",
    "media_urls": [],
    "stats": {
      "likes_count": 42,
      "reposts_count": 10,
      "replies_count": 5,
      "views_count": 1000
    },
    "is_liked": true,
    "is_reposted": false,
    "created_at": "2024-01-20T10:00:00Z"
  }
}
```

#### Update Post
```http
PUT /api/posts/:postId
Authorization: Bearer {token}

{
  "content": "Updated content"
}

Response 200:
{
  "success": true,
  "data": { /* updated post */ }
}
```

#### Delete Post
```http
DELETE /api/posts/:postId
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "message": "Post deleted successfully"
}
```

#### Create Thread
```http
POST /api/posts/thread
Authorization: Bearer {token}

{
  "posts": [
    {
      "content": "Thread post 1",
      "media_urls": []
    },
    {
      "content": "Thread post 2",
      "media_urls": []
    }
  ]
}

Response 201:
{
  "success": true,
  "data": {
    "thread_id": "thread123",
    "posts": [ /* array of created posts */ ]
  }
}
```

### 2. Timeline & Feed

#### Get Home Feed
```http
GET /api/feed/home
Authorization: Bearer {token}
Query Params:
  - page: number (default: 1)
  - limit: number (default: 20, max: 50)
  - algorithm: chronological|algorithmic (default: chronological)

Response 200:
{
  "success": true,
  "data": {
    "posts": [ /* array of posts with user info */ ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1000,
      "has_more": true
    }
  }
}
```

#### Get User Timeline
```http
GET /api/users/:userId/posts
Authorization: Bearer {token} (optional)
Query Params:
  - page: number
  - limit: number
  - include_replies: boolean (default: false)
  - include_reposts: boolean (default: true)

Response 200:
{
  "success": true,
  "data": {
    "posts": [ /* user's posts */ ],
    "pagination": { /* pagination info */ }
  }
}
```

#### Get Trending Feed
```http
GET /api/feed/trending
Authorization: Bearer {token} (optional)
Query Params:
  - country: string (e.g., "US", "VN")
  - category: all|hashtags|keywords

Response 200:
{
  "success": true,
  "data": {
    "trends": [
      {
        "id": "trend123",
        "name": "#TrendingTopic",
        "posts_count": 15420,
        "category": "hashtag"
      }
    ]
  }
}
```

### 3. Post Interactions

#### Like Post
```http
POST /api/posts/:postId/like
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "data": {
    "liked": true,
    "likes_count": 43
  }
}
```

#### Unlike Post
```http
DELETE /api/posts/:postId/like
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "data": {
    "liked": false,
    "likes_count": 42
  }
}
```

#### Repost
```http
POST /api/posts/:postId/repost
Authorization: Bearer {token}

{
  "comment": "string (optional for quote repost)"
}

Response 201:
{
  "success": true,
  "data": {
    "repost_id": "repost123",
    "reposted": true,
    "reposts_count": 11
  }
}
```

#### Remove Repost
```http
DELETE /api/posts/:postId/repost
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "data": {
    "reposted": false,
    "reposts_count": 10
  }
}
```

#### Reply to Post
```http
POST /api/posts/:postId/replies
Authorization: Bearer {token}

{
  "content": "This is a reply",
  "media_urls": []
}

Response 201:
{
  "success": true,
  "data": { /* created reply post */ }
}
```

#### Get Post Replies
```http
GET /api/posts/:postId/replies
Query Params:
  - page: number
  - limit: number
  - sort: newest|oldest|popular

Response 200:
{
  "success": true,
  "data": {
    "replies": [ /* array of reply posts */ ],
    "pagination": { /* pagination info */ }
  }
}
```

### 4. User Relationships

#### Follow User
```http
POST /api/users/:userId/follow
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "data": {
    "following": true,
    "followers_count": 1234
  }
}
```

#### Unfollow User
```http
DELETE /api/users/:userId/follow
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "data": {
    "following": false,
    "followers_count": 1233
  }
}
```

#### Get Followers
```http
GET /api/users/:userId/followers
Query Params:
  - page: number
  - limit: number

Response 200:
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "user123",
        "username": "johndoe",
        "display_name": "John Doe",
        "bio": "Software developer",
        "is_following": true
      }
    ],
    "pagination": { /* pagination info */ }
  }
}
```

#### Get Following
```http
GET /api/users/:userId/following
Query Params:
  - page: number
  - limit: number

Response 200:
{
  "success": true,
  "data": {
    "users": [ /* array of users */ ],
    "pagination": { /* pagination info */ }
  }
}
```

#### Block User
```http
POST /api/users/:userId/block
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "message": "User blocked successfully"
}
```

#### Unblock User
```http
DELETE /api/users/:userId/block
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "message": "User unblocked successfully"
}
```

#### Mute User
```http
POST /api/users/:userId/mute
Authorization: Bearer {token}

{
  "mute_type": "all|reposts|replies",
  "duration_hours": 24 // optional
}

Response 200:
{
  "success": true,
  "data": {
    "muted": true,
    "expires_at": "2024-01-21T10:00:00Z"
  }
}
```

### 5. Bookmarks

#### Add Bookmark
```http
POST /api/posts/:postId/bookmark
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "data": {
    "bookmarked": true
  }
}
```

#### Remove Bookmark
```http
DELETE /api/posts/:postId/bookmark
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "data": {
    "bookmarked": false
  }
}
```

#### Get Bookmarks
```http
GET /api/bookmarks
Authorization: Bearer {token}
Query Params:
  - page: number
  - limit: number

Response 200:
{
  "success": true,
  "data": {
    "posts": [ /* bookmarked posts */ ],
    "pagination": { /* pagination info */ }
  }
}
```

### 6. Search

#### Search Posts
```http
GET /api/search/posts
Query Params:
  - q: string (search query)
  - from: string (username)
  - since: date
  - until: date
  - has_media: boolean
  - page: number
  - limit: number

Response 200:
{
  "success": true,
  "data": {
    "posts": [ /* matching posts */ ],
    "pagination": { /* pagination info */ }
  }
}
```

#### Search Users
```http
GET /api/search/users
Query Params:
  - q: string (search query)
  - page: number
  - limit: number

Response 200:
{
  "success": true,
  "data": {
    "users": [ /* matching users */ ],
    "pagination": { /* pagination info */ }
  }
}
```

#### Search Hashtags
```http
GET /api/search/hashtags
Query Params:
  - q: string (search query)
  - limit: number (max: 20)

Response 200:
{
  "success": true,
  "data": {
    "hashtags": [
      {
        "id": "hash123",
        "name": "#javascript",
        "posts_count": 45320
      }
    ]
  }
}
```

### 7. Notifications

#### Get Notifications
```http
GET /api/notifications
Authorization: Bearer {token}
Query Params:
  - type: all|likes|reposts|replies|mentions|follows
  - page: number
  - limit: number

Response 200:
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "notif123",
        "type": "like",
        "actor": {
          "id": "user456",
          "username": "janedoe",
          "display_name": "Jane Doe"
        },
        "post": { /* related post if applicable */ },
        "message": "Jane Doe liked your post",
        "is_read": false,
        "created_at": "2024-01-20T10:00:00Z"
      }
    ],
    "unread_count": 5,
    "pagination": { /* pagination info */ }
  }
}
```

#### Mark Notification as Read
```http
PUT /api/notifications/:notificationId/read
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "message": "Notification marked as read"
}
```

#### Mark All Notifications as Read
```http
PUT /api/notifications/read-all
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "message": "All notifications marked as read"
}
```

### 8. User Settings

#### Get User Settings
```http
GET /api/settings
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "data": {
    "profile_visibility": "public",
    "feed_algorithm": "chronological",
    "show_reposts": true,
    "notify_likes": true,
    "muted_words": ["spam", "ads"],
    // ... other settings
  }
}
```

#### Update User Settings
```http
PUT /api/settings
Authorization: Bearer {token}

{
  "feed_algorithm": "algorithmic",
  "notify_mentions": false
}

Response 200:
{
  "success": true,
  "data": { /* updated settings */ }
}
```

### 9. Analytics

#### Get Post Analytics
```http
GET /api/posts/:postId/analytics
Authorization: Bearer {token}

Response 200:
{
  "success": true,
  "data": {
    "impressions": 15420,
    "profile_clicks": 234,
    "link_clicks": 89,
    "unique_viewers": 12340,
    "avg_view_duration": 15,
    "engagement_rate": 0.125
  }
}
```

#### Get User Analytics
```http
GET /api/analytics/user
Authorization: Bearer {token}
Query Params:
  - period: 7d|30d|90d

Response 200:
{
  "success": true,
  "data": {
    "followers_growth": 234,
    "posts_created": 45,
    "total_impressions": 234500,
    "total_engagements": 12340,
    "top_posts": [ /* array of top performing posts */ ]
  }
}
```

### 10. Media Upload

#### Upload Media
```http
POST /api/media/upload
Authorization: Bearer {token}
Content-Type: multipart/form-data

FormData:
  - file: binary
  - type: image|video|gif

Response 200:
{
  "success": true,
  "data": {
    "media_id": "media123",
    "url": "https://storage.example.com/media123.jpg",
    "thumbnail_url": "https://storage.example.com/media123_thumb.jpg",
    "metadata": {
      "width": 1920,
      "height": 1080,
      "size": 2048000,
      "duration": null
    }
  }
}
```

## 🔐 Authentication & Authorization

### Headers
```http
Authorization: Bearer {jwt_token}
X-Request-ID: {unique_request_id}
```

### Rate Limiting
- **Authenticated**: 300 requests per 15 minutes
- **Unauthenticated**: 50 requests per 15 minutes
- **Post Creation**: 50 posts per hour
- **Follow Actions**: 100 per hour

## 📊 Response Format

### Success Response
```json
{
  "success": true,
  "data": { /* response data */ },
  "message": "Success message (optional)",
  "metadata": {
    "request_id": "req_123",
    "timestamp": "2024-01-20T10:00:00Z"
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Content cannot exceed 280 characters",
    "details": { /* additional error details */ }
  },
  "metadata": {
    "request_id": "req_123",
    "timestamp": "2024-01-20T10:00:00Z"
  }
}
```

## 🚀 WebSocket Events

### Connection
```javascript
const socket = io('ws://localhost:7020', {
  auth: {
    token: 'jwt_token'
  }
});
```

### Events

#### Subscribe to Timeline
```javascript
socket.emit('subscribe:timeline', { user_id: 'user123' });
```

#### New Post Event
```javascript
socket.on('new:post', (data) => {
  // Handle new post in timeline
});
```

#### Post Update Event
```javascript
socket.on('update:post', (data) => {
  // Handle post stats update (likes, reposts)
});
```

#### Notification Event
```javascript
socket.on('notification', (data) => {
  // Handle new notification
});
```

## 🎯 Performance Guidelines

### Caching Headers
```http
Cache-Control: public, max-age=300  // For public timelines
Cache-Control: private, max-age=60  // For user-specific data
ETag: "123456789"                   // For conditional requests
```

### Pagination
- Default page size: 20
- Maximum page size: 50
- Use cursor-based pagination for real-time feeds

### Response Times
- Timeline endpoints: < 200ms
- Post creation: < 100ms
- Search endpoints: < 500ms
- Analytics endpoints: < 1000ms