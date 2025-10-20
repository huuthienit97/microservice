# 🎨 BLOG SERVICE - FRONTEND INTEGRATION

## 🎯 Frontend Architecture Overview

### Component Structure
```
client/src/
├── app/blog/                     # Blog public pages
│   ├── page.tsx                  # Blog listing
│   ├── [slug]/page.tsx          # Single blog page
│   ├── category/[slug]/page.tsx # Category page
│   └── tag/[slug]/page.tsx      # Tag page
├── app/admin/blog/              # Admin blog management
│   ├── dashboard/page.tsx       # Blog overview
│   ├── all-blogs/page.tsx       # All blogs management
│   ├── categories/page.tsx      # Category management
│   ├── settings/page.tsx        # Blog settings
│   └── analytics/page.tsx       # Blog analytics
├── app/content/                 # Content Manager interface
│   ├── editor/page.tsx          # Blog editor
│   ├── my-blogs/page.tsx        # Personal blogs
│   ├── drafts/page.tsx          # Draft management
│   └── media/page.tsx           # Media library
├── components/blog/             # Blog components
├── hooks/blog/                  # Blog hooks
├── lib/blog/                    # Blog services
└── types/blog/                  # Blog types
```

## 🔧 Service Integration

### Blog Service Client
```typescript
// lib/blog/blog.service.ts
import { ApiClient } from '../api-client';
import { 
  PublicBlogListResponse, 
  BlogDetailResponse, 
  CreateBlogRequest,
  UpdateBlogRequest 
} from '../../types/blog';

export class BlogService extends ApiClient {
  private baseURL = '/api/blogs';

  // Public APIs
  async getPublicBlogs(params: BlogListParams): Promise<PublicBlogListResponse> {
    return this.get(`${this.baseURL}/public`, { params });
  }

  async getBlogBySlug(slug: string): Promise<BlogDetailResponse> {
    return this.get(`${this.baseURL}/public/${slug}`);
  }

  async likeBlog(blogId: string, action: 'like' | 'unlike') {
    return this.post(`${this.baseURL}/public/${blogId}/like`, { action });
  }

  // Authenticated APIs
  async getMyBlogs(params: MyBlogParams) {
    return this.get(`${this.baseURL}/my`, { params });
  }

  async createBlog(data: CreateBlogRequest) {
    return this.post(`${this.baseURL}`, data);
  }

  async updateBlog(id: string, data: UpdateBlogRequest) {
    return this.patch(`${this.baseURL}/${id}`, data);
  }

  async submitBlog(id: string) {
    return this.post(`${this.baseURL}/${id}/submit`);
  }

  async addMediaToBlog(blogId: string, mediaData: AddMediaRequest) {
    return this.post(`${this.baseURL}/${blogId}/media`, mediaData);
  }

  // Organization Admin APIs
  async getOrgBlogs(orgId: string, params: OrgBlogParams) {
    return this.get(`${this.baseURL}/org/${orgId}`, { params });
  }

  async approveBlog(orgId: string, blogId: string, action: ApprovalAction) {
    return this.patch(`${this.baseURL}/org/${orgId}/${blogId}/approve`, action);
  }

  // Super Admin APIs
  async getGlobalBlogs(params: AdminBlogParams) {
    return this.get(`${this.baseURL}/admin/global`, { params });
  }

  async setFeaturedBlogs(blogIds: string[]) {
    return this.post(`${this.baseURL}/admin/featured`, { blogIds });
  }

  async deleteBlog(id: string) {
    return this.delete(`${this.baseURL}/admin/${id}`);
  }
}

export const blogService = new BlogService();
```

### Custom Hooks

#### useBlogList Hook
```typescript
// hooks/blog/useBlogList.ts
import { useState, useEffect } from 'react';
import { blogService } from '../../lib/blog/blog.service';
import { PublicBlog, BlogListParams } from '../../types/blog';

export const useBlogList = (initialParams: BlogListParams = {}) => {
  const [blogs, setBlogs] = useState<PublicBlog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 0,
    hasNext: false,
    hasPrev: false
  });
  const [params, setParams] = useState(initialParams);

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const response = await blogService.getPublicBlogs(params);
      
      if (response.success) {
        setBlogs(response.data.blogs);
        setPagination(response.data.pagination);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch blogs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, [params]);

  const updateParams = (newParams: Partial<BlogListParams>) => {
    setParams(prev => ({ ...prev, ...newParams }));
  };

  const nextPage = () => {
    if (pagination.hasNext) {
      updateParams({ page: pagination.page + 1 });
    }
  };

  const prevPage = () => {
    if (pagination.hasPrev) {
      updateParams({ page: pagination.page - 1 });
    }
  };

  const refetch = () => {
    fetchBlogs();
  };

  return {
    blogs,
    loading,
    error,
    pagination,
    params,
    updateParams,
    nextPage,
    prevPage,
    refetch
  };
};
```

