'use client';

import React from 'react';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import {
  CheckCircle,
  Users,
  Target,
  Award,
  TrendingUp,
  Globe,
  Zap,
  Shield
} from 'lucide-react';

const About = () => {
  const { t } = useTranslation();

  const stats = [
    { icon: Users, number: '1000+', label: t('about.stats.artists') },
    { icon: Globe, number: '2+', label: t('about.stats.countries') },
    { icon: Zap, number: '70%', label: t('about.stats.savings') },
    { icon: Shield, number: '100%', label: t('about.stats.protection') },
  ];

  const achievements = t('about.achievements', { returnObjects: true }) as string[];

  return (
    <section id="about" className="py-20 bg-gray-900/50 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
            {t('about.title.line1')}{' '}
            <span className="bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent">
              {t('about.title.line2')}
            </span>
          </h2>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            {t('about.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-20">
          {/* Left content */}
          <div>
            <div className="mb-8">
              <div className="inline-flex items-center px-4 py-2 bg-primary-100 text-primary-800 rounded-full text-sm font-medium mb-4">
                <Award className="w-4 h-4 mr-2" />
                {t('about.badge')}
              </div>

              <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
                {t('about.heading')}
              </h3>

              <p className="text-lg text-gray-300 mb-6 leading-relaxed">
                {t('about.description')}
              </p>

              <div className="space-y-3 mb-8">
                {achievements.map((achievement, index) => (
                  <div key={index} className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-primary-600 mt-0.5 mr-3 flex-shrink-0" />
                    <span className="text-gray-300">{achievement}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button size="lg">
                  {t('about.cta.primary')}
                  <TrendingUp className="ml-2 w-5 h-5" />
                </Button>
                <Button variant="outline" size="lg">
                  {t('about.cta.secondary')}
                </Button>
              </div>
            </div>
          </div>

          {/* Right content - Stats */}
          <div className="grid grid-cols-2 gap-6">
            {stats.map((stat, index) => (
              <div
                key={index}
                className="bg-gray-900/50 backdrop-blur-sm rounded-xl p-6 shadow-lg hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-300 text-center border border-gray-700 hover:border-blue-500/50 transform hover:scale-105"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-100 rounded-full mb-4">
                  <stat.icon className="w-6 h-6 text-primary-600" />
                </div>
                <div className="text-2xl font-bold text-white mb-1">
                  {stat.number}
                </div>
                <div className="text-sm text-gray-400">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Leadership Team */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
              {t('about.team.title')}
            </h3>
            <p className="text-lg text-gray-300 max-w-2xl mx-auto">
              {t('about.team.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl p-6 shadow-lg text-center border border-gray-700 hover:border-blue-500/50 transform hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/20 animate-pulse-3d"
                 style={{ animationDelay: `0s` }}>
              <div className="w-20 h-20 mx-auto mb-4 relative overflow-hidden rounded-full border-2 border-blue-500/30">
                <Image
                  src="/images/shareholders/MrAnthonyLongHuynh.png"
                  alt={t('about.team.members.0.name')}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              </div>
              <h4 className="text-lg font-bold text-white mb-1">{t('about.team.members.0.name')}</h4>
              <p className="text-primary-600 font-medium mb-2">{t('about.team.members.0.role')}</p>
              <p className="text-gray-400 text-sm leading-relaxed">
                {t('about.team.members.0.description')}
              </p>
            </div>

            <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl p-6 shadow-lg text-center border border-gray-700 hover:border-blue-500/50 transform hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/20 animate-pulse-3d"
                 style={{ animationDelay: `0.2s` }}>
              <div className="w-20 h-20 mx-auto mb-4 relative overflow-hidden rounded-full border-2 border-green-500/30">
                <Image
                  src="/images/shareholders/HoNgocHai-Velik.png"
                  alt={t('about.team.members.1.name')}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              </div>
              <h4 className="text-lg font-bold text-white mb-1">{t('about.team.members.1.name')}</h4>
              <p className="text-primary-600 font-medium mb-2">{t('about.team.members.1.role')}</p>
              <p className="text-gray-400 text-sm leading-relaxed">
                {t('about.team.members.1.description')}
              </p>
            </div>

            <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl p-6 shadow-lg text-center border border-gray-700 hover:border-blue-500/50 transform hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/20 animate-pulse-3d"
                 style={{ animationDelay: `0.4s` }}>
              <div className="w-20 h-20 mx-auto mb-4 relative overflow-hidden rounded-full border-2 border-purple-500/30">
                <Image
                  src="/images/shareholders/NguyenThanhTungMark.png"
                  alt={t('about.team.members.2.name')}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              </div>
              <h4 className="text-lg font-bold text-white mb-1">{t('about.team.members.2.name')}</h4>
              <p className="text-primary-600 font-medium mb-2">{t('about.team.members.2.role')}</p>
              <p className="text-gray-400 text-sm leading-relaxed">
                {t('about.team.members.2.description')}
              </p>
            </div>
          </div>
        </div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl p-8 shadow-lg border border-gray-700 hover:border-blue-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/20">
            <div className="flex items-center mb-4">
              <Target className="w-8 h-8 text-primary-600 mr-3" />
              <h3 className="text-xl font-bold text-white">{t('about.mission.title')}</h3>
            </div>
            <p className="text-gray-300 leading-relaxed">
              {t('about.mission.description')}
            </p>
          </div>

          <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl p-8 shadow-lg border border-gray-700 hover:border-blue-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/20">
            <div className="flex items-center mb-4">
              <Zap className="w-8 h-8 text-primary-600 mr-3" />
              <h3 className="text-xl font-bold text-white">{t('about.vision.title')}</h3>
            </div>
            <p className="text-gray-300 leading-relaxed">
              {t('about.vision.description')}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;