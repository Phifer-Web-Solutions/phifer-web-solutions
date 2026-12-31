import { ViteSSG } from 'vite-ssg';
import { createPinia } from 'pinia';
import App from './App.vue';
import routes from './router/routes';
// Fonts served from this site (no Google Fonts request). Each file covers all
// character sets; the browser downloads only the ones a page uses.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './assets/styles/main.css';

export const createApp = ViteSSG(
  App,
  {
    routes,
    scrollBehavior(_to, _from, savedPosition) {
      return savedPosition || { top: 0 };
    },
  },
  ({ app, router, isClient, initialState }) => {
    const pinia = createPinia();
    app.use(pinia);

    // Prerendered Sanity content: the build saves store state into the page and
    // the browser starts from it, so the HTML and the live app match.
    if (import.meta.env.SSR) initialState.pinia = pinia.state.value;
    else if (initialState.pinia) pinia.state.value = initialState.pinia;

    // vite-ssg automatically installs @unhead/vue — no manual createHead() needed

    // Space key → activate links (keyboard accessibility, client only)
    if (isClient) {
      // Metricool: index.html counts the first page load; count later in-app navigations here
      let firstNav = true;
      router.afterEach((to, from) => {
        if (firstNav) { firstNav = false; return; }
        if (to.path === from.path) return;
        if (to.query.ref) return; // private links (e.g. Your Story ?ref=) never go to Metricool
        (window as any).beTracker?.t({ hash: 'b2a422fa97b8da6930b2d6939e62d8f2' });
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === ' ' && e.target instanceof HTMLAnchorElement) {
          e.preventDefault();
          e.target.click();
        }
      });
    }
  },
);
