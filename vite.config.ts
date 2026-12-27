import react from '@vitejs/plugin-react';
import { defineConfig, type Connect, type Plugin } from 'vite';
/// <reference types="vitest/config" />
import { VitePWA } from 'vite-plugin-pwa';

// dev and preview need the same /app/* rewrite that vercel.json does in production
const appRewrite: Connect.NextHandleFunction = (req, _res, next) => {
  const path = req.url?.split('?')[0] ?? '';
  if (/^\/app(\/[^.]*)?$/.test(path)) req.url = '/app/index.html';
  next();
};
const appRoutes: Plugin = {
  name: 'app-routes',
  configureServer: (server) => void server.middlewares.use(appRewrite),
  configurePreviewServer: (server) => void server.middlewares.use(appRewrite),
};

export default defineConfig({
  appType: 'mpa',
  build: { rolldownOptions: { input: { landing: 'index.html', app: 'app/index.html' } } },
  test: { include: ['src/**/*.test.ts'] },
  plugins: [
    appRoutes,
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        globIgnores: ['og.png'],
        navigateFallback: '/app/index.html',
        navigateFallbackAllowlist: [/^\/app/],
      },
      manifest: {
        id: '/app/',
        start_url: '/app/',
        scope: '/app/',
        name: 'حساب الروم',
        short_name: 'الروم',
        lang: 'ar-EG',
        dir: 'rtl',
        display: 'standalone',
        theme_color: '#1c2a8c',
        background_color: '#1c2a8c',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
});
