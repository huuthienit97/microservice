# Client Application Documentation

## Tổng quan

**NextJS Client** là ứng dụng frontend của hệ thống microservice, được xây dựng với Next.js 14, TypeScript, Tailwind CSS và hỗ trợ đa ngôn ngữ (i18n).

### Thông tin cơ bản

- **Port**: 3001
- **Framework**: Next.js 14 (App Router)
- **Status**: ✅ Production Ready
- **Version**: 0.1.0
- **Languages**: English, Vietnamese
- **Styling**: Tailwind CSS + Custom components

## Tech Stack

### Frontend Framework
- **Next.js 14**: React framework với App Router
- **React 18**: UI library
- **TypeScript**: Type-safe development
- **next-intl**: Internationalization

### Styling & UI
- **Tailwind CSS**: Utility-first CSS
- **Headless UI**: Accessible components
- **Heroicons**: Icon library
- **Lucide React**: Additional icons
- **CKEditor**: Rich text editor

### State Management
- **React Context**: AuthContext
- **React Hooks**: Custom hooks
- **Axios**: HTTP client

### Form Handling
- **@tailwindcss/forms**: Form styling
- **Custom validation**: Client-side validation

## Application Structure

### Directory Structure

```
client/
├── public/                      # Static assets
│   ├── images/
│   ├── icons/
│   └── favicon.ico
├── src/
│   ├── app/                     # Next.js App Router
│   │   ├── [locale]/            # Localized routes
│   │   │   ├── admin/           # Admin panel
│   │   │   ├── auth/            # Authentication pages
│   │   │   ├── blog/            # Blog pages
│   │   │   ├── dashboard/       # User dashboard
│   │   │   ├── nft-challenge/   # NFT challenges
│   │   │   ├── profile/         # User profile
│   │   │   ├── settings/        # User settings
│   │   │   └── shared/          # Public share pages
│   │   ├── layout.tsx           # Root layout
│   │   ├── page.tsx             # Homepage
│   │   └── globals.css          # Global styles
│   ├── components/              # Reusable components
│   │   ├── admin/               # Admin components
│   │   ├── auth/                # Auth components
│   │   ├── blog/                # Blog components
│   │   ├── challenge/           # Challenge components
│   │   ├── nft/                 # NFT components
│   │   ├── organization/        # Organization components
│   │   ├── profile/             # Profile components
│   │   ├── storage/             # Storage components
│   │   └── ui/                  # Base UI components
│   ├── contexts/                # React contexts
│   │   ├── AuthContext.tsx      # Authentication state
│   │   ├── ThemeContext.tsx     # Theme management
│   │   └── ToastContext.tsx     # Toast notifications
│   ├── hooks/                   # Custom hooks
│   │   └── useAuth.ts           # Auth hook
│   ├── i18n/                    # Internationalization
│   │   ├── config.ts            # i18n config
│   │   └── middleware.ts        # i18n middleware
│   ├── lib/                     # Utilities
│   │   ├── api.ts               # API client
│   │   ├── axios.ts             # Axios config
│   │   ├── cn.ts                # Class name utility
│   │   └── utils.ts             # General utilities
│   ├── messages/                # Translation files
│   │   ├── en.json              # English
│   │   └── vi.json              # Vietnamese
│   ├── types/                   # TypeScript types
│   │   ├── api.types.ts         # API types
│   │   └── component.types.ts   # Component types
│   └── middleware.ts            # Next.js middleware
├── tailwind.config.js           # Tailwind config
├── next.config.js               # Next.js config
├── tsconfig.json                # TypeScript config
└── package.json                 # Dependencies
```

## Core Features

### 1. Authentication System

#### Login & Registration
- **Email/Password**: Traditional auth
- **Google OAuth**: Social login
- **JWT Tokens**: Secure authentication
- **Token Refresh**: Automatic token refresh
- **Protected Routes**: Route guarding

#### Auth Flow
```
1. User visits /auth/login
2. Submit credentials
3. POST /api/auth/login → Auth Service
4. Receive JWT tokens
5. Store in localStorage
6. Redirect to dashboard
7. Auto-refresh on expiry
```

### 2. Multi-language Support (i18n)

#### Supported Languages
- **English** (en)
- **Vietnamese** (vi)

#### Language Switching
```typescript
import { useTranslations } from 'next-intl';

const t = useTranslations('HomePage');
return <h1>{t('title')}</h1>;
```

