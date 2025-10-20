import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import CreateBlogForm from '@/components/blog/CreateBlogForm';

interface CreateBlogPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: CreateBlogPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Blog' });

  return {
    title: t('createBlog') || 'Create Blog',
    description: t('createBlogDescription') || 'Write and publish a new blog post',
    keywords: ['blog', 'create', 'write', 'publish'],
    openGraph: {
      title: t('createBlog') || 'Create Blog',
      description: t('createBlogDescription') || 'Write and publish a new blog post',
      type: 'website',
    },
  };
}

export default async function CreateBlogPage({ params }: CreateBlogPageProps) {
  const { locale } = await params;

  // In a real app, you would check authentication here
  // For now, we'll just render the form

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Page Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {locale === 'vi' ? 'Tạo Bài Viết Mới' : 'Create New Blog'}
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              {locale === 'vi'
                ? 'Viết và xuất bản bài viết của bạn để chia sẻ kiến thức với cộng đồng'
                : 'Write and publish your blog post to share knowledge with the community'
              }
            </p>
          </div>
        </div>
      </div>

      {/* Create Form */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <CreateBlogForm
          onSuccess={(blog) => {
            // Redirect to the created blog
            redirect(`/${locale}/blog/${blog.slug}`);
          }}
          onCancel={() => {
            // Redirect back to blog list
            redirect(`/${locale}/blog`);
          }}
          className="max-w-none"
        />
      </div>
    </div>
  );
}
