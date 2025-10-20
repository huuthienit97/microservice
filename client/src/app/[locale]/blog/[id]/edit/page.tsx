import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { blogService } from '@/lib/blog.service';
import CreateBlogForm from '@/components/blog/CreateBlogForm';

interface EditBlogPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: EditBlogPageProps): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: 'Blog' });

  try {
    const blog = await blogService.getBlog(id);

    return {
      title: `${t('editBlog') || 'Edit'} - ${blog.title}`,
      description: t('editBlogDescription') || 'Edit your blog post',
      keywords: ['blog', 'edit', 'update'],
      openGraph: {
        title: `${t('editBlog') || 'Edit'} - ${blog.title}`,
        description: t('editBlogDescription') || 'Edit your blog post',
        type: 'website',
      },
    };
  } catch (error) {
    return {
      title: t('editBlog') || 'Edit Blog',
    };
  }
}

export default async function EditBlogPage({ params }: EditBlogPageProps) {
  const { locale, id } = await params;

  try {
    const blog = await blogService.getBlog(id);

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Page Header */}
        <div className="bg-white dark:bg-gray-800 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="text-center">
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
                {locale === 'vi' ? 'Chỉnh sửa Bài Viết' : 'Edit Blog'}
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                {locale === 'vi'
                  ? 'Cập nhật và chỉnh sửa bài viết của bạn'
                  : 'Update and edit your blog post'
                }
              </p>
            </div>
          </div>
        </div>

        {/* Edit Form */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <CreateBlogForm
            blog={blog}
            onSuccess={(updatedBlog) => {
              // Redirect to the updated blog
              window.location.href = `/${locale}/blog/${updatedBlog.slug}`;
            }}
            onCancel={() => {
              // Redirect back to blog detail
              window.location.href = `/${locale}/blog/${blog.slug}`;
            }}
            className="max-w-none"
          />
        </div>
      </div>
    );
  } catch (error) {
    console.error('Error loading blog for edit:', error);
    notFound();
  }
}
