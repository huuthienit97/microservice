# 🚀 Deployment Notes - Organization Enhancement

## ⚠️ **CRITICAL: PRISMA SCHEMA UPDATES REQUIRED**

Trước khi code có thể chạy được, bạn cần cập nhật Prisma schema và regenerate client.

---

## 📋 **STEP-BY-STEP DEPLOYMENT**

### **Step 1: Update Prisma Schema**
Thêm model `OrganizationRequest` vào `services/user-service/prisma/schema.prisma`:

```prisma
model OrganizationRequest {
  id                    String    @id @default(cuid())
  requesterId           String
  organizationData      Json
  businessType          String
  requestType           String    @default("new")
  status                String    @default("pending")
  
  // Approval workflow
  reviewerId            String?
  reviewNotes           String?
  reviewedAt            DateTime?
  
  // Supporting data
  documents             String[]
  verificationData      Json      @default("{}")
  businessJustification String
  expectedUsers         Int
  
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt
  
  // Relations
  requester             UserProfile @relation("RequestSubmitter", fields: [requesterId], references: [userId])
  reviewer              UserProfile? @relation("RequestReviewer", fields: [reviewerId], references: [userId])
  
  @@map("organization_requests")
}
```

### **Step 2: Update Organizations Model**
Thêm các field mới vào model `Organization`:

```prisma
model Organization {
  // Existing fields...
  id           String        @id @default(cuid())
  name         String
  slug         String        @unique
  description  String?
  logo         String?
  settings     Json          @default("{}")
  subscription String        @default("free")
  isActive     Boolean       @default(true)
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt
  deletedAt    DateTime?
  
  // New business fields
  businessType     String?
  industry         String?
  sizeCategory     String?
  establishedYear  Int?
  employeeCount    Int?
  annualRevenue    Decimal?
  website          String?
  phoneNumber      String?
  email            String?
  taxId            String?
  address          String?
  city             String?
  state            String?
  country          String?
  postalCode       String?
  timezone         String?     @default("UTC")
  businessHours    Json        @default("{}")
  parentOrgId      String?
  subsidiaries     String[]
  maxUsers         Int         @default(100)
  maxTeams         Int         @default(10)
  maxProjects      Int         @default(50)
  customFields     Json        @default("{}")
  
  // Relations
  roles        Role[]
  teams        Team[]
  userProfiles UserProfile[]
  userRoles    UserRole[]
  parentOrg    Organization? @relation("OrganizationHierarchy", fields: [parentOrgId], references: [id])
  childOrgs    Organization[] @relation("OrganizationHierarchy")

  @@map("organizations")
}
```

### **Step 3: Update UserProfile Relations**
Thêm relations cho organization requests:

```prisma
model UserProfile {
  // ... existing fields ...
  
  // New relations for organization requests
  submittedRequests  OrganizationRequest[] @relation("RequestSubmitter")
  reviewedRequests   OrganizationRequest[] @relation("RequestReviewer")
  
  // ... existing relations ...
}
```

### **Step 4: Run Database Migration**
```bash
cd services/user-service

# Generate migration
npx prisma migrate dev --name "add_organization_requests_and_enhanced_fields"

# Regenerate Prisma client
npx prisma generate
```

### **Step 5: Run Enhanced Schema SQL**
```bash
# Apply additional enhancements (indexes, views, etc.)
psql $DATABASE_URL < prisma/migrations/enhanced_organization_schema.sql
```

### **Step 6: Restart Services**
```bash
# Restart user service to pick up new Prisma client
pm2 restart user-service
# OR
npm run dev
```

---

## 🔍 **VERIFICATION STEPS**

### **Check Database Schema**
```sql
-- Verify organizations table has new fields
\d organizations

-- Verify organization_requests table exists
\d organization_requests

-- Check indexes
\di
```

### **Test Prisma Client**
```typescript
// Test in Node.js REPL
const { PrismaClient } = require('./prisma/generated/client');
const prisma = new PrismaClient();

// Should not throw error
await prisma.organizationRequest.findMany();
await prisma.organization.findMany();
```

### **Test API Endpoints**
```bash
# Test business types endpoint
curl http://localhost:7002/business-types

# Test organization request creation (with auth token)
curl -X POST http://localhost:7002/organization-requests \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"organizationData": {...}, "businessJustification": "..."}'
```

---

## ⚠️ **TROUBLESHOOTING**

### **Prisma Generate Errors**
```bash
# Clear Prisma cache
rm -rf node_modules/.prisma
rm -rf prisma/generated

# Reinstall and regenerate
npm install
npx prisma generate
```

### **Migration Errors**
```bash
# Reset database if needed (DEVELOPMENT ONLY!)
npx prisma migrate reset

# Apply migrations step by step
npx prisma migrate deploy
```

### **TypeScript Errors**
```bash
# Rebuild TypeScript
npm run build

# Check types
npm run type-check
```

---

## 📊 **POST-DEPLOYMENT VERIFICATION**

### **1. Database Verification**
- ✅ Organizations table has 30 fields total
- ✅ OrganizationRequests table exists with all fields
- ✅ Proper indexes are created
- ✅ Analytics views are functional

### **2. API Verification**  
- ✅ All 8 new API endpoints respond correctly
- ✅ Business types endpoint returns configuration
- ✅ Request submission creates database records
- ✅ Admin endpoints require proper permissions

### **3. Frontend Verification**
- ✅ Organization request form loads without errors
- ✅ Step-by-step validation works
- ✅ Business type templates display correctly
- ✅ Form submission reaches backend successfully

---

## 🎯 **SUCCESS CRITERIA**

### **✅ Ready for Production When:**
1. All Prisma models generate without errors
2. Database migration completes successfully
3. API endpoints return expected responses
4. Frontend form submits requests successfully
5. Admin can view and process requests
6. Organization creation works after approval

### **📈 Performance Expectations:**
- Form load time: < 2 seconds
- Request submission: < 1 second
- Admin dashboard load: < 3 seconds
- Database queries: < 100ms average

---

## 💡 **PRODUCTION DEPLOYMENT CHECKLIST**

### **Pre-Deployment**
- [ ] Backup production database
- [ ] Test migration on staging environment
- [ ] Verify all dependencies are installed
- [ ] Update environment variables if needed

### **Deployment**
- [ ] Apply database migration
- [ ] Deploy updated service code
- [ ] Restart services in correct order
- [ ] Verify health checks pass

### **Post-Deployment**
- [ ] Test critical user journeys
- [ ] Monitor error rates and performance
- [ ] Verify admin dashboard functionality
- [ ] Check notification systems work

---

## 🆘 **ROLLBACK PLAN**

### **If Issues Occur:**
```sql
-- Emergency rollback steps
1. Disable organization request routes
2. Revert to previous service version
3. Rollback database migration if needed
4. Process pending requests manually
5. Fix issues and re-deploy
```

### **Minimal Risk Deployment:**
```bash
# Deploy with feature flag off initially
ENABLE_ORGANIZATION_REQUESTS=false

# Test everything works
# Enable gradually
ENABLE_ORGANIZATION_REQUESTS=true
```

---

**🎯 Ready to transform your organization management system!**