'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import LanguageSwitcher from '@/components/ui/LanguageSwitcher';

const Header = () => {
  const { t } = useTranslation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigation = [
    { name: t('navigation.home'), href: '#home' },
    { name: t('navigation.services'), href: '#services' },
    { name: t('navigation.technology'), href: '#technology' },
    { name: t('navigation.portfolio'), href: '#portfolio' },
    { name: t('navigation.about'), href: '#about' },
    { name: t('navigation.partners'), href: '#partners' },
    { name: t('navigation.contact'), href: '#contact' },
  ];

  return (
    <header         className={cn(
      'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
      isScrolled 
        ? 'bg-gray-900/90 backdrop-blur-md shadow-lg border-b border-gray-800' 
        : 'bg-transparent'
    )}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 md:h-20">
          {/* Logo */}
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Image
                src="/images/partners/nextvisions-ai.png"
                alt="Nextvisions AI Logo"
                width={120}
                height={40}
                className="h-8 w-auto object-contain"
                priority
              />
            </div>
          </div>

          {/* Desktop Navigation & Language Switcher */}
          <div className="hidden md:flex items-center space-x-8">
            <nav className="flex items-center space-x-8">
              {navigation.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  className="text-gray-300 hover:text-white transition-colors duration-200 text-sm font-medium"
                >
                  {item.name}
                </a>
              ))}
            </nav>

            {/* Language Switcher */}
            <div className="flex items-center">
              <LanguageSwitcher />
            </div>

            {/* Desktop CTA */}
            <div className="flex items-center space-x-4 ml-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.location.href = 'https://app.nextvisions.ai/en/auth/login'}
              >
                {t('navigation.login')}
              </Button>
              <Button
                size="sm"
                onClick={() => window.location.href = 'https://app.nextvisions.ai/en/auth/register'}
              >
                {t('navigation.getStarted')}
              </Button>
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-gray-900/95 backdrop-blur-md rounded-lg mt-2 border border-gray-800">
              {/* Mobile Logo */}
              <div className="flex items-center px-3 py-2 border-b border-gray-700">
                <Image
                  src="/images/partners/nextvisions-ai.png"
                  alt="Nextvisions AI Logo"
                  width={100}
                  height={32}
                  className="h-6 w-auto object-contain"
                />
              </div>
              {navigation.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-gray-800 transition-colors duration-200"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.name}
                </a>
              ))}

              {/* Language Switcher for Mobile */}
              <div className="px-3 py-2">
                <LanguageSwitcher />
              </div>

              <div className="px-3 py-2 space-y-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => window.location.href = 'https://app.nextvisions.ai/en/auth/login'}
                >
                  {t('navigation.login')}
                </Button>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => window.location.href = 'https://app.nextvisions.ai/en/auth/register'}
                >
                  {t('navigation.getStarted')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;