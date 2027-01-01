import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { writeFileSync } from 'node:fs';

const sanityProjectId = process.env.VITE_SANITY_PROJECT_ID || 'hq416ys1';
const sanityDataset = process.env.VITE_SANITY_DATASET || 'production';

type ProjectMeta = { title: string; description: string; image?: string; imageAlt?: string; kind?: 'project' | 'page' };

const siteUrl = 'https://phiferwebsolutions.com';

// Pages with their own route component; any other published Sanity page is served by SanityPage at /<slug>
const fixedPageSlugs = ['/', '/about', '/contact', '/portfolio'];

// Filled while fetching meta; reused for prerendering and the sitemap
let sanityPagePaths: string[] = [];
let prerenderedRoutes: string[] = [];

// Shorten a long project description to a search-friendly length, at a word boundary.
function shorten(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:—–-]+$/, '')}…`;
}

// Build-time reads use Sanity's live API (not the CDN) so a rebuild right after a publish sees it.
// Per-project titles, descriptions and share images, baked into each prerendered project page.
// A project's Sanity edits reach these tags on the next deploy.
async function fetchProjectMeta(): Promise<Record<string, ProjectMeta>> {
  sanityPagePaths = [];
  const fields = '"slug": slug.current, title, category, description, metaDescription, imageAlt, "image": image.asset->url, "imageWidth": image.asset->metadata.dimensions.width';
  const query = `{"cases": *[_type == "caseStudy" && !(_id in path("drafts.**")) && defined(slug.current)]{${fields}}, "team": *[_type == "teamProject" && !(_id in path("drafts.**")) && defined(slug.current)]{${fields}}, "pages": *[_type == "page" && !(_id in path("drafts.**")) && defined(slug.current) && !(slug.current in ${JSON.stringify(fixedPageSlugs)})]{"slug": slug.current, title, seoTitle, seoDescription}}`;
  try {
    const res = await fetch(`https://${sanityProjectId}.api.sanity.io/v2024-01-01/data/query/${sanityDataset}?query=${encodeURIComponent(query)}`);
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
    // Sanity-created pages (service pages etc.): search title and description from the page's own fields
    for (const pg of result?.pages || []) {
      if (!pg.slug || !pg.title) continue;
      const path = pg.slug.startsWith('/') ? pg.slug : `/${pg.slug}`;
      sanityPagePaths.push(path);
      meta[path] = {
        title: pg.seoTitle || pg.title,
        description: shorten(pg.seoDescription || `${pg.title}: web design and maintenance from Phifer Web Solutions in Fruita, CO.`),
        kind: 'page',
      };
    }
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
        const base = `https://${projectId}.api.sanity.io/v2024-01-01/data/query/${dataset}`;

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
      prerenderedRoutes = [...staticRoutes, ...sanityPagePaths, ...dynamicRoutes];
      if (sanityPagePaths.length) console.log(`[SSG] Prerendering ${sanityPagePaths.length} Sanity page routes: ${sanityPagePaths.join(', ')}`);
      return [...prerenderedRoutes, '/404'];
    },
    // Sitemap from the routes actually prerendered, so new projects and pages are listed automatically
    onFinished() {
      const skip = new Set(['/your-story']); // private client form, reached from emails
      const urls = prerenderedRoutes
        .filter((r) => !skip.has(r))
        .map((r) => `  <url><loc>${siteUrl}${r === '/' ? '' : r}</loc></url>`)
        .join('\n');
      writeFileSync(
        fileURLToPath(new URL('./dist/sitemap.xml', import.meta.url)),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      );
      console.log(`[SSG] sitemap.xml written with ${prerenderedRoutes.length - 1} URLs`);
    },
  },
}));
