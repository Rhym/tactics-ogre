/**
 * Flavour art from the LUCT sprite sheets → src/assets/art/
 *
 *   node scripts/assets.ts
 *
 * Also writes public/icon.svg (the app icon source for `pwa-assets.config.ts`): Iuria at the
 * top of her jump, drawn as crisp vector pixels so every generated icon size stays sharp.
 *
 * Sheets live in docs/reference/sprites/ (from The Spriters Resource). Every crop below is a
 * hand-measured rectangle; the title and world-map sheets sit on chroma green, which is keyed out.
 *
 * Formats: AVIF for the painted art (logo, map, mottle), where it's about a third smaller than
 * WebP at the same quality. The emblems and stone tiles stay lossless WebP: they need exact
 * pixels, and lossless AVIF comes out larger.
 */
import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { softLight, tokens, type RGB } from './color.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const SPRITES = path.join(ROOT, 'docs/reference/sprites')
const OUT = path.join(ROOT, 'src/assets/art')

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

const mean = (c: RGB) => (c[0] + c[1] + c[2]) / 3

/**
 * Weathered stone tile from the HUD sheet (it tiles seamlessly), as two overlays that sit on a
 * token colour with plain alpha: `stone-light` for the page and cards, `stone-dark` for slate.
 *
 * The look is "grey detail soft-lit over the colour", but blending at paint time is slow on
 * phones, so the blend is solved here instead: each pixel becomes black or white with the alpha
 * that gives the soft-light result on that overlay's nominal surface. Soft-light bites harder
 * on dark colours than light ones, hence the two files.
 */
async function stoneTextures() {
  const tile = await sharp(hud)
    .extract(box(304, 16, 559, 271))
    .greyscale()
    .png()
    .toBuffer()
  const stats = (await sharp(tile).stats()).channels[0]
  const gain = 14 / stats.stdev
  const { data: grey, info } = await sharp(tile)
    .linear(gain, 128 - stats.mean * gain)
    .raw()
    .toBuffer({ resolveWithObject: true })
  const px = info.width * info.height
  const step = info.channels

  const overlays = {
    'stone-light': {
      nominal: (mean(tokens.stonePage) + mean(tokens.stoneCard)) / 2,
      surfaces: ['stonePage', 'stoneCard', 'stoneCardHi', 'stoneSunk'],
    },
    'stone-dark': { nominal: mean(tokens.slate), surfaces: ['slate'] },
  } as const

  for (const [name, { nominal, surfaces }] of Object.entries(overlays)) {
    const lit = softLight(nominal, 1) - nominal
    const out = Buffer.alloc(px * 4)
    for (let i = 0; i < px; i++) {
      const t = grey[i * step] / 255
      const white = t > 0.5
      const alpha = white ? ((2 * t - 1) * lit) / (1 - nominal) : (1 - 2 * t) * (1 - nominal)
      out.fill(white ? 255 : 0, i * 4, i * 4 + 3)
      out[i * 4 + 3] = Math.round(Math.min(1, alpha) * 255)
    }
    const file = path.join(OUT, `${name}.webp`)
    await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
      .webp({ lossless: true, effort: 6 })
      .toFile(file)

    // How far the encoded overlay lands from true soft-light on each surface it's used on.
    const enc = await sharp(file).ensureAlpha().raw().toBuffer()
    for (const surface of surfaces) {
      let worst = 0
      let total = 0
      for (let i = 0; i < px; i++) {
        const t = grey[i * step] / 255
        const a = enc[i * 4 + 3] / 255
        for (let c = 0; c < 3; c++) {
          const base = tokens[surface][c]
          const got = base * (1 - a) + (enc[i * 4 + c] / 255) * a
          const err = Math.abs(got - softLight(base, t)) * 255
          worst = Math.max(worst, err)
          total += err
        }
      }
      console.log(
        `${name} on ${surface}: mean error ${(total / (px * 3)).toFixed(2)}/255, worst ${worst.toFixed(1)}/255`,
      )
    }
  }
}

/**
 * Soft cloudy highlights across the page: four octaves of gradient noise that wrap at the tile
 * edge, written as white with a faint alpha. Baked here so the browser never has to run a
 * turbulence filter. It's all low-frequency, so it's stored small and shown at 600px.
 */
const MOTTLE = { size: 200, cells: 7, octaves: 4, seed: 7, alphaMean: 32, alphaSpread: 10.7 }

