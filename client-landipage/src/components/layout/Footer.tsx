'use client';

import React from 'react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import {
  Mail,
  Phone,
  MapPin,
  Facebook,
  Twitter,
  Linkedin,
  Github,
  ExternalLink
} from 'lucide-react';

const Footer = () => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    product: [
      { name: t('footer.sections.product.links.0'), href: '#services' },
      { name: t('footer.sections.product.links.1'), href: '#technology' },
      { name: t('footer.sections.product.links.2'), href: '#portfolio' },
      { name: t('footer.sections.product.links.3'), href: '#docs' },
    ],
    company: [
      { name: t('footer.sections.company.links.0'), href: '#about' },
      { name: t('footer.sections.company.links.1'), href: '#partners' },
      { name: t('footer.sections.company.links.2'), href: '#careers' },
      { name: t('footer.sections.company.links.3'), href: '#blog' },
    ],
    support: [
      { name: t('footer.sections.support.links.0'), href: '#support' },
      { name: t('footer.sections.support.links.1'), href: '#contact' },
      { name: t('footer.sections.support.links.2'), href: '#community' },
      { name: t('footer.sections.support.links.3'), href: '#tutorials' },
    ],
    legal: [
      { name: t('footer.sections.legal.links.0'), href: '#privacy' },
      { name: t('footer.sections.legal.links.1'), href: '#terms' },
      { name: t('footer.sections.legal.links.2'), href: '#nft-rights' },
      { name: t('footer.sections.legal.links.3'), href: '#gdpr' },
    ]
  };

  const socialLinks = [
    { name: t('footer.social.facebook'), icon: Facebook, href: '#facebook' },
    { name: t('footer.social.twitter'), icon: Twitter, href: '#twitter' },
    { name: t('footer.social.linkedin'), icon: Linkedin, href: '#linkedin' },
    { name: t('footer.social.github'), icon: Github, href: '#github' },
  ];

  return (
    <footer className="bg-secondary-900 text-secondary-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main footer content */}
        <div className="py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8">
            {/* Company info */}
            <div className="lg:col-span-2">
              <div className="mb-6">
                <Image
                  src="/images/partners/nextvisions-ai.png"
                  alt="Nextvisions AI Logo"
                  width={150}
                  height={50}
                  className="h-10 w-auto object-contain"
                />
              </div>

              <p className="text-secondary-300 mb-6 leading-relaxed">
                {t('footer.brand.description')}
              </p>

              {/* Contact info */}
              <div className="space-y-3">
                <div className="flex items-center">
                  <Mail className="w-5 h-5 mr-3 text-primary-400" />
                  <span className="text-secondary-300">{t('footer.contact.email')}</span>
                </div>
                <div className="flex items-center">
                  <Phone className="w-5 h-5 mr-3 text-primary-400" />
                  <span className="text-secondary-300">{t('footer.contact.phone')}</span>
                </div>
                <div className="flex items-center">
                  <MapPin className="w-5 h-5 mr-3 text-primary-400" />
                  <span className="text-secondary-300">{t('footer.contact.address')}</span>
                </div>
              </div>
            </div>

            {/* Footer links */}
            <div>
              <h4 className="text-lg font-semibold mb-4 text-white">{t('footer.sections.product.title')}</h4>
              <ul className="space-y-2">
                {footerLinks.product.map((link) => (
                  <li key={link.name}>
                    <a
                      href={link.href}
                      className="text-secondary-300 hover:text-primary-400 transition-colors duration-200 flex items-center group"
                    >
                      {link.name}
                      <ExternalLink className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-4 text-white">{t('footer.sections.company.title')}</h4>
              <ul className="space-y-2">
                {footerLinks.company.map((link) => (
                  <li key={link.name}>
                    <a
                      href={link.href}
                      className="text-secondary-300 hover:text-primary-400 transition-colors duration-200 flex items-center group"
                    >
                      {link.name}
                      <ExternalLink className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-4 text-white">{t('footer.sections.support.title')}</h4>
              <ul className="space-y-2">
                {footerLinks.support.map((link) => (
                  <li key={link.name}>
                    <a
                      href={link.href}
                      className="text-secondary-300 hover:text-primary-400 transition-colors duration-200 flex items-center group"
                    >
                      {link.name}
                      <ExternalLink className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-4 text-white">{t('footer.sections.legal.title')}</h4>
              <ul className="space-y-2">
                {footerLinks.legal.map((link) => (
                  <li key={link.name}>
                    <a
                      href={link.href}
                      className="text-secondary-300 hover:text-primary-400 transition-colors duration-200 flex items-center group"
                    >
                      {link.name}
                      <ExternalLink className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom footer */}
        <div className="border-t border-secondary-800 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            {/* Copyright */}
            <div className="text-secondary-400 text-sm mb-4 md:mb-0">
              {t('footer.copyright', { year: currentYear })}
            </div>

            {/* Social links */}
            <div className="flex space-x-4">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  className="p-2 bg-secondary-800 hover:bg-secondary-700 rounded-lg transition-colors duration-200 group"
                  aria-label={social.name}
                >
                  <social.icon className="w-5 h-5 text-secondary-400 group-hover:text-primary-400 transition-colors duration-200" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;