# 🏢 Enhanced Organization Schema - Business Types Support

## 📋 **EXTENDED ORGANIZATION FIELDS**

### **Core Business Information (Bắt buộc)**
```sql
-- Existing fields (11 fields) - ✅ IMPLEMENTED
id              TEXT PRIMARY KEY,
name            TEXT NOT NULL,
slug            TEXT UNIQUE NOT NULL,
description     TEXT,
logo            TEXT,
settings        JSONB DEFAULT '{}',
subscription    TEXT DEFAULT 'free',
isActive        BOOLEAN DEFAULT true,
createdAt       TIMESTAMP DEFAULT NOW(),
updatedAt       TIMESTAMP,
deletedAt       TIMESTAMP,

-- New Business Classification Fields (19 fields) - 🆕 PROPOSED
businessType    TEXT,                    -- 'small_business', 'corporation', 'conglomerate', 'educational', 'nonprofit', 'government'
industry        TEXT,                    -- 'technology', 'healthcare', 'finance', 'education', 'manufacturing', etc.
sizeCategory    TEXT,                    -- 'startup', 'small', 'medium', 'large', 'enterprise'
establishedYear INTEGER,                 -- Năm thành lập
employeeCount   INTEGER,                 -- Số lượng nhân viên
annualRevenue   DECIMAL,                 -- Doanh thu hàng năm (optional)
website         TEXT,                    -- Website chính thức
phoneNumber     TEXT,                    -- Số điện thoại liên hệ
email           TEXT,                    -- Email chính thức
taxId           TEXT,                    -- Mã số thuế/Tax ID

-- Address Information
address         TEXT,                    -- Địa chỉ chi tiết
city            TEXT,                    -- Thành phố
state           TEXT,                    -- Tỉnh/Bang
country         TEXT,                    -- Quốc gia
postalCode      TEXT,                    -- Mã bưu chính

-- Business Operation
timezone        TEXT DEFAULT 'UTC',     -- Múi giờ hoạt động
businessHours   JSONB DEFAULT '{}',     -- Giờ làm việc {"monday": "9:00-17:00"}
parentOrgId     TEXT,                   -- ID của tổ chức mẹ (cho conglomerate)
subsidiaries    TEXT[],                 -- Danh sách công ty con

-- Business Limits & Configuration  
maxUsers        INTEGER DEFAULT 100,    -- Giới hạn user
maxTeams        INTEGER DEFAULT 10,     -- Giới hạn teams
maxProjects     INTEGER DEFAULT 50,     -- Giới hạn projects
customFields    JSONB DEFAULT '{}',     -- Trường tùy chỉnh theo business type
```

## 🏭 **BUSINESS TYPE SPECIFIC CONFIGURATIONS**

### **1. Small Business (Doanh nghiệp nhỏ)**
```typescript
interface SmallBusinessConfig {
  businessType: 'small_business';
  sizeCategory: 'startup' | 'small';
  employeeCount: 1-50;
  features: [
    'basic_user_management',
    'simple_team_structure', 
    'basic_reporting',
    'file_storage_5gb'
  ];
  maxUsers: 50;
  maxTeams: 5;
  subscription: 'free' | 'basic';
}
```

### **2. Corporation (Công ty lớn)**
```typescript
interface CorporationConfig {
  businessType: 'corporation';
  sizeCategory: 'large' | 'enterprise';
  employeeCount: 500-10000;
  features: [
    'advanced_user_management',
    'complex_team_hierarchy',
    'advanced_reporting',
    'custom_roles',
    'sso_integration',
    'file_storage_100gb'
  ];
  maxUsers: 1000;
  maxTeams: 50;
  subscription: 'premium' | 'enterprise';
}
```

### **3. Conglomerate (Tập đoàn)**
```typescript
interface ConglomerateConfig {
  businessType: 'conglomerate';
  sizeCategory: 'enterprise';
  employeeCount: 10000+;
  features: [
    'multi_organization_management',
    'subsidiary_management',
    'consolidated_reporting',
    'enterprise_sso',
    'unlimited_storage',
    'white_label'
  ];
  maxUsers: 'unlimited';
  maxTeams: 'unlimited';
  subscription: 'enterprise' | 'custom';
  subsidiaries: ['subsidiary_org_id_1', 'subsidiary_org_id_2'];
}
```

### **4. Educational Institution (Trường học)**
```typescript
interface EducationalConfig {
  businessType: 'educational';
  sizeCategory: 'medium' | 'large';
  specialFields: {
    institutionType: 'primary' | 'secondary' | 'university' | 'vocational';
    studentCount: number;
    facultyCount: number;
    academicYear: string;
    accreditation: string[];
  };
  features: [
    'student_management',
    'faculty_management',
    'course_management',
    'grade_tracking',
    'parent_portal',
    'library_system'
  ];
  maxUsers: 5000; // students + faculty + staff
  subscription: 'educational_discount';
}
```

