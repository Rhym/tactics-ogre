import { readFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** Shown on the Credits page, to tell which build a device is running. Bump it with each change. */
const { version } = JSON.parse(
  readFileSync(path.join(import.meta.dirname, 'package.json'), 'utf8'),
) as { version: string }

const SLATE = '#46413e'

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

/** The app's pages, for the sitemap. Keep in step with the routes in src/App.tsx. */
const PAGES = ['/', '/roster', '/side-quests', '/loot', '/credits']

/**
 * Fills in `%SITE_URL%` in index.html, and writes robots.txt and sitemap.xml. Link previews need
 * absolute URLs, so the origin comes from the build environment: `SITE_URL` if set, else the one
 * the host provides (Netlify's `URL`, Cloudflare Pages' `CF_PAGES_URL`). Without any, the image
 * URLs stay relative, and there's no canonical URL, og:url or sitemap.
 */
function siteUrl(): Plugin {
  const origin = (process.env.SITE_URL ?? process.env.URL ?? process.env.CF_PAGES_URL ?? '')
    .trim()
    .replace(/\/+$/, '')
  return {
    name: 'site-url',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        origin
          ? html.replaceAll('%SITE_URL%', origin)
          : // A relative canonical or og:url is no use (and Vite would try to bundle the "/").
            html
              .replace(/\s*<(link|meta)\b[^>]*"%SITE_URL%\/"[^>]*>/g, '')
              .replaceAll('%SITE_URL%', ''),
    },
    generateBundle() {
      const robots = ['User-agent: *', 'Allow: /']
      if (origin) {
        robots.push(`Sitemap: ${origin}/sitemap.xml`)
        const urls = PAGES.map((page) => `  <url><loc>${origin}${page}</loc></url>`)
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...urls,
            '</urlset>',
            '',
          ].join('\n'),
        })
      }
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots.join('\n') + '\n' })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
    preloadFonts(),
    siteUrl(),
    VitePWA({
      registerType: 'prompt',
      // The manifest icons come from pwa-assets.config.ts (`public/icon.svg`). index.html links
      // the tab and touch icons itself, because the tab icon is a different drawing.
      pwaAssets: { config: true, overrideManifestIcons: true, includeHtmlHeadLinks: false },
      // The install-time PNG icons are fetched by the OS when it needs them; the app never shows them.
      includeManifestIcons: false,
      manifest: {
        name: 'Tactics Ogre: Reborn Recruitment Tracker',
        short_name: 'TO Recruits',
        description:
          'Offline checklist for recruiting every unique unit in Tactics Ogre: Reborn, following a 7-step route, with searchable dungeon drop tables.',
        theme_color: SLATE,
        // Slate, not the page's stone: the installed app's launch screen, and what Android
        // browsers go by for the system bar (back, home, recents) under the bottom nav. Firefox
        // makes that bar black for a dark colour here and white for a light one.
        background_color: SLATE,
        display: 'standalone',
        orientation: 'portrait',
        // Says which app this is, whatever address it is installed from.
        id: '/',
        start_url: '/',
        scope: '/',
        lang: 'en',
        categories: ['games', 'utilities'],
        shortcuts: [
          { name: 'Roster', url: '/roster' },
          { name: 'Side quests', url: '/side-quests' },
          { name: 'Loot', url: '/loot' },
        ],
        // What Chrome's install prompt shows, on a phone (narrow) and on desktop (wide). The
        // files come from `npm run screenshots`. Only the prompt fetches them: they are outside
        // the precache patterns below, so they add nothing to the offline download.
        screenshots: [
          {
            src: 'screenshots/route.webp',
            sizes: '780x1688',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'The Route tab: the checklist, step by step',
          },
          {
            src: 'screenshots/roster.webp',
            sizes: '780x1688',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'The Roster: every unit, and who has joined',
          },
          {
            src: 'screenshots/side-quests.webp',
            sizes: '780x1688',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'Side quests: the orbs for Deneb',
          },
          {
            src: 'screenshots/desktop.webp',
            sizes: '1280x800',
            type: 'image/webp',
            form_factor: 'wide',
            label: 'The Route tab on a desktop screen',
          },
        ],
      },
      workbox: {
        // Everything the app shows, plus the tab icons. All of it is hashed except these last three.
        globPatterns: ['assets/*', 'index.html', 'favicon.ico', 'favicon.svg'],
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
