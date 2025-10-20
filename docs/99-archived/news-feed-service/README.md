# News Feed Microservice (Port 7020)

## 🎯 Tổng Quan

News Feed Microservice là một social media platform tương tự X.com (Twitter), cung cấp đầy đủ tính năng cho việc chia sẻ nội dung, tương tác xã hội và real-time updates.

## 🚀 Tính Năng Chính

### 1. **Posts System**
- Text posts (tối đa 280 ký tự hoặc long-form với premium)
- Media attachments (images, videos, GIFs)
- Thread posts (nhiều posts liên kết)
- Draft posts
- Scheduled posts

### 2. **Timeline & Feed**
- Home feed (từ người dùng follow)
- User timeline
- Trending feed
- Algorithm-based recommendations
- Real-time updates (WebSocket)

### 3. **Social Interactions**
- Follow/Unfollow system
- Likes/Hearts
- Reposts (retweets)
- Comments/Replies
- Quote posts
- Bookmarks

### 4. **Discovery Features**
- Hashtag system
- User mentions (@username)
- Search (posts, users, hashtags)
- Trending topics
- Explore page

### 5. **User Features**
- User profiles integration
- Notification system
- Privacy settings
- Block/Mute functionality
- Content filtering

### 6. **Media Management**
- Image processing (multiple formats)
- Video transcoding
- Thumbnail generation
- CDN integration
- Media analytics

## 📊 Kiến Trúc Hệ Thống

### Technology Stack
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL (NeonDB) + Redis (caching)
- **Real-time**: Socket.io
- **Queue**: Bull (for async tasks)
- **Storage**: Integration với Storage Service
- **Search**: PostgreSQL Full-text search + Elasticsearch (future)

### Service Dependencies
1. **Auth Service** (Port 7001) - Authentication
2. **User Service** (Port 7002) - User profiles & RBAC
3. **Storage Service** (Port 7003) - Media storage
4. **PPoint Service** (Port 7009) - Gamification integration

## 🔗 Integration Points

### Inter-service Communication
- JWT-based authentication từ Auth Service
- User profile data từ User Service
- Media upload/storage qua Storage Service
- Point rewards qua PPoint Service

### External Integrations
- CDN cho media delivery
- Push notification services
- Analytics platforms
- Content moderation APIs

## 📈 Performance Targets

- **Response Time**: < 200ms cho feed loading
- **Real-time Latency**: < 100ms cho updates
- **Concurrent Users**: 10,000+ active users
- **Post Throughput**: 1,000+ posts/second
- **Uptime**: 99.9% availability

## 🛡️ Security Features

- Rate limiting per user/IP
- Content validation & sanitization
- XSS/CSRF protection
- API key authentication cho external access
- End-to-end encryption cho DMs (future)

## 📚 Documentation

1. [Database Design](./database-design.md)
2. [API Specification](./api-specification.md)
3. [Implementation Plan](./implementation-plan.md)
4. [Frontend Integration](./frontend-integration.md)
5. [Ecosystem Integration](./ecosystem-integration.md)
6. [Summary](./SUMMARY.md)

## 🚦 Development Status

**Current Phase**: Planning & Design
**Target Launch**: Q2 2024
**Priority**: HIGH
**Estimated Timeline**: 12 weeks

## 👥 Team Requirements

- 2 Backend Developers
- 1 Frontend Developer
- 1 DevOps Engineer
- 1 QA Engineer
- 1 Product Manager