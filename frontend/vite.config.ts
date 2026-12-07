import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Where `/api` requests go when the app calls the API on its own origin (VITE_API_URL unset).
  const apiProxy = {
    '/api': {
      target: env.VITE_PROXY_TARGET || env.VITE_API_URL || 'http://127.0.0.1:8000',
      changeOrigin: true,
      secure: false,
    },
  };

  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false, // registered in src/main.tsx so updates apply right away
        includeAssets: ['Logo/Hero_Logo.png'],
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          // Keep the precache to the app shell: no link-preview/email images, and none of the
          // per-page HTML files that scripts/prerender-seo.mjs writes after the build.
          globIgnores: ['og/**', 'email/**', '*/**/index.html', '404.html'],
          // Let these load from the server, not as the app shell.
          navigateFallbackDenylist: [/^\/(sitemap\.xml|robots\.txt)$/, /^\/(og|email|images|Logo)\//],
        },
        manifest: {
          name: 'Crystal Readymade Garments',
          short_name: 'Crystal Readymade',
          description: 'Everyday clothing and school uniforms from Gulmandi, Chhatrapati Sambhajinagar',
          theme_color: '#e05b7a',
          background_color: '#ffffff',
          display: 'standalone',
          start_url: '/',
          icons: [
            {
              src: 'Logo/Hero_Logo.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'Logo/Hero_Logo.png',
              sizes: '512x512',
              type: 'image/png',
            },
          ],
        },
      }),
    ],
    optimizeDeps: {
      exclude: ['lucide-react'],
    },
    server: {
      proxy: apiProxy,
    },
    preview: {
      port: Number(process.env.PORT) || 4173,
      host: '0.0.0.0',
      proxy: apiProxy,
      allowedHosts: [
        'www.crystalreadymades.com',
        'crystalreadymades.com',
        '.ngrok-free.dev',
        '.ngrok-free.app',
      ],
    },
  };
});
