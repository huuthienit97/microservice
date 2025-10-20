'use client';

import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Video,
  Mic,
  Baby,
  Music,
  Coins,
  Palette,
  Shield,
  Zap,
  Users,
  BarChart3,
  Lock,
  Globe
} from 'lucide-react';

const Features = () => {
  const { t } = useTranslation();

  const features = [
    {
      icon: Video,
      title: t('features.services.0.title'),
      description: t('features.services.0.description')
    },
    {
      icon: Mic,
      title: t('features.services.1.title'),
      description: t('features.services.1.description')
    },
    {
      icon: Baby,
      title: t('features.services.2.title'),
      description: t('features.services.2.description')
    },
    {
      icon: Music,
      title: t('features.services.3.title'),
      description: t('features.services.3.description')
    },
    {
      icon: Coins,
      title: t('features.services.4.title'),
      description: t('features.services.4.description')
    },
    {
      icon: Palette,
      title: t('features.services.5.title'),
      description: t('features.services.5.description')
    },
    {
      icon: Shield,
      title: t('features.services.6.title'),
      description: t('features.services.6.description')
    },
    {
      icon: Zap,
      title: t('features.services.7.title'),
      description: t('features.services.7.description')
    },
    {
      icon: Globe,
      title: t('features.services.8.title'),
      description: t('features.services.8.description')
    },
    {
      icon: Users,
      title: t('features.services.9.title'),
      description: t('features.services.9.description')
    },
    {
      icon: BarChart3,
      title: t('features.services.10.title'),
      description: t('features.services.10.description')
    },
    {
      icon: Lock,
      title: t('features.services.11.title'),
      description: t('features.services.11.description')
    }
  ];

  return (
    <section id="services" className="py-20 bg-gradient-to-br from-gray-900 via-gray-900/95 to-gray-800 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/10 via-transparent to-purple-900/10" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Section header */}
        <div className="text-center mb-20">
          <div className="inline-flex items-center px-6 py-3 mb-6 bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-sm border border-blue-500/30 rounded-full text-sm font-medium text-blue-300">
            <Zap className="w-4 h-4 mr-2" />
            {t('features.badge')}
          </div>

          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 text-glow">
            {t('features.title.line1')}{' '}
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent animate-gradient">
              {t('features.title.line2')}
            </span>
          </h2>

          <p className="text-xl md:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed mb-8">
            {t('features.subtitle')}
          </p>
          
          {/* Service categories */}
          <div className="flex flex-wrap justify-center gap-4 mt-8">
            {(t('features.categories', { returnObjects: true }) as string[]).map((category: string, index: number) => (
              <span
                key={index}
                className="px-4 py-2 bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-full text-gray-300 text-sm hover:border-blue-500/50 hover:text-blue-300 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20"
              >
                {category}
              </span>
            ))}
          </div>
        </div>

        {/* Features horizontal scroll */}
        <div className="relative overflow-hidden">
          {/* Scroll container */}
          <div className="overflow-x-auto scrollbar-hide pb-4 scroll-snap-x" id="services-scroll">
            <div className="flex gap-6 w-max px-4 md:px-0">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="group relative overflow-hidden flex-shrink-0 w-80 md:w-72 lg:w-80 scroll-snap-center"
                >
                  {/* Card */}
                  <div className="relative p-6 h-full rounded-2xl border border-gray-700/50 hover:border-blue-500/50 bg-gradient-to-br from-gray-800/30 to-gray-900/50 backdrop-blur-sm hover:from-gray-800/50 hover:to-gray-900/70 transition-all duration-500 hover:shadow-2xl hover:shadow-blue-500/20 hover:-translate-y-2 transform cursor-pointer min-h-[320px] flex flex-col justify-between"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                
                {/* Glow effect */}
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                {/* Icon */}
                <div className="relative mb-4">
                  <div className="inline-flex p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 group-hover:from-blue-500/30 group-hover:to-purple-500/30 transition-all duration-300 group-hover:scale-110 transform">
                    <feature.icon className="w-6 h-6 text-blue-400 group-hover:text-blue-300 transition-colors duration-300" />
                  </div>
                </div>
                
                {/* Content */}
                <div className="relative flex-1">
                  <h3 className="text-lg font-bold text-white mb-3 group-hover:text-blue-100 transition-colors duration-300 leading-tight">
                    {feature.title}
                  </h3>
                  
                  <p className="text-gray-400 group-hover:text-gray-300 leading-relaxed text-sm transition-colors duration-300 line-clamp-4">
                    {feature.description}
                  </p>
                </div>

                {/* Hover indicator */}
                <div className="relative mt-4">
                  <div className="w-full h-1 bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
                  </div>
                  
                  {/* Service number */}
                  <div className="absolute -top-6 right-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <span className="text-xs text-blue-400 font-mono">#{String(index + 1).padStart(2, '0')}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
            </div>
          </div>

          {/* Scroll indicators */}
          <div className="flex justify-center mt-8 space-x-3">
            {Array.from({ length: Math.ceil(features.length / 4) }).map((_, index) => (
              <button
                key={index}
                className="group relative"
                onClick={() => {
                  const container = document.getElementById('services-scroll');
                  const scrollAmount = container?.scrollWidth || 0;
                  const targetScroll = (scrollAmount / Math.ceil(features.length / 4)) * index;
                  container?.scrollTo({ left: targetScroll, behavior: 'smooth' });
                }}
              >
                <div className="w-3 h-3 rounded-full bg-gray-600/50 group-hover:bg-blue-500/80 transition-all duration-300 group-hover:scale-125 transform" />
                <div className="absolute inset-0 w-3 h-3 rounded-full bg-blue-500/20 scale-0 group-hover:scale-150 transition-transform duration-300" />
              </button>
            ))}
          </div>

          {/* Mobile scroll hint */}
          <div className="md:hidden flex items-center justify-center mt-6 text-gray-500 text-sm">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
            </svg>
            {t('features.mobileHint')}
            <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </div>

          {/* Navigation arrows - Hidden on mobile */}
          <button
            className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 w-12 h-12 bg-gray-800/80 hover:bg-gray-700/80 backdrop-blur-sm border border-gray-600 hover:border-blue-500/50 rounded-full items-center justify-center text-gray-400 hover:text-blue-400 transition-all duration-300 shadow-lg opacity-80 hover:opacity-100 hover:scale-110 transform"
            onClick={() => {
              const container = document.getElementById('services-scroll');
              container?.scrollBy({ left: -320, behavior: 'smooth' });
            }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 w-12 h-12 bg-gray-800/80 hover:bg-gray-700/80 backdrop-blur-sm border border-gray-600 hover:border-blue-500/50 rounded-full items-center justify-center text-gray-400 hover:text-blue-400 transition-all duration-300 shadow-lg opacity-80 hover:opacity-100 hover:scale-110 transform"
            onClick={() => {
              const container = document.getElementById('services-scroll');
              container?.scrollBy({ left: 320, behavior: 'smooth' });
            }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Statistics section */}
        <div className="mt-20 pt-16 border-t border-gray-800/50">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
                12+
              </div>
              <div className="text-gray-400 text-sm">{t('features.statistics.services')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
                70%
              </div>
              <div className="text-gray-400 text-sm">{t('features.statistics.costSavings')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
                24/7
              </div>
              <div className="text-gray-400 text-sm">{t('features.statistics.support')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
                100%
              </div>
              <div className="text-gray-400 text-sm">{t('features.statistics.security')}</div>
            </div>
          </div>
        </div>

        {/* CTA section */}
        <div className="text-center mt-16">
          <div className="max-w-2xl mx-auto mb-8">
            <h3 className="text-2xl font-bold text-white mb-4">
              {t('features.cta.title')}
            </h3>
            <p className="text-gray-400">
              {t('features.cta.subtitle')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button className="group relative px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl text-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/30 hover:scale-105 transform">
              <span className="relative z-10 flex items-center">
                {t('features.cta.primary')}
                <Zap className="ml-2 w-5 h-5" />
              </span>
              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-400 to-purple-400 opacity-0 group-hover:opacity-20 transition-opacity duration-300" />
            </button>

            <button className="px-8 py-4 border border-gray-600 hover:border-blue-500/50 text-white rounded-xl text-lg font-semibold hover:bg-gray-800/50 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20">
              {t('features.cta.secondary')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;