### **5. Non-Profit Organization**
```typescript
interface NonProfitConfig {
  businessType: 'nonprofit';
  specialFields: {
    missionStatement: string;
    donorManagement: boolean;
    volunteerPrograms: boolean;
    grantTracking: boolean;
    taxExemptStatus: string;
  };
  features: [
    'donor_management',
    'volunteer_coordination',
    'grant_tracking',
    'fundraising_tools',
    'impact_reporting'
  ];
  subscription: 'nonprofit_free' | 'nonprofit_premium';
}
```

## 🔄 **ORGANIZATION APPROVAL WORKFLOW**

### **Phase 1: Organization Request System**

#### **1.1 Organization Request Model**
```sql
CREATE TABLE organization_requests (
    id              TEXT PRIMARY KEY DEFAULT cuid(),
    requesterId     TEXT NOT NULL,              -- User ID của người request
    organizationData JSONB NOT NULL,           -- Data tổ chức đề xuất
    businessType    TEXT NOT NULL,             -- Loại hình kinh doanh
    requestType     TEXT DEFAULT 'new',        -- 'new', 'update', 'transfer'
    status          TEXT DEFAULT 'pending',    -- 'pending', 'approved', 'rejected', 'needs_info'
    
    -- Approval workflow
    reviewerId      TEXT,                      -- Super Admin reviewer
    reviewNotes     TEXT,                      -- Ghi chú của reviewer
    reviewedAt      TIMESTAMP,                 -- Thời gian review
    
    -- Supporting documents
    documents       TEXT[],                    -- URLs đến documents
    verificationData JSONB DEFAULT '{}',       -- Tax ID, business license verification
    
    -- Business justification
    businessJustification TEXT NOT NULL,      -- Lý do tạo organization
    expectedUsers   INTEGER,                   -- Số user dự kiến
    
    createdAt       TIMESTAMP DEFAULT NOW(),
    updatedAt       TIMESTAMP DEFAULT NOW(),
    
    FOREIGN KEY (requesterId) REFERENCES user_profiles(userId),
    FOREIGN KEY (reviewerId) REFERENCES user_profiles(userId)
);
```

#### **1.2 Request Workflow APIs**
```typescript
// Organization Request APIs
POST   /organizations/request              // Tạo request mới
GET    /organizations/requests             // List requests (requester)
GET    /organizations/requests/:id         // Get request details
PUT    /organizations/requests/:id         // Update request (if pending)
DELETE /organizations/requests/:id         // Cancel request

// Admin Review APIs  
GET    /admin/organization-requests        // List all pending requests
GET    /admin/organization-requests/:id    // Get request details
PUT    /admin/organization-requests/:id/approve    // Approve request
PUT    /admin/organization-requests/:id/reject     // Reject request
PUT    /admin/organization-requests/:id/request-info // Request more info
```

### **Phase 2: Multi-Step Approval Process**

#### **2.1 Request Creation Flow**
```typescript
// Step 1: Organization Admin tạo request
const createOrganizationRequest = async (requestData: {
  organizationData: {
    name: string;
    slug: string;
    description: string;
    businessType: BusinessType;
    industry: string;
    sizeCategory: string;
    employeeCount: number;
    website?: string;
    // ... other fields
  };
  businessJustification: string;
  expectedUsers: number;
  documents?: string[]; // Business license, tax documents
}) => {
  // Validation
  if (!requestData.businessJustification) {
    throw new Error('Business justification is required');
  }
  
  // Create request with pending status
  const request = await prisma.organizationRequest.create({
    data: {
      requesterId: userId,
      organizationData: requestData.organizationData,
      businessType: requestData.organizationData.businessType,
      businessJustification: requestData.businessJustification,
      expectedUsers: requestData.expectedUsers,
      documents: requestData.documents || [],
      status: 'pending'
    }
  });
  
  // Send notification to Super Admins
  await notifyAdminsOfNewRequest(request.id);
  
  return request;
};
```