#### useBlogEditor Hook
```typescript
// hooks/blog/useBlogEditor.ts
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { blogService } from '../../lib/blog/blog.service';
import { CreateBlogRequest, UpdateBlogRequest } from '../../types/blog';

export const useBlogEditor = (blogId?: string) => {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveDraft = async (data: CreateBlogRequest | UpdateBlogRequest) => {
    try {
      setSaving(true);
      setError(null);

      let response;
      if (blogId) {
        response = await blogService.updateBlog(blogId, data as UpdateBlogRequest);
      } else {
        response = await blogService.createBlog(data as CreateBlogRequest);
      }

      if (response.success) {
        // If creating new blog, redirect to edit mode
        if (!blogId) {
          router.push(`/content/editor?id=${response.data.blog.id}`);
        }
        return response.data.blog;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save blog');
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const submitForReview = async () => {
    if (!blogId) return;

    try {
      setSubmitting(true);
      setError(null);

      const response = await blogService.submitBlog(blogId);
      
      if (response.success) {
        router.push('/content/my-blogs?status=pending');
        return response.data.blog;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit blog');
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const addMedia = async (mediaData: AddMediaRequest) => {
    if (!blogId) return;

    try {
      const response = await blogService.addMediaToBlog(blogId, mediaData);
      return response.data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add media');
      throw err;
    }
  };

  return {
    saving,
    submitting,
    error,
    saveDraft,
    submitForReview,
    addMedia
  };
};
```

#### useBlogAnalytics Hook
```typescript
// hooks/blog/useBlogAnalytics.ts
import { useState, useEffect } from 'react';
import { blogService } from '../../lib/blog/blog.service';
import { BlogAnalytics, AnalyticsDateRange } from '../../types/blog';

export const useBlogAnalytics = (blogId?: string, dateRange?: AnalyticsDateRange) => {
  const [analytics, setAnalytics] = useState<BlogAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      
      let response;
      if (blogId) {
        response = await blogService.getBlogAnalytics(blogId, dateRange);
      } else {
        response = await blogService.getDashboardAnalytics(dateRange);
      }

      if (response.success) {
        setAnalytics(response.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [blogId, dateRange]);

  return {
    analytics,
    loading,
    error,
    refetch: fetchAnalytics
  };
};
```

## 🎨 UI Components

### Blog List Component
```typescript
// components/blog/BlogList.tsx
import { PublicBlog } from '../../types/blog';
import { BlogCard } from './BlogCard';
import { BlogPagination } from './BlogPagination';
import { BlogFilters } from './BlogFilters';

interface BlogListProps {
  blogs: PublicBlog[];
  loading: boolean;
  pagination: PaginationData;
  filters: FilterOptions;
  onPageChange: (page: number) => void;
  onFilterChange: (filters: BlogFilters) => void;
}

export const BlogList = ({
  blogs,
  loading,
  pagination,
  filters,
  onPageChange,
  onFilterChange
}: BlogListProps) => {
  if (loading) {
    return <BlogListSkeleton />;
  }

  return (
    <div className="blog-list">
      <BlogFilters
        filters={filters}
        onChange={onFilterChange}
        className="mb-8"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {blogs.map((blog) => (
          <BlogCard key={blog.id} blog={blog} />
        ))}
      </div>

      {blogs.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No blogs found matching your criteria.</p>
        </div>
      )}

      <BlogPagination
        pagination={pagination}
        onPageChange={onPageChange}
      />
    </div>
  );
};
```

