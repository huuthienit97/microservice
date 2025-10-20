import type { Metadata } from 'next';
import { Locale } from '@/i18n/config';

export async function generateDashboardMetadata(locale: Locale): Promise<Metadata> {
  const isVietnamese = locale === 'vi';
  
  const title = isVietnamese 
    ? 'Bảng điều khiển - NEXTVISION AI'
    : 'Dashboard - NEXTVISION AI';
    
  const description = isVietnamese 
    ? 'Bảng điều khiển quản lý nền tảng AI NEXTVISION. Theo dõi thống kê, quản lý người dùng và truy cập các công cụ AI cho media và âm nhạc.'
    : 'NEXTVISION AI platform dashboard. Monitor statistics, manage users and access AI tools for media and music production.';
  
  return {
    title,
    description,
    robots: 'noindex, nofollow', // Dashboard should not be indexed
    openGraph: {
      title,
      description,
      type: 'website',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      siteName: 'NEXTVISION AI',
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}
