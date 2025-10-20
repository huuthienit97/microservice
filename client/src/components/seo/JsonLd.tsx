import Script from 'next/script';

interface JsonLdProps {
  data: Record<string, any>;
}

export function JsonLd({ data }: JsonLdProps) {
  return (
    <Script
      id="json-ld"
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data),
      }}
    />
  );
}

// Schema generators
export const generateOrganizationSchema = (locale: string) => {
  const isVietnamese = locale === 'vi';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'NEXTVISION AI',
    alternateName: 'NextVision AI',
    description: isVietnamese 
      ? 'Nền tảng AI tiên tiến cho sản xuất nội dung truyền thông và giải trí, cung cấp giải pháp toàn diện từ video quảng cáo đến âm nhạc và NFTs.'
      : 'Advanced AI platform for media and entertainment content production, providing comprehensive solutions from advertising videos to music and NFTs.',
    url: 'https://nextvision.ai',
    logo: 'https://nextvision.ai/logo.png',
    sameAs: [
      'https://twitter.com/nextvisionai',
      'https://linkedin.com/company/nextvision-ai',
      'https://github.com/nextvision-ai'
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      availableLanguage: ['English', 'Vietnamese']
    }
  };
};

export const generateWebsiteSchema = (locale: string) => {
  const isVietnamese = locale === 'vi';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'NEXTVISION AI',
    description: isVietnamese 
      ? 'Nền tảng AI tiên tiến cho sản xuất nội dung truyền thông và giải trí'
      : 'Advanced AI platform for media and entertainment content production',
    url: 'https://nextvision.ai',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: 'https://nextvision.ai/search?q={search_term_string}'
      },
      'query-input': 'required name=search_term_string'
    },
    inLanguage: locale === 'vi' ? 'vi-VN' : 'en-US',
    publisher: {
      '@type': 'Organization',
      name: 'NEXTVISION AI',
      logo: {
        '@type': 'ImageObject',
        url: 'https://nextvision.ai/logo.png'
      }
    }
  };
};

export const generateSoftwareApplicationSchema = (locale: string) => {
  const isVietnamese = locale === 'vi';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'NEXTVISION AI Platform',
    description: isVietnamese 
      ? 'Nền tảng AI cho sản xuất nội dung media, âm nhạc và NFTs'
      : 'AI platform for media, music and NFT content production',
    url: 'https://nextvision.ai',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web Browser',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      description: isVietnamese ? 'Miễn phí đăng ký' : 'Free to sign up'
    },
    creator: {
      '@type': 'Organization',
      name: 'NEXTVISION AI'
    },
    featureList: isVietnamese 
      ? ['Tạo video quảng cáo AI', 'Sản xuất âm nhạc AI', 'Tạo NFT', 'Xử lý media thông minh']
      : ['AI Video Advertisement Creation', 'AI Music Production', 'NFT Generation', 'Smart Media Processing']
  };
};
