import { ViteSSG } from 'vite-ssg';
import { createPinia } from 'pinia';
import App from './App.vue';
import routes from './router/routes';
import './assets/styles/main.css';

export const createApp = ViteSSG(
  App,
  {
    routes,
    scrollBehavior(_to, _from, savedPosition) {
      return savedPosition || { top: 0 };
    },
  },
  ({ app, router, isClient }) => {
    const pinia = createPinia();
    app.use(pinia);

    // vite-ssg automatically installs @unhead/vue — no manual createHead() needed

    // Space key → activate links (keyboard accessibility, client only)
    if (isClient) {
      // Metricool: index.html counts the first page load; count later in-app navigations here
      let firstNav = true;
      router.afterEach((to, from) => {
        if (firstNav) { firstNav = false; return; }
        if (to.path === from.path) return;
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