#### Translation Files
```json
// messages/en.json
{
  "HomePage": {
    "title": "Welcome to NFT Platform",
    "description": "Create, trade, and collect NFTs"
  }
}

// messages/vi.json
{
  "HomePage": {
    "title": "Chào mừng đến NFT Platform",
    "description": "Tạo, giao dịch và sưu tầm NFT"
  }
}
```

### 3. Dashboard System

#### User Dashboard
- **Profile Overview**: User stats
- **Recent Activity**: Latest actions
- **Storage Usage**: Quota display
- **Points Balance**: P-Points overview
- **Wallet Balance**: Financial overview

#### Admin Dashboard
- **System Metrics**: Real-time stats
- **User Management**: CRUD operations
- **Organization Management**: Org requests
- **Role Management**: RBAC configuration
- **Storage Management**: File overview
- **Blog Management**: Content moderation
- **Challenge Management**: Contest oversight

### 4. Page Structure

#### Public Pages
- **/** - Homepage
- **/auth/login** - Login page
- **/auth/register** - Registration page
- **/blog** - Blog listing
- **/blog/[id]** - Blog detail
- **/nft-challenge** - Challenge listing
- **/nft-challenge/[id]** - Challenge detail
- **/shared/[shareToken]** - Public file sharing

#### Protected Pages (Auth Required)
- **/dashboard** - User dashboard
- **/dashboard/storage** - Storage management
- **/profile** - User profile
- **/settings** - User settings
- **/blog/create** - Create blog
- **/blog/[id]/edit** - Edit blog

#### Admin Pages (Admin Only)
- **/admin/dashboard** - Admin overview
- **/admin/users** - User management
- **/admin/organizations** - Organization management
- **/admin/organization-requests** - Request review
- **/admin/roles** - Role management
- **/admin/storage** - Storage admin
- **/admin/blogs** - Blog moderation
- **/admin/blogs/create** - Create blog (admin)
- **/admin/blogs/[id]/edit** - Edit blog (admin)
- **/admin/challenges** - Challenge management
- **/admin/challenges/create** - Create challenge
- **/admin/challenges/[id]/edit** - Edit challenge
- **/admin/challenges/[id]/registration-requests** - Review participants

## Components Library

### UI Components (`/components/ui`)

```typescript
// Button.tsx - Reusable button
<Button variant="primary" size="md" onClick={...}>
  Click me
</Button>

// Card.tsx - Card container
<Card>
  <CardHeader>Title</CardHeader>
  <CardContent>Content</CardContent>
</Card>

// Navigation.tsx - Main navigation
// LanguageSwitcher.tsx - Language toggle
// ThemeSwitcher.tsx - Theme toggle
// Notification.tsx - Toast notifications
```

### Auth Components (`/components/auth`)

```typescript
// LoginForm.tsx - Login form
// RegisterForm.tsx - Registration form
// GoogleSignInButton.tsx - Google OAuth button
// ProtectedRoute.tsx - Route protection HOC
```

### Storage Components (`/components/storage`)

```typescript
// FileUploadZone.tsx - Drag & drop upload
// FileGrid.tsx - File grid display
// FolderTree.tsx - Folder hierarchy
// ShareModal.tsx - File sharing modal
// MediaViewer.tsx - File preview
// StorageQuota.tsx - Quota display
// StorageAnalytics.tsx - Usage analytics
// FileVersioning.tsx - Version history
// BulkActions.tsx - Bulk operations
// AdvancedSearch.tsx - File search
// DuplicateManager.tsx - Duplicate detection
```

### Blog Components (`/components/blog`)

```typescript
// BlogList.tsx - Blog listing
// BlogDetail.tsx - Blog display
// CreateBlogForm.tsx - Blog editor
// CKEditorIntegration.tsx - Rich text editor
// FeaturedImagePicker.tsx - Image picker
// BlogMediaManager.tsx - Media management
```

### Challenge Components (`/components/challenge`)

```typescript
// JoinChallengeForm.tsx - Registration form
// SubmissionForm.tsx - Submission upload
// SubmissionGallery.tsx - Submission display
// PaymentModal.tsx - Entry fee payment
// PaymentStatus.tsx - Payment tracking
// ImageUpload.tsx - Image upload widget
```

### NFT Components (`/components/nft`)

```typescript
// NFTChallengeList.tsx - Challenge grid
// NFTSocialDashboard.tsx - Social features
// NFTStatsCards.tsx - Statistics display
// NFTFeedSection.tsx - Activity feed
// NFTNewsSection.tsx - News updates
// NFTUserProfileCard.tsx - User profile card
```

