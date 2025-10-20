import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://nextvision.ai';
  
  // Main pages for both locales
  const routes = [
    '',
    '/auth/login',
    '/auth/register',
    '/auth/forgot-password',
    '/dashboard',
  ];
  
  const locales = ['en', 'vi'];
  
  const sitemap: MetadataRoute.Sitemap = [];
  
  // Generate URLs for each locale
  locales.forEach(locale => {
    routes.forEach(route => {
      sitemap.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: route === '' ? 1.0 : route.startsWith('/auth') ? 0.8 : 0.9,
        alternates: {
          languages: {
            'vi': `${baseUrl}/vi${route}`,
            'en': `${baseUrl}/en${route}`,
          },
        },
      });
    });
  });
  
  return sitemap;
}
