// Configuration-only file - no getRequestConfig here

// Supported locales
export const locales = ['en', 'vi'] as const;
export const defaultLocale = 'en' as const;

export type Locale = typeof locales[number];

// Locale configuration
export const localeConfig = {
  en: {
    label: 'English',
    flag: '🇺🇸',
    direction: 'ltr' as const,
  },
  vi: {
    label: 'Tiếng Việt', 
    flag: '🇻🇳',
    direction: 'ltr' as const,
  },
} as const;

// Validate locale
export function isValidLocale(locale: string): locale is Locale {
  return locales.includes(locale as Locale);
}

// Note: getRequestConfig is now in request.ts to avoid conflicts