'use client';

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ArrowRight, Play, Star, Users, Zap, Shield } from 'lucide-react';

const Hero = () => {
  const { t } = useTranslation();
  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Dark gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-transparent to-purple-900/20" />
      
      {/* 3D Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse-3d" />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="w-[600px] h-[600px] animate-orbit">
            <div className="absolute top-0 left-0 w-4 h-4 bg-blue-400 rounded-full glow" />
          </div>
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          {/* Badge */}
          <div className="inline-flex items-center px-4 py-2 mb-8 bg-primary-100 text-primary-800 rounded-full text-sm font-medium animate-fade-in">
            <Star className="w-4 h-4 mr-2" />
            {t('hero.badge')}
          </div>

          {/* Main heading */}
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 animate-slide-up text-glow">
            {t('hero.title.line1')}{' '}
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent animate-gradient">
              {t('hero.title.line2')}
            </span>{' '}
            {t('hero.title.line3')}
          </h1>

          {/* Subtitle */}
          <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-4xl mx-auto leading-relaxed animate-slide-up delay-200">
            <strong>{t('hero.subtitle.line1')}</strong><br/>
            {t('hero.subtitle.line2')}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 animate-slide-up delay-300">
            <Button
              size="xl"
              className="text-lg px-8 py-4"
              onClick={() => window.location.href = 'https://app.nextvisions.ai/en/auth/register'}
            >
              {t('hero.cta.primary')}
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button variant="outline" size="xl" className="text-lg px-8 py-4">
              <Play className="mr-2 w-5 h-5" />
              {t('hero.cta.secondary')}
            </Button>
          </div>

          {/* Social proof */}
          <div className="animate-slide-up delay-500">
            <p className="text-sm text-gray-400 mb-6">
              {t('hero.socialProof')}
            </p>
            
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-3xl mx-auto">
              <div className="flex flex-col items-center">
                <div className="flex items-center justify-center w-12 h-12 bg-primary-100 rounded-full mb-3">
                  <Zap className="w-6 h-6 text-primary-600" />
                </div>
                <div className="text-2xl font-bold text-white">70%</div>
                <div className="text-sm text-gray-400">{t('hero.stats.costSavings')}</div>
              </div>

              <div className="flex flex-col items-center">
                <div className="flex items-center justify-center w-12 h-12 bg-primary-100 rounded-full mb-3">
                  <Users className="w-6 h-6 text-primary-600" />
                </div>
                <div className="text-2xl font-bold text-white">5+</div>
                <div className="text-sm text-gray-400">{t('hero.stats.services')}</div>
              </div>

              <div className="flex flex-col items-center">
                <div className="flex items-center justify-center w-12 h-12 bg-primary-100 rounded-full mb-3">
                  <Shield className="w-6 h-6 text-primary-600" />
                </div>
                <div className="text-2xl font-bold text-white">100%</div>
                <div className="text-sm text-gray-400">{t('hero.stats.copyright')}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 border-2 border-gray-400 rounded-full p-1">
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
        </div>
      </div>
    </section>
  );
};

export default Hero;