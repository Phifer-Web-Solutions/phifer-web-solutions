import { useHead } from '@unhead/vue';
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const siteUrl = import.meta.env.VITE_SITE_URL || 'https://phiferwebsolutions.com';
const siteName = 'Phifer Web Solutions';
// New file name when the image changes, so Facebook and others fetch it fresh.
const defaultImage = `${siteUrl}/og-image-2026-12b.png`;
const defaultImageAlt = 'Phifer Web Solutions: Finally, a website your organization can rely on. Web design, building, and maintenance for mission-driven nonprofits, churches, and local businesses.';

const pageMeta: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Home',
    description: 'Web design and maintenance for mission-driven nonprofits, churches, and local businesses. Clear, honest pricing. No fluff — just a website that works and stays working.',
  },
  '/about': {
    title: 'About',
    description: 'Eric Phifer builds websites for mission-driven nonprofits, churches, and local businesses — then keeps them running. Based in Fruita, CO. One person, start to finish. No middlemen, no surprises.',
  },
  '/contact': {
    title: 'Contact',
    description: 'Ready to talk about your website? Tell me about your organization. No sales pitch — just an honest conversation about what you need and whether we\'re a fit.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy',
    description: 'How Phifer Web Solutions collects, uses, and protects your personal information.',
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions',
    description: 'Terms of use for the Phifer Web Solutions website.',
  },
  '/accessibility': {
    title: 'Accessibility Statement',
    description: 'Our commitment to digital accessibility and the standards we follow.',
  },
  '/portfolio': {
    title: 'Portfolio',
    description: 'Real websites built and maintained for mission-driven nonprofits, churches, and local businesses. Each project is scoped to the client\'s goals, not inflated to add cost.',
  },
  '/your-story': {
    title: 'Share Your Story',
    description: 'Tell me about your experience working with Phifer Web Solutions.',
  },
};

const schemaJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  'name': siteName,
  'legalName': 'Eric Phifer LLC',
  'url': siteUrl,
  'email': 'hello@phiferwebsolutions.com',
  'description': 'Web design and maintenance for mission-driven nonprofits, churches, and local businesses.',
  'image': defaultImage,
  'logo': `${siteUrl}/icon-512.png`,
  'address': {
    '@type': 'PostalAddress',
    'addressLocality': 'Fruita',
    'addressRegion': 'CO',
    'postalCode': '81521',
    'addressCountry': 'US',
  },
  'sameAs': [
    'https://www.facebook.com/phiferwebsolutions',
    'https://www.linkedin.com/company/phifer-web-solutions',
  ],
};

export function useSeo() {
  const route = useRoute();

  const meta = computed(() => pageMeta[route.path] || {
    title: siteName,
    description: 'Websites for mission-driven nonprofits, churches, and local businesses — built, maintained, and never abandoned.',
  });

  const fullTitle = computed(() => {
    const t = meta.value.title;
    return t.includes(siteName) ? t : `${t} | ${siteName}`;
  });

  const canonicalUrl = computed(() => `${siteUrl}${route.path === '/' ? '' : route.path}`);

  useHead({
    title: fullTitle,
    link: [
      { rel: 'canonical', href: canonicalUrl },
    ],
    meta: [
      { name: 'description', content: computed(() => meta.value.description) },

      // Open Graph
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: siteName },
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: computed(() => meta.value.description) },
      { property: 'og:url', content: canonicalUrl },
      { property: 'og:image', content: defaultImage },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: defaultImageAlt },
      { property: 'og:locale', content: 'en_US' },

      // Twitter Card
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: fullTitle },
      { name: 'twitter:description', content: computed(() => meta.value.description) },
      { name: 'twitter:image', content: defaultImage },
      { name: 'twitter:image:alt', content: defaultImageAlt },
    ],
    script: [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify(schemaJsonLd),
      },
    ],
  });
}
