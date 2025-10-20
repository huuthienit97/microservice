import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Navigation } from '@/components/ui/Navigation';
import BlogList from '@/components/blog/BlogList';

interface BlogPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Blog' });

  return {
    title: t('blogs') || 'News',
    description: t('blogDescription') || 'Read our latest news articles and updates',
    keywords: ['blog', 'articles', 'news', 'updates'],
    openGraph: {
      title: t('blogs') || 'News',
      description: t('blogDescription') || 'Read our latest news articles and updates',
      type: 'website',
    },
  };
}

export default async function BlogPage({ params, searchParams }: BlogPageProps) {
  const { locale } = await params;
  const searchParamsData = await searchParams;

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Navigation */}
        <Navigation />

        {/* Page Header */}
        <div className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {locale === 'vi' ? 'Tin tức' : 'News'}
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              {locale === 'vi'
                ? 'Khám phá các bài viết, tin tức và cập nhật mới nhất từ chúng tôi'
                : 'Discover our latest articles, news, and updates'
              }
            </p>
          </div>
        </div>
      </div>

      {/* Blog List */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <BlogList
          showFilters={true}
          showPagination={true}
          showCreateButton={false}
          className="space-y-8"
        />
      </div>
    </div>
  );
}
