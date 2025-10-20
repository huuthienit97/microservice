# 📝 Blog Service

Enterprise-grade CMS microservice with RBAC, analytics, and media management.

## 🚀 Features

- ✅ **4-Level RBAC System**: Super Admin, Org Admin, Content Manager, Member
- ✅ **Rich Content Management**: Blog creation, editing, publishing workflow
- ✅ **Media Integration**: Seamless integration with Storage Service
- ✅ **Real-time Analytics**: View tracking, engagement metrics, performance insights
- ✅ **SEO Optimization**: Meta tags, structured data, sitemap generation
- ✅ **Comment System**: Moderated comments with threading support
- ✅ **Full-text Search**: PostgreSQL-powered search with auto-suggestions
- ✅ **Categorization**: Hierarchical categories and flexible tagging
- ✅ **Content Scheduling**: Schedule blog posts for future publication
- ✅ **Version Control**: Blog revision history and draft management

## 🏗️ Architecture

```
Blog Service (Port 7004)
├── 🗄️ Database: PostgreSQL (NeonDB)
├── 🔐 Auth: JWT integration with Auth Service
├── 👥 RBAC: User Service integration
├── 📁 Media: Storage Service integration
└── 📊 Analytics: Real-time tracking system
```

## 🛠️ Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT tokens
- **Documentation**: Swagger/OpenAPI 3.0
- **Testing**: Jest with supertest
- **Language**: TypeScript

## 📦 Installation

### Prerequisites

- Node.js 18+
- PostgreSQL database (NeonDB recommended)
- Redis (optional, for caching)

### Setup

```bash
# Navigate to blog service
cd services/blog-service

# Install dependencies
npm install

# Setup environment variables
cp env.example .env
# Edit .env with your configuration

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed initial data
npm run db:seed

# Start development server
npm run dev
```

## 🔧 Configuration

### Environment Variables

```env
# Server Configuration
NODE_ENV=development
PORT=7004

# Database
DATABASE_URL=postgresql://username:password@host:5432/blog_service

# Service Integration
AUTH_SERVICE_URL=http://localhost:7001
USER_SERVICE_URL=http://localhost:7002
STORAGE_SERVICE_URL=http://localhost:7003

# Security
JWT_SECRET=your-jwt-secret-key

# Features
ENABLE_COMMENTS=true
ENABLE_ANALYTICS=true
ENABLE_SEO_TOOLS=true
```

## 🗄️ Database Schema

### Core Tables

- **blogs**: Main blog content with SEO metadata
- **categories**: Hierarchical content organization
- **tags**: Flexible content tagging
- **blog_media**: Media file references (Storage Service)
- **blog_comments**: Comment system with moderation
- **blog_analytics**: Performance metrics and tracking
- **blog_settings**: System configuration

### Key Features

- **Full-text search**: PostgreSQL tsvector indexes
- **Performance indexes**: Optimized query performance
- **Audit trails**: Created/updated timestamps
- **Soft deletes**: Safe content removal

## 🔐 RBAC Permissions

| Permission Level | Role | Capabilities |
|-----------------|------|-------------|
| **100** | Super Admin | Global blog management, system settings |
| **85** | Org Admin | Organization blogs, content manager assignment |
| **60** | Content Manager | Create/edit content, media upload |
| **20** | Member | Read public content, comments |

## 📚 API Documentation

### Swagger UI
- **Development**: http://localhost:7004/api-docs
- **Interactive documentation** with request/response examples
- **Authentication testing** with JWT tokens

### Key Endpoints

#### Public APIs (No Auth)
```
GET    /api/blogs/public           # List public blogs
GET    /api/blogs/public/:slug     # Single blog by slug
POST   /api/blogs/public/:id/like  # Like/unlike blog
```

#### Content Management (Auth Required)
```
GET    /api/blogs/my              # User's blogs
POST   /api/blogs                 # Create blog
PATCH  /api/blogs/:id             # Update blog
POST   /api/blogs/:id/submit      # Submit for approval
POST   /api/blogs/:id/media       # Add media
```

#### Categories & Tags
```
GET    /api/categories            # List categories
POST   /api/categories            # Create category
GET    /api/tags                  # List/search tags
POST   /api/tags                  # Create tag
```

