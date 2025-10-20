import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { NftChallengePageClient } from './NftChallengePageClient';

interface NftChallengePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: NftChallengePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'NftChallenge' });

  const siteTitle = 'NEXTVISION AI';
  const pageTitle = t('title');
  const description = t('description');

  return {
    title: `${pageTitle} - ${siteTitle}`,
    description,
    keywords: locale === 'vi'
      ? ['NFT', 'thử thách', 'sáng tạo', 'cuộc thi', 'blockchain', 'trí tuệ nhân tạo', 'AI', 'game']
      : ['NFT', 'challenge', 'creative', 'competition', 'blockchain', 'artificial intelligence', 'AI', 'game'],
    authors: [{ name: 'NEXTVISION AI Team' }],
    robots: 'index, follow',
    openGraph: {
      title: `${pageTitle} - ${siteTitle}`,
      description,
      type: 'website',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      siteName: siteTitle,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${pageTitle} - ${siteTitle}`,
      description,
      creator: '@nextvisionai',
    },
    alternates: {
      canonical: `https://nextvision.ai/${locale}/nft-challenge`,
      languages: {
        'vi': 'https://nextvision.ai/vi/nft-challenge',
        'en': 'https://nextvision.ai/en/nft-challenge',
        'x-default': 'https://nextvision.ai/en/nft-challenge',
      },
    },
  };
}

export default function NftChallengePage({ params }: NftChallengePageProps) {
  return <NftChallengePageClient params={params} />;
}
