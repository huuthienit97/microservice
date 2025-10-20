# 👑 Admin Accounts - Test Credentials

**Created**: 2025-10-20  
**Database**: NeonDB (ap-southeast-1)  
**Total Admin Accounts**: 2

---

## 🔑 **Active Admin Accounts**

### **Account 1: Original Admin**

```yaml
Email: hongochai10@icloud.com
Password: Hai@2025
Username: hongochai10
Name: Admin User
Status: ✅ Active
Roles: [] (to be assigned)
Permissions: [] (to be assigned)
```

**Created**: 2025-10-20 05:36:48 UTC  
**User ID**: `cmgypdpy60000se826yamfumb`

---

### **Account 2: Developer Admin**

```yaml
Email: huuthienit2018@gmail.com
Password: Thien@2025
Username: huuthienit2018
Name: Thien Admin
Status: ✅ Active
Roles: [] (to be assigned)
Permissions: [] (to be assigned)
```

**Created**: 2025-10-20 05:37:42 UTC  
**User ID**: `cmgypevsv0007se82pvobvfu0`

---

## 🌐 **Login Access**

### **Frontend:**
```
URL: http://localhost:3001
```

**Login với bất kỳ account nào:**

**Option 1:**
- Email: `hongochai10@icloud.com`
- Password: `Hai@2025`

**Option 2:**
- Email: `huuthienit2018@gmail.com`
- Password: `Thien@2025`

---

## 🧪 **API Testing**

### **Test Login (Account 1):**
```bash
curl -X POST http://localhost:7001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "hongochai10@icloud.com",
    "password": "Hai@2025"
  }' | jq
```

### **Test Login (Account 2):**
```bash
curl -X POST http://localhost:7001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "huuthienit2018@gmail.com",
    "password": "Thien@2025"
  }' | jq
```

---

## 🎯 **User Profiles**

Cả 2 accounts đều có:
- ✅ **User profile** trong User Service
- ✅ **JWT tokens** (access + refresh)
- ⏳ **Roles**: Chưa có (cần assign)
- ⏳ **Permissions**: Chưa có (cần assign)

---

## 🔧 **Assign Admin Role** (To Do)

Để có full admin permissions, cần assign role:

```bash
# Get token first
TOKEN=$(curl -s -X POST http://localhost:7001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"hongochai10@icloud.com","password":"Hai@2025"}' | jq -r '.data.tokens.accessToken')

# Assign super_admin role
curl -X POST http://localhost:7002/api/admin/users/cmgypdpy60000se826yamfumb/roles \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "roleId": "super_admin"
  }'
```

**Note**: Cần tạo roles trong database trước. Hoặc dùng setup script:

```bash
cd /Volumes/Code/microservice/microservice-project
node test/setup-super-admin.js
```

---

## 📊 **Services Status**

All services running và accepting logins:

| Service | Port | Status | Login Works |
|---------|------|--------|-------------|
| Auth Service | 7001 | ✅ RUNNING | ✅ YES |
| User Service | 7002 | ✅ RUNNING | ✅ YES |
| Storage Service | 7003 | ✅ RUNNING | ✅ YES |
| Blog Service | 7004 | ✅ RUNNING | ✅ YES |
| Frontend | 3001 | ✅ RUNNING | ✅ YES |

---

## 🎊 **Summary**

```
✅ Admin Account 1: hongochai10@icloud.com  - READY
✅ Admin Account 2: huuthienit2018@gmail.com - READY
✅ Both accounts can login successfully
✅ JWT tokens generated for both
✅ User profiles created in database
```

---

## 🚀 **Next Steps**

### 1. **Login to Frontend**
```
URL: http://localhost:3001
Use either account above
```

### 2. **Assign Admin Roles** (Optional)
```bash
# Run setup script to create super admin
node test/setup-super-admin.js
```

### 3. **Start Developing!**
- ✅ All services running
- ✅ Admin accounts ready
- ✅ Database connected
- ✅ Frontend accessible

---

**BÂY GIỜ BẠN CÓ THỂ LOGIN VÀO http://localhost:3001!** 🎉

**Dùng account nào cũng được:**
- hongochai10@icloud.com / Hai@2025 ✅
- huuthienit2018@gmail.com / Thien@2025 ✅