#### Analytics & Search
```
GET    /api/analytics/blogs/:id   # Blog analytics
GET    /api/analytics/dashboard   # Dashboard metrics
GET    /api/search?q=query        # Full-text search
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test -- blog.service.test.ts
```

### Test Structure
- **Unit tests**: Service and utility functions
- **Integration tests**: API endpoints with database
- **E2E tests**: Complete user workflows

## 🚢 Deployment

### Docker Support
```dockerfile
# Build image
docker build -t blog-service .

# Run container
docker run -p 7004:7004 blog-service
```

### Production Checklist
- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] SSL certificates installed
- [ ] Monitoring and logging setup
- [ ] Backup strategy implemented

## 📊 Monitoring & Analytics

### Health Checks
- **Endpoint**: `GET /health`
- **Database connectivity**: Connection pool status
- **Service dependencies**: Auth, User, Storage services
- **Memory and CPU usage**: Resource monitoring

### Performance Metrics
- **Response times**: < 200ms for blog listing
- **Database queries**: < 50ms average
- **Memory usage**: < 512MB
- **Error rates**: < 0.1%

### Analytics Features
- **Real-time tracking**: Views, likes, comments
- **Performance insights**: Reading time, bounce rate
- **Traffic sources**: Direct, social, search, referral
- **Geographic data**: Country and city statistics

## 🔄 Service Integration

### Auth Service (Port 7001)
- JWT token validation
- User authentication status
- Session management

### User Service (Port 7002)
- RBAC permission checking
- User profile information
- Organization management

### Storage Service (Port 7003)
- Media file uploads
- CDN URL generation
- File metadata management

## 🛡️ Security

### Authentication
- JWT token validation
- Secure HTTP headers (Helmet.js)
- CORS configuration

### Input Validation
- Joi schema validation
- SQL injection prevention
- XSS protection with content sanitization

### Rate Limiting
- IP-based rate limiting
- Role-based request limits
- API abuse prevention

## 🎯 Performance Optimization

### Database
- **Composite indexes** for common queries
- **Connection pooling** for efficiency
- **Query optimization** with Prisma
- **Pagination** for large datasets

### Caching
- **Redis integration** for frequently accessed data
- **CDN integration** for media files
- **Response caching** for public endpoints

### API Performance
- **Compression** middleware
- **Request timeout** handling
- **Memory usage** optimization
- **Background job** processing

## 🔧 Development

### Code Structure
```
src/
├── config/          # Configuration files
├── controllers/     # HTTP request handlers
├── middleware/      # Express middleware
├── routes/          # API route definitions
├── services/        # Business logic
├── repositories/    # Data access layer
├── utils/           # Helper functions
├── types/           # TypeScript definitions
└── validators/      # Input validation schemas
```

### Code Quality
- **ESLint** and **Prettier** for consistent formatting
- **TypeScript** for type safety
- **Husky** for pre-commit hooks
- **Jest** for comprehensive testing

### Development Commands
```bash
# Development
npm run dev          # Start with nodemon
npm run build        # Build for production
npm run start        # Start production server

# Database
npm run db:generate  # Generate Prisma client
npm run db:migrate   # Run migrations
npm run db:seed      # Seed sample data
npm run db:studio    # Prisma Studio GUI

# Code Quality
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint issues
```

## 📈 Roadmap

### Phase 1 (Current)
- ✅ Core blog management
- ✅ RBAC integration
- ✅ Basic analytics
- ✅ Media integration

### Phase 2 (Next)
- 🔄 Advanced SEO tools
- 🔄 Email notifications
- 🔄 Social media integration
- 🔄 Advanced analytics dashboard

### Phase 3 (Future)
- 📋 Multi-language support
- 📋 AI content suggestions
- 📋 Advanced workflow management
- 📋 Mobile app API

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Documentation
- [API Documentation](http://localhost:7004/api-docs)
- [Database Schema](./docs/database-schema.md)
- [Deployment Guide](./docs/deployment.md)

### Getting Help
- 📧 Email: blog-service@yourdomain.com
- 💬 Slack: #blog-service-support
- 🐛 Issues: GitHub Issues

---

**Built with ❤️ by the Blog Service Team**