'use client';

import { Fragment } from 'react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { Menu, Transition } from '@headlessui/react';
import { ChevronDownIcon, GlobeAltIcon } from '@heroicons/react/24/outline';
import { localeConfig, locales, Locale } from '@/i18n/config';
import { useTranslations } from 'next-intl';

interface LanguageSwitcherProps {
  className?: string;
  variant?: 'default' | 'minimal';
}

export function LanguageSwitcher({ className = '', variant = 'default' }: LanguageSwitcherProps) {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations('Language');
  
  const currentLocale = (typeof params.locale === 'string' && locales.includes(params.locale as Locale)) 
    ? params.locale as Locale 
    : 'en';
  const currentConfig = localeConfig[currentLocale];
  
  const containerClasses = `flex gap-2 ${className}`;
  const menuClasses = `relative inline-block text-left ${className}`;

  const switchLanguage = (newLocale: Locale) => {
    // Replace the locale in the current pathname
    const segments = pathname.split('/');
    if (segments.length > 1) {
      segments[1] = newLocale; // Replace locale segment
    } else {
      segments.push(newLocale);
    }
    const newPath = segments.join('/');
    
    router.push(newPath);
  };

  if (variant === 'minimal') {
    return (
      <div className={containerClasses}>
        {locales.map((locale) => (
          <button
            key={locale}
            onClick={() => switchLanguage(locale)}
            className={`
              px-2 py-1 text-xs rounded transition-colors
              ${currentLocale === locale 
                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-medium' 
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }
            `}
          >
            {locale.toUpperCase()}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={menuClasses}>
      <Menu>
        <Menu.Button className="inline-flex items-center justify-center w-full rounded-md border border-gray-300 dark:border-gray-600 shadow-sm px-4 py-2 bg-white dark:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-blue-400 dark:focus:ring-offset-gray-800 transition-colors duration-200">
          <GlobeAltIcon className="h-4 w-4 mr-2" />
          <span className="hidden sm:inline">{currentConfig.label}</span>
          <span className="sm:hidden">{currentLocale.toUpperCase()}</span>
          <ChevronDownIcon className="h-4 w-4 ml-2" />
        </Menu.Button>

        <Transition
          as={Fragment}
          enter="transition ease-out duration-100"
          enterFrom="transform opacity-0 scale-95"
          enterTo="transform opacity-100 scale-100"
          leave="transition ease-in duration-75"
          leaveFrom="transform opacity-100 scale-100"
          leaveTo="transform opacity-0 scale-95"
        >
          <Menu.Items className="absolute right-0 z-50 mt-2 w-48 origin-top-right rounded-md bg-white dark:bg-gray-800 shadow-lg ring-1 ring-black dark:ring-gray-700 ring-opacity-5 dark:ring-opacity-50 focus:outline-none transition-colors">
            <div className="py-1">
              {locales.map((locale) => {
                const config = localeConfig[locale];
                const isActive = currentLocale === locale;
                
                return (
                  <Menu.Item key={locale}>
                    {({ active }: { active: boolean }) => (
                      <button
                        onClick={() => switchLanguage(locale)}
                        className={`
                          w-full text-left px-4 py-2 text-sm flex items-center transition-colors
                          ${active ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}
                          ${isActive ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-medium' : ''}
                        `}
                      >
                        <span>{config.label}</span>
                        {isActive && (
                          <span className="ml-auto">
                            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </span>
                        )}
                      </button>
                    )}
                  </Menu.Item>
                );
              })}
            </div>
          </Menu.Items>
        </Transition>
      </Menu>
    </div>
  );
}