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
      includeAssets: ['push-sw.js', 'modules/*.svg', 'renaissance/fonts/*.woff2', 'renaissance/marca/*.{png,svg}'],
      workbox: {
        // Recebe as notificações push (ver public/push-sw.js).
        importScripts: ['push-sw.js'],
        // Vozes gravadas: fora do pacote de atualização (são ~28 MB). O app baixa aos poucos, com
        // progresso visível (src/lib/voiceStore.ts), no cache "alexandria-voices"; daqui elas tocam offline.
        // O JavaScript do Design System não é usado: o React controla menus e diálogos.
        globIgnores: ['**/voices/**', 'renaissance/js/**'],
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
        description: 'Biblioteca de conhecimento, aprendizado e estudos, com revisão espaçada e uso offline.',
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
        // Cores e ícones de public/renaissance/marca/manifest.partial.json. Sem `id`: start_url e scope identificam a instalação.
        background_color: '#FAF6ED',
        theme_color: '#FFFDF8',
        icons: [
          { src: 'renaissance/marca/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'renaissance/marca/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'renaissance/marca/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'renaissance/marca/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'renaissance/marca/monochrome-512.png', sizes: '512x512', type: 'image/png', purpose: 'monochrome' },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'worker/src/**/*.test.ts'],
  },
});
