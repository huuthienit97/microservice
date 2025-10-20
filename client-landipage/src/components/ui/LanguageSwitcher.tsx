'use client';

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Language {
  code: string;
  name: string;
}

const languages: Language[] = [
  {
    code: 'en',
    name: 'English',
  },
  {
    code: 'vi',
    name: 'Tiếng Việt',
  },
];

const LanguageSwitcher = () => {
  const { i18n, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<Language>(languages[0]);

  useEffect(() => {
    // Set initial language based on i18n
    const currentLang = languages.find(lang => lang.code === i18n.language) || languages[0];
    setCurrentLanguage(currentLang);
  }, [i18n.language]);

  const handleLanguageChange = async (language: Language) => {
    try {
      await i18n.changeLanguage(language.code);
      setCurrentLanguage(language);
      setIsOpen(false);

      // Optional: Save language preference to localStorage
      localStorage.setItem('i18nextLng', language.code);
    } catch (error) {
      console.error('Error changing language:', error);
    }
  };

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.language-switcher')) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative language-switcher">
      {/* Language Switcher Button */}
      <button
        onClick={toggleDropdown}
        className={cn(
          'group relative flex items-center gap-1 px-2 py-1.5',
          'bg-transparent hover:bg-gray-800/50',
          'rounded-md transition-all duration-300',
          'text-gray-300 hover:text-white',
          'focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2 focus:ring-offset-gray-900',
          'hover:shadow-lg hover:shadow-blue-500/20',
          isOpen && 'bg-gray-800/70 text-white'
        )}
        aria-label={t('language.current')}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        {/* Current Language Display */}
        <div className="flex items-center gap-1.5">
          <span className="hidden lg:block text-sm font-medium">
            {currentLanguage.name}
          </span>
          <span className="lg:hidden text-sm font-medium">
            {currentLanguage.code.toUpperCase()}
          </span>
          <Globe className="w-3.5 h-3.5 opacity-70" />
        </div>

        {/* Dropdown Arrow */}
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 transition-transform duration-200',
            isOpen && 'rotate-180'
          )}
        />

        {/* Hover Effect */}
        <div className="absolute inset-0 rounded-md bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className={cn(
            'absolute right-0 mt-1 w-40',
            'bg-gray-800/95 backdrop-blur-md',
            'border border-gray-700/50',
            'rounded-lg shadow-xl shadow-black/50',
            'z-50 animate-in fade-in-0 zoom-in-95 duration-200',
            'overflow-hidden'
          )}
          role="listbox"
          aria-label={t('language.switcher')}
        >
          {languages.map((language) => (
            <button
              key={language.code}
              onClick={() => handleLanguageChange(language)}
              className={cn(
                'w-full flex items-center gap-2 px-3 py-2',
                'text-left transition-all duration-200',
                'hover:bg-gray-700/70 hover:text-white',
                'focus:bg-gray-700/70 focus:text-white focus:outline-none',
                'group relative',
                currentLanguage.code === language.code && 'bg-blue-500/20 text-blue-300'
              )}
              role="option"
              aria-selected={currentLanguage.code === language.code}
            >
              {/* Language Name */}
              <div className="flex items-center gap-2 flex-1">
                <span className="text-sm font-medium">
                  {language.name}
                </span>
              </div>

              {/* Selected Indicator */}
              {currentLanguage.code === language.code && (
                <Check className="w-3.5 h-3.5 text-blue-400" />
              )}

              {/* Hover Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-transform duration-200" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