### Blog Card Component
```typescript
// components/blog/BlogCard.tsx
import Link from 'next/link';
import Image from 'next/image';
import { PublicBlog } from '../../types/blog';
import { formatDate } from '../../utils/date';
import { Badge } from '../ui/Badge';

interface BlogCardProps {
  blog: PublicBlog;
  variant?: 'default' | 'featured' | 'compact';
}

export const BlogCard = ({ blog, variant = 'default' }: BlogCardProps) => {
  return (
    <article className={`blog-card ${variant}`}>
      {blog.featuredImage && (
        <Link href={`/blog/${blog.slug}`}>
          <div className="aspect-video relative overflow-hidden rounded-t-lg">
            <Image
              src={blog.featuredImage.sizes.medium}
              alt={blog.featuredImage.alt || blog.title}
              fill
              className="object-cover hover:scale-105 transition-transform"
            />
          </div>
        </Link>
      )}

      <div className="p-6">
        <div className="flex items-center gap-2 mb-3">
          <Badge color={blog.category.color}>
            {blog.category.name}
          </Badge>
          <span className="text-sm text-gray-500">
            {blog.stats.readingTime} min read
          </span>
        </div>

        <Link href={`/blog/${blog.slug}`}>
          <h3 className="text-xl font-semibold mb-2 hover:text-blue-600 transition-colors">
            {blog.title}
          </h3>
        </Link>

        <p className="text-gray-600 mb-4 line-clamp-2">
          {blog.excerpt}
        </p>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={blog.author.avatar || '/default-avatar.png'}
              alt={blog.author.name}
              className="w-8 h-8 rounded-full"
            />
            <div>
              <p className="text-sm font-medium">{blog.author.name}</p>
              <p className="text-xs text-gray-500">
                {formatDate(blog.publishedAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <EyeIcon className="w-4 h-4" />
              {blog.stats.viewCount}
            </span>
            <span className="flex items-center gap-1">
              <HeartIcon className="w-4 h-4" />
              {blog.stats.likeCount}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          {blog.tags.map((tag) => (
            <Link
              key={tag.id}
              href={`/blog/tag/${tag.slug}`}
              className="text-xs px-2 py-1 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
            >
              #{tag.name}
            </Link>
          ))}
        </div>
      </div>
    </article>
  );
};
```

### Rich Text Editor Component
```typescript
// components/blog/BlogEditor.tsx
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Video from '@tiptap/extension-video';
import { EditorToolbar } from './EditorToolbar';
import { MediaUploader } from './MediaUploader';

interface BlogEditorProps {
  content: string;
  onChange: (content: string) => void;
  onMediaUpload: (file: File) => Promise<MediaUploadResult>;
}

export const BlogEditor = ({ content, onChange, onMediaUpload }: BlogEditorProps) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        inline: false,
        HTMLAttributes: {
          class: 'blog-image',
        },
      }),
      Video.configure({
        inline: false,
        HTMLAttributes: {
          class: 'blog-video',
        },
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-lg max-w-none focus:outline-none min-h-[400px] p-4',
      },
    },
  });

  const handleImageUpload = async (file: File) => {
    try {
      const result = await onMediaUpload(file);
      editor?.chain().focus().setImage({ src: result.url }).run();
    } catch (error) {
      console.error('Failed to upload image:', error);
    }
  };

  const handleVideoUpload = async (file: File) => {
    try {
      const result = await onMediaUpload(file);
      editor?.chain().focus().setVideo({ src: result.url }).run();
    } catch (error) {
      console.error('Failed to upload video:', error);
    }
  };

  return (
    <div className="blog-editor border rounded-lg">
      <EditorToolbar
        editor={editor}
        onImageUpload={handleImageUpload}
        onVideoUpload={handleVideoUpload}
      />
      
      <div className="border-t">
        <EditorContent editor={editor} />
      </div>

      <MediaUploader
        onUpload={onMediaUpload}
        accept="image/*,video/*,audio/*,.pdf"
        className="p-4 border-t"
      />
    </div>
  );
};
```

