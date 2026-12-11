import { defineStore } from 'pinia';
import type { SiteConfig } from '@/types/site';

export const useSiteStore = defineStore('site', {
  state: (): SiteConfig => ({
    name: 'Phifer Web Solutions',
    logo: '',
    darkLogo: '',
    tagline: '',
    contactEmail: 'hello@phiferwebsolutions.com',
    contactPhone: '',
    address: '',
    ctaLabel: 'Get Started',
    ctaUrl: '/contact',
    ctaHeadline: 'Ready to get started?',
    ctaSubtext: "Let's build something great together.",
    ctaFooterLabel: '',
    ctaFooterUrl: '',
    copyrightText: '',
    primaryNav: [
      { label: 'Home', to: '/' },
      { label: 'About', to: '/about' },
      { label: 'Portfolio', to: '/portfolio' },
      { label: 'Contact', to: '/contact' },
    ],
    footerNav: [],
    legalNav: [
      { label: 'Privacy Policy', to: '/privacy-policy' },
      { label: 'Terms & Conditions', to: '/terms-and-conditions' },
      { label: 'Accessibility Statement', to: '/accessibility' },
    ],
    socialLinks: [],
  }),
});
