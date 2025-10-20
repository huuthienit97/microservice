'use client';

import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Trophy,
  Printer,
  Play,
  Store,
  ExternalLink,
  Award
} from 'lucide-react';

const Portfolio = () => {
  const { t } = useTranslation();

  const projects = [
    {
      icon: Trophy,
      title: t('portfolio.projects.0.title'),
      subtitle: t('portfolio.projects.0.subtitle'),
      description: t('portfolio.projects.0.description'),
      features: t('portfolio.projects.0.features', { returnObjects: true }) as string[],
      stats: { value: t('portfolio.projects.0.stats.value'), label: t('portfolio.projects.0.stats.label') },
      status: t('portfolio.projects.0.status'),
      category: t('portfolio.projects.0.category')
    },
    {
      icon: Printer,
      title: t('portfolio.projects.1.title'),
      subtitle: t('portfolio.projects.1.subtitle'),
      description: t('portfolio.projects.1.description'),
      features: t('portfolio.projects.1.features', { returnObjects: true }) as string[],
      stats: { value: t('portfolio.projects.1.stats.value'), label: t('portfolio.projects.1.stats.label') },
      status: t('portfolio.projects.1.status'),
      category: t('portfolio.projects.1.category')
    },
    {
      icon: Play,
      title: t('portfolio.projects.2.title'),
      subtitle: t('portfolio.projects.2.subtitle'),
      description: t('portfolio.projects.2.description'),
      features: t('portfolio.projects.2.features', { returnObjects: true }) as string[],
      stats: { value: t('portfolio.projects.2.stats.value'), label: t('portfolio.projects.2.stats.label') },
      status: t('portfolio.projects.2.status'),
      category: t('portfolio.projects.2.category')
    },
    {
      icon: Store,
      title: t('portfolio.projects.3.title'),
      subtitle: t('portfolio.projects.3.subtitle'),
      description: t('portfolio.projects.3.description'),
      features: t('portfolio.projects.3.features', { returnObjects: true }) as string[],
      stats: { value: t('portfolio.projects.3.stats.value'), label: t('portfolio.projects.3.stats.label') },
      status: t('portfolio.projects.3.status'),
      category: t('portfolio.projects.3.category')
    }
  ];

  return (
    <section id="portfolio" className="py-20 bg-gradient-to-br from-gray-950 via-gray-900/95 to-gray-800 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/10 via-transparent to-blue-900/10" />
        <div className="absolute top-20 right-10 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 left-10 w-72 h-72 bg-blue-500/5 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Section header */}
        <div className="text-center mb-20">
          <div className="inline-flex items-center px-6 py-3 mb-6 bg-gradient-to-r from-purple-500/20 to-blue-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full text-sm font-medium text-purple-300">
            <Award className="w-4 h-4 mr-2" />
            {t('portfolio.badge')}
          </div>

          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 text-glow">
            {t('portfolio.title.line1')}{' '}
            <span className="bg-gradient-to-r from-purple-400 via-blue-400 to-cyan-400 bg-clip-text text-transparent animate-gradient">
              {t('portfolio.title.line2')}
            </span>
          </h2>

          <p className="text-xl md:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
            {t('portfolio.subtitle')}
          </p>
        </div>

        {/* Portfolio horizontal scroll */}
        <div className="relative overflow-hidden mb-16">
          {/* Scroll container */}
          <div className="overflow-x-auto scrollbar-hide pb-4 scroll-snap-x" id="portfolio-scroll">
            <div className="flex gap-6 w-max px-4 md:px-0">
              {projects.map((project, index) => (
                <div
                  key={index}
                  className="group relative overflow-hidden flex-shrink-0 w-96 md:w-80 lg:w-96 scroll-snap-center"
                >
                  {/* Card */}
                  <div 
                    className="relative p-8 h-full rounded-2xl border border-gray-700/50 hover:border-purple-500/50 bg-gradient-to-br from-gray-800/40 to-gray-900/60 backdrop-blur-sm hover:from-gray-800/60 hover:to-gray-900/80 transition-all duration-500 hover:shadow-2xl hover:shadow-purple-500/20 hover:-translate-y-2 transform cursor-pointer min-h-[400px] flex flex-col justify-between"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    
                    {/* Glow effect */}
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-500/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    
                    {/* Header */}
                    <div className="relative">
                      {/* Status badge */}
                      <div className="flex justify-between items-start mb-6">
                        <div className="inline-flex p-4 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 group-hover:from-purple-500/30 group-hover:to-blue-500/30 transition-all duration-300 group-hover:scale-110 transform">
                          <project.icon className="w-8 h-8 text-purple-400 group-hover:text-purple-300 transition-colors duration-300" />
                        </div>
                        <span className="px-3 py-1 bg-green-500/20 text-green-400 text-xs font-medium rounded-full border border-green-500/30">
                          {project.status}
                        </span>
                      </div>
                      
                      {/* Title & Category */}
                      <div className="mb-4">
                        <div className="text-xs text-gray-500 mb-1 uppercase tracking-wider">{project.category}</div>
                        <h3 className="text-2xl font-bold text-white group-hover:text-purple-100 transition-colors duration-300 leading-tight">
                          {project.title}
                        </h3>
                        <p className="text-purple-400 font-medium text-sm mt-1">{project.subtitle}</p>
                      </div>
                      
                      <p className="text-gray-400 group-hover:text-gray-300 leading-relaxed text-sm transition-colors duration-300 mb-6">
                        {project.description}
                      </p>
                    </div>

                    {/* Features & Stats */}
                    <div className="relative">
                      {/* Stats highlight */}
                      <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-lg p-4 mb-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                              {project.stats.value}
                            </div>
                            <div className="text-gray-400 text-sm">{project.stats.label}</div>
                          </div>
                          <div className="opacity-60">
                            <ExternalLink className="w-5 h-5 text-purple-400" />
                          </div>
                        </div>
                      </div>

                      {/* Features */}
                      <div className="space-y-2 mb-6">
                        {project.features.map((feature, idx) => (
                          <div key={idx} className="flex items-center text-sm">
                            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mr-3 flex-shrink-0" />
                            <span className="text-gray-500 group-hover:text-gray-400 transition-colors duration-300">
                              {feature}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Hover indicator */}
                      <div className="relative">
                        <div className="w-full h-1 bg-gray-700 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
                        </div>
                        
                        {/* Project number */}
                        <div className="absolute -top-6 right-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <span className="text-xs text-purple-400 font-mono">#{String(index + 1).padStart(2, '0')}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scroll indicators */}
          <div className="flex justify-center mt-8 space-x-3">
            {Array.from({ length: Math.ceil(projects.length / 2) }).map((_, index) => (
              <button
                key={index}
                className="group relative"
                onClick={() => {
                  const container = document.getElementById('portfolio-scroll');
                  const scrollAmount = container?.scrollWidth || 0;
                  const targetScroll = (scrollAmount / Math.ceil(projects.length / 2)) * index;
                  container?.scrollTo({ left: targetScroll, behavior: 'smooth' });
                }}
              >
                <div className="w-3 h-3 rounded-full bg-gray-600/50 group-hover:bg-purple-500/80 transition-all duration-300 group-hover:scale-125 transform" />
                <div className="absolute inset-0 w-3 h-3 rounded-full bg-purple-500/20 scale-0 group-hover:scale-150 transition-transform duration-300" />
              </button>
            ))}
          </div>

          {/* Mobile scroll hint */}
          <div className="md:hidden flex items-center justify-center mt-6 text-gray-500 text-sm">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
            </svg>
{t('portfolio.mobileHint')}
            <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </div>

          {/* Navigation arrows - Hidden on mobile */}
          <button
            className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 w-12 h-12 bg-gray-800/80 hover:bg-gray-700/80 backdrop-blur-sm border border-gray-600 hover:border-purple-500/50 rounded-full items-center justify-center text-gray-400 hover:text-purple-400 transition-all duration-300 shadow-lg opacity-80 hover:opacity-100 hover:scale-110 transform"
            onClick={() => {
              const container = document.getElementById('portfolio-scroll');
              container?.scrollBy({ left: -384, behavior: 'smooth' });
            }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 w-12 h-12 bg-gray-800/80 hover:bg-gray-700/80 backdrop-blur-sm border border-gray-600 hover:border-purple-500/50 rounded-full items-center justify-center text-gray-400 hover:text-purple-400 transition-all duration-300 shadow-lg opacity-80 hover:opacity-100 hover:scale-110 transform"
            onClick={() => {
              const container = document.getElementById('portfolio-scroll');
              container?.scrollBy({ left: 384, behavior: 'smooth' });
            }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Portfolio stats */}
        <div className="mt-20 pt-16 border-t border-gray-800/50">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent mb-2">
                4+
              </div>
              <div className="text-gray-400 text-sm">{t('portfolio.stats.majorProjects')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent mb-2">
                $300K+
              </div>
              <div className="text-gray-400 text-sm">{t('portfolio.stats.prizes')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent mb-2">
                1M+
              </div>
              <div className="text-gray-400 text-sm">{t('portfolio.stats.users')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent mb-2">
                50K+
              </div>
              <div className="text-gray-400 text-sm">{t('portfolio.stats.nftsCreated')}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Portfolio;