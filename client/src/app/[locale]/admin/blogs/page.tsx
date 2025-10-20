import { Metadata } from 'next';
import { AdminBlogsClient } from './AdminBlogsClient';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;

  const isVietnamese = locale === 'vi';

  return {
    title: isVietnamese ? 'Quản Lý Blog - Admin' : 'Blog Management - Admin',
    description: isVietnamese
      ? 'Quản lý toàn bộ blog content trong hệ thống. Tạo, chỉnh sửa và xuất bản blog posts.'
      : 'Manage all blog content in the system. Create, edit and publish blog posts.',
    keywords: isVietnamese
      ? 'blog, quản lý, admin, nội dung, bài viết'
      : 'blog, management, admin, content, posts',
    robots: 'noindex, nofollow', // Admin pages should not be indexed
    alternates: {
      canonical: `/${locale}/admin/blogs`,
      languages: {
        'en': '/en/admin/blogs',
        'vi': '/vi/admin/blogs',
      },
    },
    openGraph: {
      title: isVietnamese ? 'Quản Lý Blog - Admin' : 'Blog Management - Admin',
      description: isVietnamese
        ? 'Quản lý toàn bộ blog content trong hệ thống'
        : 'Manage all blog content in the system',
      type: 'website',
      locale: locale,
      alternateLocale: locale === 'vi' ? 'en' : 'vi',
    },
    twitter: {
      card: 'summary_large_image',
      title: isVietnamese ? 'Quản Lý Blog - Admin' : 'Blog Management - Admin',
      description: isVietnamese
        ? 'Quản lý toàn bộ blog content trong hệ thống'
        : 'Manage all blog content in the system',
    },
  };
}

export default function AdminBlogsPage() {
  return <AdminBlogsClient />;
}