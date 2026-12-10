import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const DESK = '#e6ddcc'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: '/',
        name: 'Agenda — caderno semanal',
        short_name: 'Agenda',
        description: 'Sua agenda de papel no celular: planeje a semana, risque o que fez e revise o dia.',
        lang: 'pt-BR',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: DESK,
        theme_color: DESK,
        categories: ['productivity', 'lifestyle'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Hoje', short_name: 'Hoje', url: '/?abrir=hoje', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Revisar o dia', short_name: 'Revisar', url: '/?abrir=revisao', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Planejar a semana', short_name: 'Planejar', url: '/?abrir=planejar', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        // cliques nas notificações e (no futuro) push do backend
        importScripts: ['sw-notificacoes.js'],
      },
    }),
  ],
})
