import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { blogService } from '@/lib/blog.service';
import { Navigation } from '@/components/ui/Navigation';
import BlogDetail from '@/components/blog/BlogDetail';

// Force dynamic rendering to avoid SSR hydration issues
export const dynamic = 'force-dynamic';

interface BlogDetailPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: BlogDetailPageProps): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: 'Blog' });

  try {
    // Try to fetch blog by slug first, then by ID
    let blog;
    try {
      blog = await blogService.getBlogBySlug(id);
    } catch {
      // If not found by slug, try by ID
      blog = await blogService.getBlog(id);
    }

    if (!blog) {
      return {
        title: t('blogNotFound') || 'Blog Not Found',
      };
    }

    return {
      title: blog.metaTitle || blog.title,
      description: blog.metaDescription || blog.excerpt || blog.title,
      keywords: blog.metaKeywords,
      authors: blog.author ? [{ name: blog.author.displayName || `${blog.author.firstName} ${blog.author.lastName}` }] : [],
      openGraph: {
        title: blog.metaTitle || blog.title,
        description: blog.metaDescription || blog.excerpt || blog.title,
        type: 'article',
        publishedTime: blog.publishedAt,
        modifiedTime: blog.updatedAt,
        authors: blog.author ? [blog.author.displayName || `${blog.author.firstName} ${blog.author.lastName}`] : [],
        images: blog.featuredImageId ? [{
          url: `${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003'}/api/files/${blog.featuredImageId}/preview`,
          width: 1200,
          height: 630,
          alt: blog.title,
        }] : [],
      },
      twitter: {
        card: 'summary_large_image',
        title: blog.metaTitle || blog.title,
        description: blog.metaDescription || blog.excerpt || blog.title,
        images: blog.featuredImageId ? [`${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003'}/api/files/${blog.featuredImageId}/preview`] : [],
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: t('blog') || 'Blog',
    };
  }
}

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
  const { locale, id } = await params;

  try {
    // Try to fetch blog by slug first, then by ID
    let blog;
    try {
      blog = await blogService.getBlogBySlug(id);
    } catch {
      // If not found by slug, try by ID
      blog = await blogService.getBlog(id);
    }

    if (!blog) {
      notFound();
    }

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Navigation */}
        <Navigation title="Blog" showUserMenu={false}/>

        {/* Blog Detail */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <BlogDetail
            blog={blog}
            showActions={false}
            showComments={true}
            className=""
          />
        </div>
      </div>
    );
  } catch (error) {
    console.error('Error loading blog:', error);
    notFound();
  }
}
