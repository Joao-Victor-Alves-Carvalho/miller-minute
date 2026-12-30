import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// base relativa: o app funciona em qualquer endereço (GitHub Pages, Netlify, etc.).
export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'push-sw.js', 'modules/*.svg'],
      workbox: {
        // Recebe as notificações push (ver public/push-sw.js).
        importScripts: ['push-sw.js'],
        // Vozes gravadas: fora do pacote de atualização (são ~28 MB). O app baixa aos poucos, com
        // progresso visível (src/lib/voiceStore.ts), no cache "alexandria-voices"; daqui elas tocam offline.
        globIgnores: ['**/voices/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/voices\/(en|fr|it|pt)\/[0-9a-z]+\.mp3$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'alexandria-voices', cacheableResponse: { statuses: [200] } },
          },
          {
            // Dicionário offline (public/dict/): baixado na primeira consulta e guardado para o metrô.
            urlPattern: ({ url }) => /\/dict\/(en|fr|it)\.(wikt|muse)\.txt$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'alexandria-dict', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 12 } },
          },
        ],
      },
      manifest: {
        name: 'Alexandria',
        short_name: 'Alexandria',
        description: 'Central de aprendizado offline com revisão espaçada, idiomas e casos interativos.',
        lang: 'pt-BR',
        start_url: '.',
        share_target: {
          action: './compartilhar',
          method: 'POST',
          enctype: 'application/x-www-form-urlencoded',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        scope: '.',
        display: 'standalone',
        // Sem `orientation`: o app gira junto com o aparelho (tela deitada no tablet).
        background_color: '#07070d',
        theme_color: '#07070d',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'worker/src/**/*.test.ts'],
  },
});
