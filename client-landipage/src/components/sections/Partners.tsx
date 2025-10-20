'use client';

import React from 'react';
import { useTranslation } from 'react-i18next';

const Partners = () => {
  const { t } = useTranslation();
  const partners = [
    { name: 'VietVoice Media', logo: '/images/partners/vietvoice-media.png' },
    { name: 'eHall Atlanta', logo: '/images/partners/ehall-atlanta.png' },
    { name: 'GoodGo', logo: '/images/partners/goodgo.png' },
    { name: 'NextVisions AI', logo: '/images/partners/nextvisions-ai.png' },
  ];

  // Partner logo component with 16:9 aspect ratio
  const PartnerLogo = ({ name, logo }: { name: string; logo: string }) => (
    <div className="relative">
      <div className="relative w-48 aspect-[16/9] overflow-hidden">
        <img
          src={logo}
          alt={`${name} logo`}
          className="w-full h-full object-contain p-4"
          loading="lazy"
        />
      </div>
    </div>
  );

  return (
    <section className="py-20 bg-gray-900/50 relative">

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            {t('partners.title.line1')}{' '}
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              {t('partners.title.line2')}
            </span>
          </h2>
          <p className="text-lg text-gray-300 max-w-2xl mx-auto">
            {t('partners.subtitle')}
          </p>
        </div>

        {/* Partners grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 justify-items-center">
          {partners.map((partner, index) => (
            <div
              key={index}
              className="flex justify-center items-center"
            >
              <PartnerLogo name={partner.name} logo={partner.logo} />
            </div>
          ))}
        </div>

        {/* Additional partners text */}
        <div className="mt-12 text-center">
          <p className="text-gray-400 mb-4">{t('partners.additionalText')}</p>
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            {(t('partners.technologies', { returnObjects: true }) as string[]).map((tech: string, index: number) => (
              <span
                key={index}
                className="px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-full text-gray-300 hover:text-white hover:border-blue-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Partners;