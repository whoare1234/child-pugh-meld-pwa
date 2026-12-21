import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const isCapacitor = mode === 'capacitor';

  return {
    plugins: [
      react(),
      ...(!isCapacitor
        ? [
            VitePWA({
              registerType: 'autoUpdate',
              includeAssets: ['icon.svg', 'apple-touch-icon.png'],
              manifest: {
                name: 'GastroScore · 消化病临床评分',
                short_name: 'GastroScore',
                description: '消化病领域离线临床诊断评分与联评工作台',
                theme_color: '#0f766e',
                background_color: '#f8fafc',
                display: 'standalone',
                orientation: 'portrait',
                lang: 'zh-CN',
                start_url: '/',
                icons: [
                  {
                    src: 'pwa-192x192.png',
                    sizes: '192x192',
                    type: 'image/png',
                  },
                  {
                    src: 'pwa-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                  },
                  {
                    src: 'pwa-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any maskable',
                  },
                  {
                    src: 'icon.svg',
                    sizes: 'any',
                    type: 'image/svg+xml',
                  },
                ],
              },
              workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
              },
            }),
          ]
        : []),
    ],
  };
});
