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
    title: 'Websites for Nonprofits & Churches | Grand Junction, CO',
    description: 'Web design and maintenance for mission-driven nonprofits, churches, and local businesses in Grand Junction and Western Colorado. Clear pricing, no fluff.',
  },
  '/about': {
    title: 'About Eric Phifer | Web Designer in Fruita, CO',
    description: 'Eric Phifer builds and maintains websites for mission-driven nonprofits, churches, and local businesses. Based in Fruita, CO. One person, start to finish.',
  },
  '/contact': {
    title: 'Contact | Web Design in Grand Junction & Fruita, CO',
    description: 'Tell me about your organization. No sales pitch, just an honest talk about your website and whether we\'re a fit. Fruita, CO, serving Western Colorado.',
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
  'description': 'Web design and maintenance for mission-driven nonprofits, churches, and local businesses in Grand Junction and Western Colorado.',
  'image': defaultImage,
  'logo': `${siteUrl}/icon-512.png`,
  'address': {
    '@type': 'PostalAddress',
    'addressLocality': 'Fruita',
    'addressRegion': 'CO',
    'postalCode': '81521',
    'addressCountry': 'US',
  },
  'areaServed': [
    { '@type': 'City', 'name': 'Grand Junction, CO' },
    { '@type': 'City', 'name': 'Fruita, CO' },
    { '@type': 'AdministrativeArea', 'name': 'Western Colorado' },
  ],
  'openingHoursSpecification': [
    {
      '@type': 'OpeningHoursSpecification',
      'dayOfWeek': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      'opens': '09:00',
      'closes': '17:00',
    },
  ],
  'sameAs': [
    'https://www.facebook.com/phiferwebsolutions',
    'https://www.instagram.com/phiferwebsolutions',
    'https://www.linkedin.com/company/phifer-web-solutions',
  ],
};

export function useSeo() {
  const route = useRoute();

  // Trailing slashes can reach a prerendered page; match it either way
  const path = computed(() => (route.path.length > 1 ? route.path.replace(/\/+$/, '') : route.path));
  const project = computed(() => __PROJECT_META__[path.value]);

  const meta = computed(() => pageMeta[path.value] || (project.value && {
    title: project.value.kind === 'page' ? project.value.title : `${project.value.title} | Portfolio`,
    description: project.value.description,
  }) || {
    title: siteName,
    description: 'Websites for mission-driven nonprofits, churches, and local businesses — built, maintained, and never abandoned.',
  });

  const image = computed(() => project.value?.image || defaultImage);
  const imageAlt = computed(() =>
    project.value?.image
      ? project.value.imageAlt || `${project.value.title}, a website by Phifer Web Solutions`
      : defaultImageAlt
  );

  const fullTitle = computed(() => {
    const t = meta.value.title;
    return t.includes(siteName) ? t : `${t} | ${siteName}`;
  });

  const canonicalUrl = computed(() => `${siteUrl}${path.value === '/' ? '' : path.value}`);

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
      { property: 'og:image', content: image },
      { property: 'og:image:type', content: computed(() => (project.value?.image ? 'image/jpeg' : 'image/png')) },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: imageAlt },
      { property: 'og:locale', content: 'en_US' },

      // Twitter Card
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: fullTitle },
      { name: 'twitter:description', content: computed(() => meta.value.description) },
      { name: 'twitter:image', content: image },
      { name: 'twitter:image:alt', content: imageAlt },
    ],
    script: [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify(schemaJsonLd),
      },
    ],
  });
}
