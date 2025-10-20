# Archived Documentation

## Tổng quan

Thư mục này chứa documentation cho các services đang trong giai đoạn **planning** và **chưa được implement**. Các docs này được archive để tham khảo trong tương lai.

## Archived Services

### 1. News Feed Service (Planning Only)

**Original Location**: `docs/12-news-feed-service/`

**Status**: 📋 Planning Phase - Chưa có implementation

**Purpose**: Social media platform với feed system

**Documentation**:
- [README.md](news-feed-service/README.md) - Overview
- [SUMMARY.md](news-feed-service/SUMMARY.md) - Executive summary
- [api-specification.md](news-feed-service/api-specification.md) - 80+ planned APIs
- [database-design.md](news-feed-service/database-design.md) - 15 planned tables
- [frontend-integration.md](news-feed-service/frontend-integration.md) - UI components
- [ecosystem-integration.md](news-feed-service/ecosystem-integration.md) - Service integration
- [implementation-plan.md](news-feed-service/implementation-plan.md) - 12-week roadmap

**Planned Features**:
- Posts với media support
- Follow/follower system
- Hashtags và mentions
- Trending topics
- Real-time updates via WebSocket
- Notifications
- User blocking/muting

**Estimated Implementation**: 12 weeks

---

### 2. Farm Service (Planning Only)

**Original Location**: `docs/13-farm-service/`

**Status**: 📋 Planning Phase - Chưa có implementation

**Purpose**: Digital agriculture game platform

**Documentation**:
- [README.md](farm-service/README.md) - Overview
- [SUMMARY.md](farm-service/SUMMARY.md) - Executive summary
- [vietnam-regions-analysis.md](farm-service/vietnam-regions-analysis.md) - Vietnam geographic data
- [database-design.md](farm-service/database-design.md) - 25+ planned tables
- [api-specification.md](farm-service/api-specification.md) - 80+ planned APIs
- [game-mechanics.md](farm-service/game-mechanics.md) - Game rules
- [economic-model.md](farm-service/economic-model.md) - Pricing & profits
- [integration-guide.md](farm-service/integration-guide.md) - Service integration
- [blockchain-strategy.md](farm-service/blockchain-strategy.md) - NFT integration
- [bigdata-analytics.md](farm-service/bigdata-analytics.md) - Analytics & ML
- [implementation-plan.md](farm-service/implementation-plan.md) - 16-week roadmap

**Planned Features**:
- Land rental system
- Crop và livestock management
- Vietnam 63 provinces support
- Market pricing system
- Weather integration
- NFT land ownership
- Big data analytics
- Machine learning predictions

**Estimated Implementation**: 16 weeks

---

## Why Archived?

These services were thoroughly planned but **not yet implemented** because:

1. **Priority Focus**: Core services (Auth, User, Storage, Blog, etc.) implemented first
2. **Resource Allocation**: Team focused on essential features
3. **Market Validation**: Validating core features before expansion
4. **Technical Complexity**: Require stable foundation first

## Future Plans

### News Feed Service

**May implement when**:
- Core services stable trong production
- User base reaches critical mass (10,000+ users)
- Social features become priority
- Team expands với dedicated social media developers

**Estimated Timeline**: Q3-Q4 2024

### Farm Service

**May implement when**:
- Gamification features proven successful
- NFT marketplace established
- Blockchain integration mature
- Market research validates demand

**Estimated Timeline**: Q4 2024 - Q1 2025

## Using Archived Docs

### Reference Material

Archived docs are valuable for:
- **API design patterns**: Learn from planning
- **Database schema ideas**: Reusable concepts
- **Integration patterns**: Service communication examples
- **Business logic**: Game mechanics, algorithms

### Reactivation Process

If/when implementing these services:

1. **Review Planning Docs**: Read all documentation
2. **Update for Current Architecture**: Align với current patterns
3. **Create Implementation Branch**: Start fresh implementation
4. **Update Documentation**: Move from 99-archived/ to active docs
5. **Follow Standard Process**: Same as current services

## Documentation Maintenance

### Archive Guidelines

**Docs should be archived when**:
- Service is planned but not implemented
- Implementation timeline > 6 months
- No active development
- Resources not allocated

**Docs should be reactivated when**:
- Implementation starts
- Team assigned
- Timeline confirmed
- Budget approved

## Related Documentation

### Active Services
- [Service Documentation](../02-services/README.md) - All production services
- [Architecture Overview](../01-architecture/architecture-overview.md) - System design

### Implementation Guides
- [Implementation Guide](../04-implementation/README.md) - How to build services
- [Deployment Guide](../05-deployment/README.md) - Production deployment

---

> **📌 Note**: Archived docs represent high-quality planning work và may be implemented trong future phases.
>
> **🎯 Focus**: Current priority là maintain và enhance 9 production services.

