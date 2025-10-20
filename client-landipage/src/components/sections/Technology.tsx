'use client';

import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Layers,
  Shield,
  Brain,
  Eye,
  MessageCircle,
  Mic2,
  CheckCircle2
} from 'lucide-react';

const Technology = () => {
  const { t } = useTranslation();

  const technologies = [
    {
      icon: Layers,
      title: t('technology.services.0.title'),
      description: t('technology.services.0.description'),
      features: t('technology.services.0.features', { returnObjects: true }) as string[]
    },
    {
      icon: Shield,
      title: t('technology.services.1.title'),
      description: t('technology.services.1.description'),
      features: t('technology.services.1.features', { returnObjects: true }) as string[]
    },
    {
      icon: Brain,
      title: t('technology.services.2.title'),
      description: t('technology.services.2.description'),
      features: t('technology.services.2.features', { returnObjects: true }) as string[]
    },
    {
      icon: Eye,
      title: t('technology.services.3.title'),
      description: t('technology.services.3.description'),
      features: t('technology.services.3.features', { returnObjects: true }) as string[]
    },
    {
      icon: MessageCircle,
      title: t('technology.services.4.title'),
      description: t('technology.services.4.description'),
      features: t('technology.services.4.features', { returnObjects: true }) as string[]
    },
    {
      icon: Mic2,
      title: t('technology.services.5.title'),
      description: t('technology.services.5.description'),
      features: t('technology.services.5.features', { returnObjects: true }) as string[]
    }
  ];

  const stats = [
    { number: '$247.41B', label: t('technology.stats.aiContentMarket'), sublabel: t('technology.stats.aiContentMarketSublabel') },
    { number: '$820.6B', label: t('technology.stats.nftMarket'), sublabel: t('technology.stats.nftMarketSublabel') },
    { number: '38%', label: t('technology.stats.gamingNfts'), sublabel: t('technology.stats.gamingNftsSublabel') },
    { number: '70%', label: t('technology.stats.costReduction'), sublabel: t('technology.stats.costReductionSublabel') },
  ];

  return (
    <section id="technology" className="py-20 bg-gray-950 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
            {t('technology.title.line1')}{' '}
            <span className="bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent">
              {t('technology.title.line2')}
            </span>
          </h2>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            {t('technology.subtitle')}
          </p>
        </div>

        {/* Market Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-2xl md:text-3xl font-bold text-primary-600 mb-1">
                {stat.number}
              </div>
              <div className="text-sm font-medium text-white mb-1">
                {stat.label}
              </div>
              <div className="text-xs text-gray-400">
                {stat.sublabel}
              </div>
            </div>
          ))}
        </div>

        {/* Technologies horizontal scroll */}
        <div className="relative overflow-hidden mb-16">
          {/* Scroll container */}
          <div className="overflow-x-auto scrollbar-hide pb-4 scroll-snap-x" id="technology-scroll">
            <div className="flex gap-6 w-max px-4 md:px-0">
              {technologies.map((tech, index) => (
                <div
                  key={index}
                  className="group relative overflow-hidden flex-shrink-0 w-80 md:w-72 lg:w-80 scroll-snap-center"
                >
                  {/* Card */}
                  <div 
                    className="relative p-6 h-full rounded-2xl border border-gray-700/50 hover:border-blue-500/50 bg-gradient-to-br from-gray-800/30 to-gray-900/50 backdrop-blur-sm hover:from-gray-800/50 hover:to-gray-900/70 transition-all duration-500 hover:shadow-2xl hover:shadow-blue-500/20 hover:-translate-y-2 transform cursor-pointer min-h-[320px] flex flex-col justify-between"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    
                    {/* Glow effect */}
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    
                    {/* Icon & Title */}
                    <div className="relative">
                      <div className="flex items-center mb-4">
                        <div className="inline-flex p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 group-hover:from-blue-500/30 group-hover:to-purple-500/30 transition-all duration-300 group-hover:scale-110 transform mr-4">
                          <tech.icon className="w-6 h-6 text-blue-400 group-hover:text-blue-300 transition-colors duration-300" />
                        </div>
                        <h3 className="text-lg font-bold text-white group-hover:text-blue-100 transition-colors duration-300 leading-tight">
                          {tech.title}
                        </h3>
                      </div>
                      
                      <p className="text-gray-400 group-hover:text-gray-300 leading-relaxed text-sm transition-colors duration-300 mb-4">
                        {tech.description}
                      </p>
                    </div>

                    {/* Features */}
                    <div className="relative">
                      <div className="space-y-2 mb-4">
                        {tech.features.map((feature, idx) => (
                          <div key={idx} className="flex items-center text-sm">
                            <CheckCircle2 className="w-3 h-3 text-green-500 mr-2 flex-shrink-0" />
                            <span className="text-gray-500 group-hover:text-gray-400 transition-colors duration-300 text-xs">
                              {feature}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Hover indicator */}
                      <div className="relative">
                        <div className="w-full h-1 bg-gray-700 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
                        </div>
                        
                        {/* Tech number */}
                        <div className="absolute -top-6 right-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <span className="text-xs text-blue-400 font-mono">#{String(index + 1).padStart(2, '0')}</span>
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
            {Array.from({ length: Math.ceil(technologies.length / 3) }).map((_, index) => (
              <button
                key={index}
                className="group relative"
                onClick={() => {
                  const container = document.getElementById('technology-scroll');
                  const scrollAmount = container?.scrollWidth || 0;
                  const targetScroll = (scrollAmount / Math.ceil(technologies.length / 3)) * index;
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
{t('technology.mobileHint')}
            <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </div>

          {/* Navigation arrows - Hidden on mobile */}
          <button
            className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 w-12 h-12 bg-gray-800/80 hover:bg-gray-700/80 backdrop-blur-sm border border-gray-600 hover:border-blue-500/50 rounded-full items-center justify-center text-gray-400 hover:text-blue-400 transition-all duration-300 shadow-lg opacity-80 hover:opacity-100 hover:scale-110 transform"
            onClick={() => {
              const container = document.getElementById('technology-scroll');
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
              const container = document.getElementById('technology-scroll');
              container?.scrollBy({ left: 320, behavior: 'smooth' });
            }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>


      </div>
    </section>
  );
};

export default Technology;