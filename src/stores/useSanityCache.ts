import { defineStore } from 'pinia';

/**
 * Sanity query results captured while prerendering a page at build time.
 *
 * The build fetches each page's content on the server and stores it here,
 * keyed by query URL. vite-ssg serializes Pinia state into the page, so the
 * browser starts with the same data the HTML was rendered from (no empty
 * flash, no hydration mismatch). useSanity still refetches in the browser
 * on mount, so Sanity edits show up without a rebuild.
 */
export const useSanityCache = defineStore('sanityCache', {
  state: () => ({
    entries: {} as Record<string, unknown>,
  }),
});
