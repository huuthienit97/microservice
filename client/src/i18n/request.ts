import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async ({ requestLocale }) => {
  // Get locale from the request
  const locale = await requestLocale;
  
  // Validate locale
  if (!locale || !['en', 'vi'].includes(locale)) {
    return {
      locale: 'en',
      messages: (await import(`../messages/en.json`)).default
    };
  }
  
  // Load messages for the requested locale
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default
  };
});