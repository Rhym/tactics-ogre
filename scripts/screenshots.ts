/**
 * The screenshots a browser's install prompt shows → public/screenshots/*.webp
 *
 *   node scripts/screenshots.ts
 *
 * Chrome on Android and on desktop shows these when someone installs the app. They are cut from
 * the announcement's screenshots in `screenshots/`, as WebP, since the PNGs are about a megabyte
 * each. The manifest in vite.config.ts lists them with their sizes: if a size changes here,
 * change it there too. A browser wants every shot of one form factor to be the same shape.
 */
import { mkdir, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = path.resolve(import.meta.dirname, '..')
const FROM = path.join(ROOT, 'screenshots')
const OUT = path.join(ROOT, 'public/screenshots')

/** Source file, name in public/screenshots, and the width to bring it down to, if any. */
const SHOTS: [from: string, to: string, width?: number][] = [
  ['1-route.png', 'route'],
  ['3-roster.png', 'roster'],
  ['5-side-quests.png', 'side-quests'],
  // The desktop shot is taken at twice the size an install prompt has any use for.
  ['6-desktop.png', 'desktop', 1280],
]

await mkdir(OUT, { recursive: true })
for (const [from, to, width] of SHOTS) {
  const file = path.join(OUT, `${to}.webp`)
  const image = sharp(path.join(FROM, from))
  if (width) image.resize({ width })
  const { width: w, height: h } = await image.webp({ quality: 82 }).toFile(file)
  const { size } = await stat(file)
  console.log(`${to}.webp  ${w}x${h}  ${Math.round(size / 1024)} KB`)
}