### Admin Components (`/components/admin`)

```typescript
// AdminLayout.tsx - Admin layout wrapper
// AdminNavigation.tsx - Admin sidebar
// CreateUserModal.tsx - User creation
// RoleAssignmentModal.tsx - Role assignment
// OrganizationRequestReviewModal.tsx - Request review
// SubmissionReviewModal.tsx - Submission review
// ParticipantList.tsx - Participant management
// RoundForm.tsx - Round configuration
```

### Organization Components (`/components/organization`)

```typescript
// OrganizationManagement.tsx - Org CRUD
// OrganizationRequestForm.tsx - Request form
// OrganizationRequestDetail.tsx - Request detail
// OrganizationEditForm.tsx - Edit form
```

## State Management

### AuthContext

```typescript
// contexts/AuthContext.tsx
interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
}

// Usage
const { user, login, logout } = useAuth();
```

### Toast Notifications

```typescript
import { useToast } from '@/contexts/ToastContext';

const { showToast } = useToast();
showToast('Success!', 'success');
showToast('Error occurred', 'error');
```

## API Integration

### Axios Configuration

```typescript
// lib/axios.ts
const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 10000
});

// Request interceptor - Add JWT token
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - Handle errors
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired, refresh
      await refreshToken();
    }
    return Promise.reject(error);
  }
);
```

### API Service Layer

```typescript
// lib/api.ts
export const authApi = {
  login: (email: string, password: string) => 
    axios.post('/api/auth/login', { email, password }),
  
  register: (data: RegisterData) => 
    axios.post('/api/auth/register', data),
  
  logout: () => 
    axios.post('/api/auth/logout'),
};

export const blogApi = {
  getBlogs: (params: BlogParams) => 
    axios.get('/api/blogs', { params }),
  
  getBlog: (id: string) => 
    axios.get(`/api/blogs/${id}`),
  
  createBlog: (data: BlogData) => 
    axios.post('/api/blogs', data),
};
```

## Routing

### App Router Structure

```
app/[locale]/
├── page.tsx                  # Homepage (/)
├── auth/
│   ├── login/page.tsx        # Login (/auth/login)
│   ├── register/page.tsx     # Register (/auth/register)
│   └── google/callback/page.tsx  # OAuth callback
├── dashboard/
│   ├── page.tsx              # Dashboard (/dashboard)
│   └── storage/page.tsx      # Storage (/dashboard/storage)
├── blog/
│   ├── page.tsx              # Blog list (/blog)
│   ├── [id]/page.tsx         # Blog detail (/blog/123)
│   ├── [id]/edit/page.tsx    # Edit blog (/blog/123/edit)
│   └── create/page.tsx       # Create blog (/blog/create)
├── nft-challenge/
│   ├── page.tsx              # Challenges (/nft-challenge)
│   └── [id]/page.tsx         # Challenge detail
├── profile/page.tsx          # Profile (/profile)
├── settings/page.tsx         # Settings (/settings)
└── admin/                    # Admin pages (protected)
    ├── dashboard/page.tsx
    ├── users/page.tsx
    ├── organizations/page.tsx
    ├── roles/page.tsx
    ├── storage/page.tsx
    ├── blogs/page.tsx
    └── challenges/page.tsx
```

### Route Protection

```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const token = request.cookies.get('token');
  const { pathname } = request.nextUrl;
  
  // Protected routes
  if (pathname.startsWith('/dashboard') && !token) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }
  
  // Admin routes
  if (pathname.startsWith('/admin') && !isAdmin(token)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  
  return NextResponse.next();
}
```

## Key Features Implementation

### 1. Authentication

```typescript
// Login component
'use client';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginPage() {
  const { login, isLoading } = useAuth();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    await login(email, password);
    router.push('/dashboard');
  };
  
  return <LoginForm onSubmit={handleSubmit} />;
}
```

### 2. Protected Routes

```typescript
// dashboard/page.tsx
import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/auth';

export default async function DashboardPage() {
  const session = await getServerSession();
  
  if (!session) {
    redirect('/auth/login');
  }
  
  return <Dashboard user={session.user} />;
}
```

### 3. File Upload

```typescript
// Storage upload component
const handleUpload = async (files: FileList) => {
  const formData = new FormData();
  Array.from(files).forEach(file => {
    formData.append('files', file);
  });
  
  const response = await axios.post(
    '/api/storage/upload',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' }
    }
  );
  
  showToast('Files uploaded successfully', 'success');
};
```