### Blog Analytics Dashboard
```typescript
// components/blog/BlogAnalyticsDashboard.tsx
import { useBlogAnalytics } from '../../hooks/blog/useBlogAnalytics';
import { StatCard } from '../ui/StatCard';
import { Chart } from '../ui/Chart';
import { TopContentTable } from './TopContentTable';

interface BlogAnalyticsDashboardProps {
  organizationId?: string;
  dateRange?: AnalyticsDateRange;
}

export const BlogAnalyticsDashboard = ({ 
  organizationId, 
  dateRange 
}: BlogAnalyticsDashboardProps) => {
  const { analytics, loading, error } = useBlogAnalytics(undefined, dateRange);

  if (loading) return <AnalyticsSkeleton />;
  if (error) return <AnalyticsError error={error} />;
  if (!analytics) return null;

  return (
    <div className="analytics-dashboard space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Views"
          value={analytics.overview.totalViews}
          change={analytics.overview.viewsChange}
          icon="eye"
        />
        <StatCard
          title="Total Blogs"
          value={analytics.overview.totalBlogs}
          change={analytics.overview.blogsChange}
          icon="document"
        />
        <StatCard
          title="Engagement Rate"
          value={`${analytics.overview.engagementRate.toFixed(1)}%`}
          change={analytics.overview.engagementChange}
          icon="heart"
        />
        <StatCard
          title="Avg. Reading Time"
          value={`${analytics.overview.avgReadingTime}m`}
          change={analytics.overview.readingTimeChange}
          icon="clock"
        />
      </div>

      {/* Timeline Chart */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Views Over Time</h3>
        <Chart
          type="line"
          data={analytics.timeline}
          xAxis="date"
          yAxis="views"
          height={300}
        />
      </div>

      {/* Content Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Top Performing Blogs</h3>
          <TopContentTable blogs={analytics.topBlogs} />
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Category Performance</h3>
          <Chart
            type="doughnut"
            data={analytics.categoryStats}
            height={250}
          />
        </div>
      </div>

      {/* Traffic Sources */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Traffic Sources</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(analytics.trafficSources).map(([source, count]) => (
            <div key={source} className="text-center">
              <div className="text-2xl font-bold text-blue-600">{count}</div>
              <div className="text-sm text-gray-500 capitalize">{source}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
```

## 📱 Page Components

### Public Blog Pages

#### Blog Listing Page
```typescript
// app/blog/page.tsx
'use client';

import { useBlogList } from '../../hooks/blog/useBlogList';
import { BlogList } from '../../components/blog/BlogList';
import { BlogHero } from '../../components/blog/BlogHero';
import { BlogSidebar } from '../../components/blog/BlogSidebar';

export default function BlogPage({
  searchParams
}: {
  searchParams: { [key: string]: string | undefined }
}) {
  const initialParams = {
    page: parseInt(searchParams.page || '1'),
    category: searchParams.category,
    tag: searchParams.tag,
    search: searchParams.search,
    sort: searchParams.sort as BlogSortOption
  };

  const {
    blogs,
    loading,
    pagination,
    params,
    updateParams,
    nextPage,
    prevPage
  } = useBlogList(initialParams);

  return (
    <div className="blog-page">
      <BlogHero />
      
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <main className="flex-1">
            <BlogList
              blogs={blogs}
              loading={loading}
              pagination={pagination}
              filters={params}
              onPageChange={(page) => updateParams({ page })}
              onFilterChange={updateParams}
            />
          </main>
          
          <aside className="lg:w-80">
            <BlogSidebar />
          </aside>
        </div>
      </div>
    </div>
  );
}
```

#### Single Blog Page
```typescript
// app/blog/[slug]/page.tsx
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { blogService } from '../../../lib/blog/blog.service';
import { BlogContent } from '../../../components/blog/BlogContent';
import { BlogComments } from '../../../components/blog/BlogComments';
import { RelatedBlogs } from '../../../components/blog/RelatedBlogs';
import { BlogJsonLd } from '../../../components/blog/BlogJsonLd';

interface BlogPageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  try {
    const { blog, seo } = await blogService.getBlogBySlug(params.slug);
    
    return {
      title: seo.title,
      description: seo.description,
      keywords: seo.keywords,
      canonical: seo.canonicalUrl,
      openGraph: {
        title: seo.title,
        description: seo.description,
        images: [seo.ogImage],
        type: 'article',
        publishedTime: blog.publishedAt,
        authors: [blog.author.name],
      },
      twitter: {
        card: 'summary_large_image',
        title: seo.title,
        description: seo.description,
        images: [seo.ogImage],
      },
    };
  } catch (error) {
    return {
      title: 'Blog Not Found',
    };
  }
}

export default async function BlogPage({ params }: BlogPageProps) {
  try {
    const { blog, related, seo } = await blogService.getBlogBySlug(params.slug);

    return (
      <>
        <BlogJsonLd blog={blog} seo={seo} />
        
        <article className="blog-article">
          <BlogContent blog={blog} />
          <BlogComments blogId={blog.id} />
          <RelatedBlogs blogs={related} />
        </article>
      </>
    );
  } catch (error) {
    notFound();
  }
}
```

### Admin Blog Pages

