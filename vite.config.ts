import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const SLATE = '#46413e'
const STONE = '#cec5bb'

/**
 * Preloads the font files. Without this the browser only finds them once React has rendered
 * some text, so the first paint uses fallback fonts and then visibly swaps.
 */
function preloadFonts(): Plugin {
  let base = '/'
  return {
    name: 'preload-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler: (_html, { bundle = {} }) =>
        Object.keys(bundle)
          .filter((file) => file.endsWith('.woff2'))
          .map((file) => ({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'font',
              type: 'font/woff2',
              href: base + file,
              crossorigin: true,
            },
            injectTo: 'head-prepend',
          })),
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    preloadFonts(),
    VitePWA({
      registerType: 'prompt',
      // Icons + head links come from pwa-assets.config.ts (`public/icon.svg`).
      pwaAssets: { config: true, overrideManifestIcons: true },
      // The install-time PNG icons are fetched by the OS when it needs them; the app never shows them.
      includeManifestIcons: false,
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
        // Everything the app shows, plus the tab icons. All of it is hashed except these last three.
        globPatterns: ['assets/*', 'index.html', 'favicon.ico', 'icon.svg'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              // Libraries change far less often than the app's own code and data. In a chunk of
              // their own, their hash survives an app update, so the update only downloads the
              // small app chunk. zod and workbox-window are left out: they load on demand.
              name: 'vendor',
              test: (id) =>
                id.includes('node_modules') &&
                !/[\\/]node_modules[\\/](zod|workbox-window)[\\/]/.test(id),
            },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
