import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ChallengeDetailPageClient } from './ChallengeDetailPageClient';

interface ChallengeDetailPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: ChallengeDetailPageProps): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: 'NftChallengeDetail' });

  const siteTitle = 'NEXTVISION AI';
  const pageTitle = t('title');

  return {
    title: `${pageTitle} - ${siteTitle}`,
    description: t('description'),
    keywords: locale === 'vi'
      ? ['NFT', 'thử thách', 'cuộc thi', 'chi tiết', 'sáng tạo', 'blockchain', 'trí tuệ nhân tạo', 'AI']
      : ['NFT', 'challenge', 'competition', 'detail', 'creative', 'blockchain', 'artificial intelligence', 'AI'],
    authors: [{ name: 'NEXTVISION AI Team' }],
    robots: 'index, follow',
    openGraph: {
      title: `${pageTitle} - ${siteTitle}`,
      description: t('description'),
      type: 'website',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      siteName: siteTitle,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${pageTitle} - ${siteTitle}`,
      description: t('description'),
      creator: '@nextvisionai',
    },
    alternates: {
      canonical: `https://nextvision.ai/${locale}/nft-challenge/${id}`,
      languages: {
        'vi': `https://nextvision.ai/vi/nft-challenge/${id}`,
        'en': `https://nextvision.ai/en/nft-challenge/${id}`,
        'x-default': `https://nextvision.ai/en/nft-challenge/${id}`,
      },
    },
  };
}

export default function ChallengeDetailPage({ params }: ChallengeDetailPageProps) {
  return <ChallengeDetailPageClient params={params} />;
}
