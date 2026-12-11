import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

/**
 * Full-colour PNGs. The generator's default (quality 60) quantises to a dithered palette,
 * which speckles the pixel art's flat colours.
 */
const png = { compressionLevel: 9, palette: false } as const

/**
 * The home-screen icons, from public/icon.svg. The browser-tab icon is a different drawing
 * (favicon.svg and favicon.ico, from `npm run assets`), so no favicons are made here and
 * index.html links the icons itself.
 */
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    png,
    transparent: { ...minimal2023Preset.transparent, favicons: [] },
    // icon.svg brings its own slate tile, so these need little padding. Iuria stays inside the
    // maskable safe zone (the central 80% circle) at 0.1.
    maskable: {
      ...minimal2023Preset.maskable,
      padding: 0.1,
      resizeOptions: { background: '#46413e' },
    },
    apple: {
      ...minimal2023Preset.apple,
      padding: 0,
      resizeOptions: { background: '#46413e' },
    },
  },
  images: ['public/icon.svg'],
})
