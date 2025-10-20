# 🏗️ Architecture Documentation
## Tài liệu Kiến trúc Microservice

### 📁 Thư mục này chứa

#### 📄 [architecture-overview.md](./architecture-overview.md)
**Tổng quan kiến trúc microservice tổng thể**

- Kiến trúc microservice pattern
- Các service chính: Auth, User, Order  
- Database strategy & sharding
- Scalability patterns
- Performance targets (99.9% uptime, <200ms)
- Monitoring & observability
- Security implementation
- Deployment strategy

### 🎯 Mục đích

Cung cấp cái nhìn tổng quan về:
- **Kiến trúc tổng thể** của hệ thống microservice
- **Các thành phần chính** và mối quan hệ giữa chúng
- **Chiến lược scaling** cho 10+ triệu users
- **Patterns & best practices** được áp dụng

### 🔗 Liên kết với các phần khác

- **Services**: [../02-services/](../02-services/) - Chi tiết từng service
- **RBAC**: [../03-rbac/](../03-rbac/) - Hệ thống phân quyền
- **Implementation**: [../04-implementation/](../04-implementation/) - Code thực tế
- **Deployment**: [../05-deployment/](../05-deployment/) - Triển khai & vận hành

### 📚 Thứ tự đọc được khuyến nghị

1. **Bắt đầu với** `architecture-overview.md` để hiểu tổng thể
2. **Tiếp theo** đọc service design trong `02-services`
3. **Sau đó** tìm hiểu RBAC system trong `03-rbac`
4. **Cuối cùng** xem implementation trong `04-implementation` 