# Setup Admin Account Script

Script này tạo tài khoản admin hoàn chỉnh trong hệ thống microservice.

## Cách sử dụng:

```bash
# Đảm bảo các services đang chạy:
npm run dev:auth    # Auth Service (Port 7001)
npm run dev:user    # User Service (Port 7002)

# Chạy script setup admin:
./scripts/setup-admin-account.sh
```

## Thông tin tài khoản admin:
- Email: hongochai10@icloud.com
- Password: Hai@2025
- Role: super_admin (Level 999)
- Quyền: Full system access