#### **2.2 Admin Review Process**
```typescript
// Super Admin approval flow
const reviewOrganizationRequest = async (requestId: string, decision: {
  action: 'approve' | 'reject' | 'request_info';
  reviewNotes?: string;
  requestedInfo?: string[];
}) => {
  const request = await prisma.organizationRequest.findUnique({
    where: { id: requestId },
    include: { requester: true }
  });
  
  switch (decision.action) {
    case 'approve':
      // Create organization from request data
      const organization = await createOrganizationFromRequest(request);
      
      // Assign requester as Organization Admin
      await assignOrganizationOwner(organization.id, request.requesterId);
      
      // Update request status
      await prisma.organizationRequest.update({
        where: { id: requestId },
        data: {
          status: 'approved',
          reviewerId: currentUserId,
          reviewNotes: decision.reviewNotes,
          reviewedAt: new Date()
        }
      });
      
      // Send approval notification
      await notifyRequesterOfApproval(request.requesterId, organization);
      break;
      
    case 'reject':
      await prisma.organizationRequest.update({
        where: { id: requestId },
        data: {
          status: 'rejected',
          reviewerId: currentUserId,
          reviewNotes: decision.reviewNotes,
          reviewedAt: new Date()
        }
      });
      
      await notifyRequesterOfRejection(request.requesterId, decision.reviewNotes);
      break;
      
    case 'request_info':
      await prisma.organizationRequest.update({
        where: { id: requestId },
        data: {
          status: 'needs_info',
          reviewerId: currentUserId,
          reviewNotes: decision.reviewNotes
        }
      });
      
      await notifyRequesterForMoreInfo(request.requesterId, decision.requestedInfo);
      break;
  }
};
```

## 🎨 **FRONTEND USER EXPERIENCE**

### **3.1 Organization Request Form**
```typescript
// Multi-step organization request form
const OrganizationRequestForm = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<OrganizationRequestData>({});
  
  const steps = [
    { title: 'Basic Information', component: BasicInfoForm },
    { title: 'Business Details', component: BusinessDetailsForm },
    { title: 'Contact Information', component: ContactInfoForm },
    { title: 'Configuration', component: ConfigurationForm },
    { title: 'Justification', component: JustificationForm },
    { title: 'Review & Submit', component: ReviewForm }
  ];
  
  return (
    <div className="max-w-4xl mx-auto">
      <StepIndicator currentStep={step} totalSteps={steps.length} />
      <FormProvider value={{ formData, setFormData }}>
        {steps[step - 1].component}
      </FormProvider>
      <NavigationButtons onNext={() => setStep(step + 1)} onBack={() => setStep(step - 1)} />
    </div>
  );
};
```

### **3.2 Admin Review Dashboard**
```typescript
const AdminReviewDashboard = () => {
  const { requests } = useOrganizationRequests();
  
  return (
    <div className="space-y-6">
      <RequestFilters />
      <RequestsList requests={requests} />
      <RequestModal onApprove={handleApproval} onReject={handleRejection} />
    </div>
  );
};
```

## 📊 **BUSINESS TYPE TEMPLATES**

### **4.1 Pre-configured Templates**
```typescript
const BUSINESS_TEMPLATES = {
  small_business: {
    maxUsers: 50,
    maxTeams: 5,
    features: ['basic_user_management', 'file_storage_5gb'],
    subscription: 'basic'
  },
  corporation: {
    maxUsers: 1000,
    maxTeams: 50,
    features: ['advanced_user_management', 'sso_integration'],
    subscription: 'premium'
  },
  educational: {
    maxUsers: 5000,
    maxTeams: 100,
    features: ['student_management', 'parent_portal'],
    subscription: 'educational'
  }
  // ... more templates
};
```

## 🚀 **IMPLEMENTATION PHASES**

### **Phase 1: Schema Extension (Week 1-2)**
- Extend Organization model với 19 trường mới
- Database migration scripts
- Update API endpoints

### **Phase 2: Request System (Week 3-4)**  
- Organization Request model
- Request APIs
- Basic workflow implementation

### **Phase 3: Frontend Integration (Week 5-6)**
- Multi-step request form
- Admin review dashboard
- Notification system

### **Phase 4: Business Logic (Week 7-8)**
- Business type specific configurations
- Template system
- Advanced validation

## 📈 **EXPECTED BENEFITS**

### **For Organizations:**
- ✅ **Tailored Experience**: Features phù hợp với business type
- ✅ **Proper Scaling**: Limits và configurations appropriate
- ✅ **Professional Process**: Structured approval workflow
- ✅ **Compliance Ready**: Tax ID, business verification

### **For Admins:**
- ✅ **Quality Control**: Review process ensures legitimate organizations
- ✅ **Business Intelligence**: Rich organization data for analytics
- ✅ **Automated Templates**: Pre-configured settings per business type
- ✅ **Audit Trail**: Complete request và approval history

### **For System:**
- ✅ **Better Resource Management**: Appropriate limits per organization type
- ✅ **Revenue Optimization**: Business-appropriate subscription tiers
- ✅ **Compliance Support**: Document management và verification
- ✅ **Scalable Architecture**: Support for all business sizes

---

**Total Enhancement**: 19 new fields, 8 new APIs, 4 business templates, complete approval workflow