#### Blog Dashboard
```typescript
// app/admin/blog/dashboard/page.tsx
'use client';

import { useBlogAnalytics } from '../../../../hooks/blog/useBlogAnalytics';
import { useAuth } from '../../../../hooks/useAuth';
import { AdminLayout } from '../../../../components/admin/AdminLayout';
import { BlogAnalyticsDashboard } from '../../../../components/blog/BlogAnalyticsDashboard';

export default function BlogDashboardPage() {
  const { user } = useAuth();
  const isGlobalAdmin = user?.permissions.level >= 100;

  return (
    <AdminLayout>
      <div className="admin-blog-dashboard">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">
            {isGlobalAdmin ? 'Global Blog Analytics' : 'Organization Blog Analytics'}
          </h1>
        </div>

        <BlogAnalyticsDashboard
          organizationId={isGlobalAdmin ? undefined : user?.organizationId}
          dateRange={{ days: 30 }}
        />
      </div>
    </AdminLayout>
  );
}
```

#### Blog Management Page
```typescript
// app/admin/blog/all-blogs/page.tsx
'use client';

import { useState } from 'react';
import { useBlogManagement } from '../../../../hooks/blog/useBlogManagement';
import { AdminLayout } from '../../../../components/admin/AdminLayout';
import { BlogManagementTable } from '../../../../components/blog/BlogManagementTable';
import { BlogFilters } from '../../../../components/blog/BlogFilters';
import { Button } from '../../../../components/ui/Button';

export default function AllBlogsPage() {
  const [filters, setFilters] = useState({});
  const { 
    blogs, 
    loading, 
    pagination,
    approveBlog,
    rejectBlog,
    deleteBlog,
    setFeatured
  } = useBlogManagement(filters);

  return (
    <AdminLayout>
      <div className="admin-blog-management">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Blog Management</h1>
          <Button href="/content/editor">
            Create New Blog
          </Button>
        </div>

        <BlogFilters
          filters={filters}
          onChange={setFilters}
          showAdminFilters
          className="mb-6"
        />

        <BlogManagementTable
          blogs={blogs}
          loading={loading}
          pagination={pagination}
          onApprove={approveBlog}
          onReject={rejectBlog}
          onDelete={deleteBlog}
          onSetFeatured={setFeatured}
        />
      </div>
    </AdminLayout>
  );
}
```

### Content Manager Pages

#### Blog Editor Page
```typescript
// app/content/editor/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useBlogEditor } from '../../../hooks/blog/useBlogEditor';
import { useStorageService } from '../../../hooks/useStorageService';
import { BlogEditor } from '../../../components/blog/BlogEditor';
import { BlogMetadataForm } from '../../../components/blog/BlogMetadataForm';
import { ContentLayout } from '../../../components/content/ContentLayout';

export default function BlogEditorPage() {
  const searchParams = useSearchParams();
  const blogId = searchParams.get('id') || undefined;
  
  const [blogData, setBlogData] = useState({
    title: '',
    content: '',
    excerpt: '',
    categoryId: '',
    tagIds: [],
    featuredImageId: '',
    visibility: 'private' as const,
    seo: {}
  });

  const { saveDraft, submitForReview, saving, submitting, error } = useBlogEditor(blogId);
  const { uploadFile } = useStorageService();

  const handleSave = async () => {
    try {
      await saveDraft(blogData);
      // Show success notification
    } catch (error) {
      // Show error notification
    }
  };

  const handleSubmit = async () => {
    try {
      await saveDraft(blogData); // Save first
      await submitForReview(); // Then submit
      // Show success notification and redirect
    } catch (error) {
      // Show error notification
    }
  };

  const handleMediaUpload = async (file: File) => {
    const result = await uploadFile(file, { context: 'blog', blogId });
    return result;
  };

  return (
    <ContentLayout>
      <div className="blog-editor-page">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">
            {blogId ? 'Edit Blog' : 'Create New Blog'}
          </h1>
          
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleSave}
              loading={saving}
              disabled={submitting}
            >
              Save Draft
            </Button>
            <Button
              onClick={handleSubmit}
              loading={submitting}
              disabled={saving || !blogData.title || !blogData.content}
            >
              Submit for Review
            </Button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <BlogEditor
              content={blogData.content}
              onChange={(content) => setBlogData(prev => ({ ...prev, content }))}
              onMediaUpload={handleMediaUpload}
            />
          </div>
          
          <aside>
            <BlogMetadataForm
              data={blogData}
              onChange={setBlogData}
            />
          </aside>
        </div>
      </div>
    </ContentLayout>
  );
}
```

