import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  // caminhos relativos: funciona em GitHub Pages (/repositorio/) ou em qualquer pasta
  base: './',
  define: {
    // "Versão 2.5 | Última atualização: dd/mm/aaaa", como nos outros apps da OVMS; a data é a do build (publicação)
    __VERSAO__: JSON.stringify(pkg.version.split('.').slice(0, 2).join('.')),
    __ATUALIZACAO__: JSON.stringify(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(new Date())),
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'icons/icon.svg'],
      manifest: {
        name: 'Vistoria Preliminar de Sinistro – OVMS',
        short_name: 'Vistoria',
        description: 'Registro da vistoria preliminar de sinistro no local, com fotos, assinaturas na tela e relatório em PDF.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#ffffff',
        theme_color: '#00315f',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,ttf,woff2}'],
        // módulos opcionais do jsPDF (html2canvas, DOMPurify, canvg) que o relatório não usa
        globIgnores: ['**/html2canvas*', '**/purify*', '**/index.es-*'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
