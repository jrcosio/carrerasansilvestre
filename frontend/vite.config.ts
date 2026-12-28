import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  root: import.meta.dirname,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Se registra a mano solo en la gestión: los visitantes no descargan la parte privada.
      injectRegister: null,
      registerType: 'prompt',
      workbox: {
        globPatterns: ['**/*.{html,js,css,svg,png,webp,woff2,webmanifest}'],
        navigateFallback: '/index.html',
        navigateFallbackAllowlist: [/^\/gestion/],
        clientsClaim: true,
        // Una versión nueva espera a que se cierre la aplicación: nunca se recarga en plena carrera.
        skipWaiting: false,
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'San Silvestre Purriega',
        short_name: 'San Silvestre',
        description: 'Gestión de la San Silvestre del Valle de Polaciones',
        lang: 'es',
        start_url: '/gestion',
        scope: '/',
        display: 'standalone',
        background_color: '#F7FAFF',
        theme_color: '#12234A',
        icons: [
          { src: '/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  build: { target: 'es2023' },
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:3000' } },
});