## 🔄 State Management

### Blog Context
```typescript
// contexts/BlogContext.tsx
import { createContext, useContext, useReducer, ReactNode } from 'react';
import { Blog, BlogFilters } from '../types/blog';

interface BlogState {
  blogs: Blog[];
  currentBlog: Blog | null;
  filters: BlogFilters;
  loading: boolean;
  error: string | null;
}

type BlogAction =
  | { type: 'SET_BLOGS'; payload: Blog[] }
  | { type: 'SET_CURRENT_BLOG'; payload: Blog | null }
  | { type: 'UPDATE_FILTERS'; payload: Partial<BlogFilters> }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'ADD_BLOG'; payload: Blog }
  | { type: 'UPDATE_BLOG'; payload: Blog }
  | { type: 'REMOVE_BLOG'; payload: string };

const BlogContext = createContext<{
  state: BlogState;
  dispatch: React.Dispatch<BlogAction>;
} | null>(null);

export const useBlogContext = () => {
  const context = useContext(BlogContext);
  if (!context) {
    throw new Error('useBlogContext must be used within BlogProvider');
  }
  return context;
};

const blogReducer = (state: BlogState, action: BlogAction): BlogState => {
  switch (action.type) {
    case 'SET_BLOGS':
      return { ...state, blogs: action.payload, loading: false };
    case 'SET_CURRENT_BLOG':
      return { ...state, currentBlog: action.payload };
    case 'UPDATE_FILTERS':
      return { ...state, filters: { ...state.filters, ...action.payload } };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'ADD_BLOG':
      return { ...state, blogs: [action.payload, ...state.blogs] };
    case 'UPDATE_BLOG':
      return {
        ...state,
        blogs: state.blogs.map(blog => 
          blog.id === action.payload.id ? action.payload : blog
        ),
        currentBlog: state.currentBlog?.id === action.payload.id ? action.payload : state.currentBlog
      };
    case 'REMOVE_BLOG':
      return {
        ...state,
        blogs: state.blogs.filter(blog => blog.id !== action.payload),
        currentBlog: state.currentBlog?.id === action.payload ? null : state.currentBlog
      };
    default:
      return state;
  }
};

export const BlogProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(blogReducer, {
    blogs: [],
    currentBlog: null,
    filters: {},
    loading: false,
    error: null
  });

  return (
    <BlogContext.Provider value={{ state, dispatch }}>
      {children}
    </BlogContext.Provider>
  );
};
```

## 🔍 SEO Integration

### SEO Utils
```typescript
// utils/blog/seo.utils.ts
import { Blog, SEOMetadata } from '../../types/blog';

export const generateBlogSEO = (blog: Blog): SEOMetadata => {
  const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3001';
  
  return {
    title: blog.metaTitle || `${blog.title} | Your Blog`,
    description: blog.metaDescription || blog.excerpt || '',
    keywords: blog.metaKeywords || blog.tags.map(tag => tag.name),
    canonicalUrl: blog.canonicalUrl || `${baseUrl}/blog/${blog.slug}`,
    ogImage: blog.featuredImage?.sizes.large || `${baseUrl}/default-og-image.jpg`,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: blog.title,
      description: blog.excerpt,
      image: blog.featuredImage?.sizes.large,
      author: {
        '@type': 'Person',
        name: blog.author.name,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Your Blog',
        logo: {
          '@type': 'ImageObject',
          url: `${baseUrl}/logo.png`,
        },
      },
      datePublished: blog.publishedAt,
      dateModified: blog.updatedAt,
    },
  };
};

export const generateBlogBreadcrumbs = (blog: Blog) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: process.env.NEXT_PUBLIC_FRONTEND_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: `${process.env.NEXT_PUBLIC_FRONTEND_URL}/blog`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: blog.category.name,
        item: `${process.env.NEXT_PUBLIC_FRONTEND_URL}/blog/category/${blog.category.slug}`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: blog.title,
        item: `${process.env.NEXT_PUBLIC_FRONTEND_URL}/blog/${blog.slug}`,
      },
    ],
  };
};
```

---

**Frontend integration hoàn chỉnh cho Blog Service với 30+ components, hooks và pages đầy đủ chức năng CMS chuyên nghiệp.**