### 4. Blog Creation

```typescript
// Blog creation with CKEditor
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';

const [content, setContent] = useState('');

<CKEditor
  editor={ClassicEditor}
  data={content}
  onChange={(event, editor) => {
    setContent(editor.getData());
  }}
/>
```

### 5. Challenge Participation

```typescript
// Join challenge flow
const handleJoinChallenge = async (challengeId: string) => {
  // 1. Register
  await axios.post(`/api/challenges/${challengeId}/register`);
  
  // 2. If payment required
  if (challenge.entryFee > 0) {
    const payment = await createPaymentIntent({
      amount: challenge.entryFee,
      challengeId
    });
    
    // Show payment modal
    setPaymentModal({ open: true, payment });
  }
  
  // 3. Upload submission
  // 4. Submit for evaluation
};
```

## Environment Configuration

```env
# API URLs
NEXT_PUBLIC_API_URL=http://localhost:7001
NEXT_PUBLIC_AUTH_SERVICE=http://localhost:7001
NEXT_PUBLIC_USER_SERVICE=http://localhost:7002
NEXT_PUBLIC_STORAGE_SERVICE=http://localhost:7003
NEXT_PUBLIC_BLOG_SERVICE=http://localhost:7004

# App Configuration
NEXT_PUBLIC_APP_NAME=NFT Microservice Platform
NEXT_PUBLIC_APP_URL=http://localhost:3001
NEXT_PUBLIC_DEFAULT_LOCALE=en

# Features
NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true
NEXT_PUBLIC_ENABLE_CHALLENGES=true
NEXT_PUBLIC_ENABLE_NFT=true
```

## Styling System

### Tailwind Configuration

```javascript
// tailwind.config.js
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#3B82F6',
        secondary: '#10B981',
        accent: '#F59E0B',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('tailwindcss-animate'),
  ],
};
```

### Component Styling

```typescript
// Using cn() utility
import { cn } from '@/lib/cn';

<button
  className={cn(
    'px-4 py-2 rounded-lg',
    variant === 'primary' && 'bg-blue-500 text-white',
    variant === 'secondary' && 'bg-gray-200 text-gray-800',
    disabled && 'opacity-50 cursor-not-allowed'
  )}
>
  {children}
</button>
```

## Performance Optimization

### 1. Code Splitting
```typescript
// Dynamic imports
const AdminPanel = dynamic(() => import('@/components/admin/AdminPanel'), {
  loading: () => <LoadingSpinner />,
  ssr: false
});
```

### 2. Image Optimization
```typescript
import Image from 'next/image';

<Image
  src="/images/hero.jpg"
  alt="Hero"
  width={1200}
  height={600}
  priority
/>
```

### 3. Route Prefetching
```typescript
import Link from 'next/link';

<Link href="/dashboard" prefetch>
  Dashboard
</Link>
```

## Development

### Start Development Server

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Start production
npm start

# Linting
npm run lint
```

### Environment Setup

```bash
# Create .env.local
cp .env.example .env.local

# Edit với local configuration
NEXT_PUBLIC_API_URL=http://localhost:7001
```

## Deployment

### Vercel Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Environment Variables (Production)

```
NEXT_PUBLIC_API_URL=https://api.yourapp.com
NEXT_PUBLIC_APP_URL=https://yourapp.com
```

## Best Practices

### 1. Component Design
- **Reusable**: Create generic components
- **Typed**: Use TypeScript interfaces
- **Documented**: Add JSDoc comments
- **Tested**: Unit tests for logic

### 2. State Management
- **Context for global state**: Auth, Theme
- **Local state for UI**: Form inputs
- **Server state with SWR**: Data fetching

### 3. Error Handling
- **Try-catch**: Wrap API calls
- **Error boundaries**: Catch render errors
- **User feedback**: Show error messages
- **Logging**: Log to console/service

### 4. Performance
- **Lazy loading**: Dynamic imports
- **Image optimization**: Next Image
- **Code splitting**: Route-based
- **Caching**: Cache API responses

## Related Documentation

- [Authentication Flow](../04-implementation/frontend-client-integration.md)
- [Auth Service](../02-services/auth-service.md)
- [Storage Integration](../07-storage-service/frontend-integration.md)
- [Blog Integration](../08-blog-service/frontend-integration.md)

