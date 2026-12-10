import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const SLATE = '#46413e'
const STONE = '#cec5bb'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      // Icons + head links come from pwa-assets.config.ts (`public/icon.svg`).
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        name: 'Tactics Ogre: Reborn Recruitment Tracker',
        short_name: 'TO Recruits',
        description:
          'Offline checklist for recruiting every unique unit in Tactics Ogre: Reborn, following a 7-step route.',
        theme_color: SLATE,
        background_color: STONE,
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        lang: 'en',
        categories: ['games', 'utilities'],
        shortcuts: [
          { name: 'Roster', url: '/roster' },
          { name: 'Side quests', url: '/side-quests' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,woff2}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
