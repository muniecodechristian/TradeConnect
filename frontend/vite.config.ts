import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const clerkPublishableKey =
    env.VITE_CLERK_PUBLISHABLE_KEY?.trim()
    || env.CLERK_PUBLISHABLE_KEY?.trim()
    || process.env.VITE_CLERK_PUBLISHABLE_KEY?.trim()
    || process.env.CLERK_PUBLISHABLE_KEY?.trim()
    || '';

  return {
    define: clerkPublishableKey
      ? { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify(clerkPublishableKey) }
      : undefined,
    plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: true },
      includeAssets: ['favicon.svg', 'pwa-icon.svg'],
      manifest: {
        name: 'TradeConnect — Journal de trading',
        short_name: 'TradeConnect',
        description: 'Journal de trading et outils d’analyse pour progresser avec discipline.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#090c12',
        theme_color: '#090c12',
        categories: ['finance', 'productivity'],
        icons: [
          {
            src: '/pwa-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  };
});
