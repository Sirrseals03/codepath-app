import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base so the build works at any path (Firebase Hosting, GitHub Pages, a USB stick...).
export default defineConfig({
  base: './',
  build: {
    // Lessons live in their own chunk: it's large, changes on a different rhythm from the app code,
    // and is precached for offline use either way.
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes('/src/content/') ? 'lessons' : undefined),
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'icons/*.svg', 'workers/*.js'],
      manifest: {
        name: 'CodePath',
        short_name: 'CodePath',
        description: 'Your pocket coding coach: lessons, LeetCode practice and portfolio projects.',
        theme_color: '#4f46e5',
        background_color: '#0d1017',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        globIgnores: ['pyodide/**'],
        // Python runtime (~14 MB) is cached the first time it's used, then works offline.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/pyodide/'),
            handler: 'CacheFirst',
            options: { cacheName: 'pyodide', expiration: { maxEntries: 20 } },
          },
        ],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
});
