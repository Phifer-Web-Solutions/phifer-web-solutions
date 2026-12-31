/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}

interface ImportMetaEnv {
  readonly VITE_SANITY_PROJECT_ID: string;
  readonly VITE_SANITY_DATASET: string;
  readonly VITE_SANITY_API_VERSION: string;
  readonly VITE_GA_MEASUREMENT_ID: string;
  readonly VITE_FORMSPREE_ENDPOINT: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Per-project head tags, fetched from Sanity at build time (vite.config.ts)
// Build-time search/share meta for project pages and Sanity-created pages, keyed by path
declare const __PROJECT_META__: Record<string, { title: string; description: string; image?: string; imageAlt?: string; kind?: 'project' | 'page' }>;
