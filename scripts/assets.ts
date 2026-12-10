/**
 * Flavour art from the LUCT sprite sheets → public/art/
 *
 *   node scripts/assets.ts
 *
 * Also writes public/icon.svg (the app icon source for `pwa-assets.config.ts`): Iuria at the
 * top of her jump, drawn as crisp vector pixels so every generated icon size stays sharp.
 *
 * Sheets live in docs/reference/sprites/ (from The Spriters Resource). Every crop below is a
 * hand-measured rectangle; the title and world-map sheets sit on chroma green, which is keyed out.
 */
import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = path.resolve(import.meta.dirname, '..')
const SPRITES = path.join(ROOT, 'docs/reference/sprites')
const OUT = path.join(ROOT, 'public/art')

type Rect = { left: number; top: number; width: number; height: number }
/** Inclusive pixel bounds → sharp extract rect. */
const box = (x0: number, y0: number, x1: number, y1: number): Rect => ({
  left: x0,
  top: y0,
  width: x1 - x0 + 1,
  height: y1 - y0 + 1,
})

const hud = path.join(SPRITES, 'hud.png')

/** The round N / L / C alignment emblems (HUD sheet). */
const emblems: Record<string, Rect> = {
  neutral: box(304, 415, 321, 432),
  law: box(323, 415, 340, 432),
  chaos: box(342, 415, 359, 432),
}

async function pixelIcon(src: string, rect: Rect, name: string, scale = 2) {
  await sharp(src)
    .extract(rect)
    .resize(rect.width * scale, rect.height * scale, { kernel: 'nearest' })
    .webp({ lossless: true })
    .toFile(path.join(OUT, `${name}.webp`))
}

/**
 * Keys out the chroma green: alpha falls off with how much green dominates red/blue,
 * and the green channel is clamped so anti-aliased edges don't keep a green fringe.
 */
async function chromaKey(src: string, rect: Rect): Promise<sharp.Sharp> {
  const { data, info } = await sharp(src)
    .extract(rect)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
    const rb = Math.max(r, b)
    const key = g - rb
    if (key <= 10) continue
    data[i + 3] = Math.round(data[i + 3] * Math.max(0, Math.min(1, 1 - (key - 10) / 90)))
    data[i + 1] = rb
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
}

/** Iuria's battle-sprite sheet: the top of her jump (top row, rightmost frame but one). */
const iuriaJump = { sheet: 'iuria.png', rect: box(110, 13, 125, 39) }

/** Pixel art → SVG: one <rect> per horizontal run of a colour, chroma green dropped. */
async function pixelSvg(src: string, rect: Rect, scale: number, x0: number, y0: number) {
  const { data, info } = await sharp(src)
    .extract(rect)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const hex = (i: number) =>
    '#' + [data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')
  const clear = (i: number) =>
    data[i + 3] < 10 || (data[i + 1] > 120 && data[i] < 60 && data[i + 2] < 60)
  const rects: string[] = []
  for (let y = 0; y < info.height; y++) {
    let x = 0
    while (x < info.width) {
      const i = (y * info.width + x) * 4
      if (clear(i)) {
        x++
        continue
      }
      const color = hex(i)
      let run = 1
      while (x + run < info.width) {
        const j = (y * info.width + x + run) * 4
        if (clear(j) || hex(j) !== color) break
        run++
      }
      rects.push(
        `<rect x="${x0 + x * scale}" y="${y0 + y * scale}" width="${run * scale}" height="${scale}" fill="${color}"/>`,
      )
      x += run
    }
  }
  return { rects: rects.join(''), width: info.width * scale, height: info.height * scale }
}

async function appIcon() {
  const scale = 13
  const { width: w, height: h } = iuriaJump.rect
  const x0 = Math.round((512 - w * scale) / 2)
  const y0 = Math.round((512 - h * scale) / 2) - 18
  const sprite = await pixelSvg(path.join(SPRITES, iuriaJump.sheet), iuriaJump.rect, scale, x0, y0)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="shadow">
      <stop offset="0" stop-color="#1c1917" stop-opacity=".55"/>
      <stop offset="1" stop-color="#1c1917" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" rx="96" fill="#46413e"/>
  <ellipse cx="256" cy="${y0 + sprite.height + 34}" rx="92" ry="16" fill="url(#shadow)"/>
  <g shape-rendering="crispEdges">${sprite.rects}</g>
</svg>
`
  await writeFile(path.join(ROOT, 'public/icon.svg'), svg)
}

async function main() {
  mkdirSync(OUT, { recursive: true })

  for (const [name, rect] of Object.entries(emblems)) await pixelIcon(hud, rect, `emblem-${name}`)

  // Weathered stone tile from the HUD sheet (it tiles seamlessly). Stored as greyscale detail
  // centred on mid-grey, so CSS can soft-light it over any token colour without shifting it.
  const tile = await sharp(hud)
    .extract(box(304, 16, 559, 271))
    .greyscale()
    .png()
    .toBuffer()
  const { mean, stdev } = (await sharp(tile).stats()).channels[0]
  const gain = 14 / stdev
  await sharp(tile)
    .linear(gain, 128 - mean * gain)
    .webp({ quality: 80 })
    .toFile(path.join(OUT, 'stone.webp'))

  // Gold blackletter wordmark from the title screen (without the PSP subtitle).
  const logo = await chromaKey(path.join(SPRITES, 'title.png'), box(18, 448, 472, 552))
  await sharp(await logo.png().toBuffer())
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(path.join(OUT, 'logo.webp'))

  // The Valerian Isles map, for the Route page banner.
  await sharp(path.join(SPRITES, 'world-map.png'))
    .extract(box(20, 20, 1369, 775))
    .resize({ width: 1200 })
    .webp({ quality: 62 })
    .toFile(path.join(OUT, 'world-map.webp'))

  await appIcon()

  console.log(`Wrote flavour art → ${OUT} and the app icon → public/icon.svg`)
}

await main()
