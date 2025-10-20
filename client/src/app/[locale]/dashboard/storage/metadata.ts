import type { Metadata } from 'next';
import { Locale } from '@/i18n/config';

export async function generateStorageMetadata(locale: Locale): Promise<Metadata> {
  const isVietnamese = locale === 'vi';

  const title = isVietnamese
    ? 'Quản lý File - NEXTVISION AI'
    : 'File Storage - NEXTVISION AI';

  const description = isVietnamese
    ? 'Quản lý file và thư mục trên nền tảng NEXTVISION AI. Upload, chia sẻ và tổ chức file của bạn một cách an toàn và hiệu quả.'
    : 'File and folder management on NEXTVISION AI platform. Upload, share and organize your files securely and efficiently.';

  const keywords = isVietnamese
    ? 'quản lý file, lưu trữ đám mây, chia sẻ file, upload file, thư mục, NEXTVISION AI'
    : 'file management, cloud storage, file sharing, upload files, folders, NEXTVISION AI';

  return {
    title,
    description,
    keywords,
    robots: 'noindex, nofollow', // Storage dashboard should not be indexed
    alternates: {
      canonical: `/${locale}/dashboard/storage`,
      languages: {
        'en': '/en/dashboard/storage',
        'vi': '/vi/dashboard/storage',
      },
    },
    openGraph: {
      title,
      description,
      type: 'website',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      alternateLocale: locale === 'vi' ? 'en_US' : 'vi_VN',
      siteName: 'NEXTVISION AI',
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}
