import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

const sanityProjectId = process.env.VITE_SANITY_PROJECT_ID || 'hq416ys1';
const sanityDataset = process.env.VITE_SANITY_DATASET || 'production';

type ProjectMeta = { title: string; description: string; image?: string; imageAlt?: string };

// Shorten a long project description to a search-friendly length, at a word boundary.
function shorten(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:—–-]+$/, '')}…`;
}

// Per-project titles, descriptions and share images, baked into each prerendered project page.
// A project's Sanity edits reach these tags on the next deploy.
async function fetchProjectMeta(): Promise<Record<string, ProjectMeta>> {
  const fields = '"slug": slug.current, title, category, description, metaDescription, imageAlt, "image": image.asset->url, "imageWidth": image.asset->metadata.dimensions.width';
  const query = `{"cases": *[_type == "caseStudy" && !(_id in path("drafts.**")) && defined(slug.current)]{${fields}}, "team": *[_type == "teamProject" && !(_id in path("drafts.**")) && defined(slug.current)]{${fields}}}`;
  try {
    const res = await fetch(`https://${sanityProjectId}.apicdn.sanity.io/v2024-01-01/data/query/${sanityDataset}?query=${encodeURIComponent(query)}`);
    const { result } = await res.json();
    const meta: Record<string, ProjectMeta> = {};
    const add = (prefix: string, p: any) => {
      if (!p.title) return;
      meta[`${prefix}/${p.slug}`] = {
        title: p.title,
        description: shorten(p.metaDescription || p.description || `${p.title}: ${p.category || 'website'} project by Phifer Web Solutions.`),
        // Small photos enlarge into blurry share cards; those projects keep the site's share image
        image: p.image && p.imageWidth >= 600 ? `${p.image}?w=1200&h=630&fit=crop&fm=jpg&q=80` : undefined,
        imageAlt: p.imageAlt || undefined,
      };
    };
    (result?.cases || []).forEach((p: any) => add('/portfolio', p));
    (result?.team || []).forEach((p: any) => add('/team-projects', p));
    return meta;
  } catch (e) {
    console.warn('[SSG] Failed to fetch project meta, using site defaults:', e);
    return {};
  }
}

export default defineConfig(async () => ({
  define: {
    __PROJECT_META__: JSON.stringify(await fetchProjectMeta()),
  },
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  ssgOptions: {
    script: 'async',
    formatting: 'minify',
    async includedRoutes(paths) {
      // Static routes from the router
      const staticRoutes = [
        '/',
        '/about',
        '/contact',
        '/portfolio',
        '/privacy-policy',
        '/terms-and-conditions',
        '/accessibility',
        '/your-story',
      ];

      // Fetch dynamic project slugs from Sanity at build time
      const projectId = sanityProjectId;
      const dataset = sanityDataset;
      let dynamicRoutes: string[] = [];

      try {
        const base = `https://${projectId}.apicdn.sanity.io/v2024-01-01/data/query/${dataset}`;

        const casesQuery = encodeURIComponent(
          '*[_type == "caseStudy" && !(_id in path("drafts.**"))]{"slug": slug.current}'
        );
        const teamQuery = encodeURIComponent(
          '*[_type == "teamProject" && !(_id in path("drafts.**"))]{"slug": slug.current}'
        );

        const [casesRes, teamRes] = await Promise.all([
          fetch(`${base}?query=${casesQuery}`).then((r) => r.json()),
          fetch(`${base}?query=${teamQuery}`).then((r) => r.json()),
        ]);

        const caseRoutes = (casesRes.result || [])
          .filter((p: any) => p.slug)
          .map((p: any) => `/portfolio/${p.slug}`);

        const teamRoutes = (teamRes.result || [])
          .filter((p: any) => p.slug)
          .map((p: any) => `/team-projects/${p.slug}`);

        dynamicRoutes = [...caseRoutes, ...teamRoutes];
        console.log(`[SSG] Prerendering ${dynamicRoutes.length} dynamic project routes`);
      } catch (e) {
        console.warn('[SSG] Failed to fetch dynamic routes, skipping:', e);
      }

      // '/404' renders the catch-all NotFound page as dist/404.html, which Netlify serves with a 404 status
      return [...staticRoutes, ...dynamicRoutes, '/404'];
    },
  },
}));