async function mottle() {
  const { size, cells, octaves } = MOTTLE
  let state = MOTTLE.seed
  const random = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

  const field = new Float64Array(size * size)
  for (let o = 0; o < octaves; o++) {
    const n = cells * 2 ** o
    const angles = Float64Array.from({ length: n * n }, () => random() * Math.PI * 2)
    // Dot of the lattice gradient at (gx, gy) with the offset to the sample; indices wrap.
    const corner = (gx: number, gy: number, dx: number, dy: number) => {
      const a = angles[(gy % n) * n + (gx % n)]
      return Math.cos(a) * dx + Math.sin(a) * dy
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const [fx, fy] = [((x + 0.5) / size) * n, ((y + 0.5) / size) * n]
        const [x0, y0] = [Math.floor(fx), Math.floor(fy)]
        const [tx, ty] = [fx - x0, fy - y0]
        const top =
          corner(x0, y0, tx, ty) * (1 - ease(tx)) + corner(x0 + 1, y0, tx - 1, ty) * ease(tx)
        const bottom =
          corner(x0, y0 + 1, tx, ty - 1) * (1 - ease(tx)) +
          corner(x0 + 1, y0 + 1, tx - 1, ty - 1) * ease(tx)
        field[y * size + x] += (top * (1 - ease(ty)) + bottom * ease(ty)) / 2 ** o
      }
    }
  }

  const avg = field.reduce((a, b) => a + b, 0) / field.length
  const spread = Math.sqrt(field.reduce((a, b) => a + (b - avg) ** 2, 0) / field.length)
  const out = Buffer.alloc(size * size * 4, 255)
  for (let i = 0; i < field.length; i++) {
    const alpha = MOTTLE.alphaMean + ((field[i] - avg) / spread) * MOTTLE.alphaSpread
    out[i * 4 + 3] = Math.round(Math.min(255, Math.max(0, alpha)))
  }
  await sharp(out, { raw: { width: size, height: size, channels: 4 } })
    .avif({ quality: 80, effort: 9 })
    .toFile(path.join(OUT, 'mottle.avif'))
}

/**
 * The Valerian Isles map for the Next Up banner, with its whole treatment baked in: multiplied
 * into the banner colour, at 55% strength, fading out towards the left where the text sits.
 * The page then just draws a picture; no blend mode or mask at paint time.
 *
 * Only a band of the map can ever show (the banner is wide and short), so that band is all we
 * keep. It's cut around the same 42% anchor the <img> uses, so `object-position` still lines up.
 */
const MAP = { width: 1200, band: 0.6, anchor: 0.42, strength: 0.55, fadeFrom: 0.35, fadeEnd: 0.55 }

async function mapBanner() {
  const full = await sharp(path.join(SPRITES, 'world-map.png'))
    .extract(box(20, 20, 1369, 775))
    .resize({ width: MAP.width })
    .png()
    .toBuffer()
  const { height: fullHeight = 0 } = await sharp(full).metadata()
  const height = Math.round(fullHeight * MAP.band)
  const { data, info } = await sharp(full)
    .extract({
      left: 0,
      top: Math.round((fullHeight - height) * MAP.anchor),
      width: MAP.width,
      height,
    })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const out = Buffer.alloc(info.width * info.height * 4)
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = y * info.width + x
      const fade = Math.min(1, (x + 0.5) / info.width / MAP.fadeEnd)
      for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(data[i * 3 + c] * tokens.banner[c])
      out[i * 4 + 3] = Math.round(255 * MAP.strength * (MAP.fadeFrom + (1 - MAP.fadeFrom) * fade))
    }
  }
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .avif({ quality: 46, effort: 9 })
    .toFile(path.join(OUT, 'map-banner.avif'))
}

async function main() {
  mkdirSync(OUT, { recursive: true })

  for (const [name, rect] of Object.entries(emblems)) await pixelIcon(hud, rect, `emblem-${name}`)

  await stoneTextures()
  await mottle()

  // Gold blackletter wordmark from the title screen (without the PSP subtitle).
  const logo = await chromaKey(path.join(SPRITES, 'title.png'), box(18, 448, 472, 552))
  await sharp(await logo.png().toBuffer())
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .avif({ quality: 65, effort: 9 })
    .toFile(path.join(OUT, 'logo.avif'))

  await mapBanner()
  await appIcon()

  console.log(`Wrote flavour art → ${OUT} and the app icon → public/icon.svg`)
}

await main()
