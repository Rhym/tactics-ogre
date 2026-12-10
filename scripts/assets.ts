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
 * The dragons come from the SNES monsters sheet, which sits on a flat blue instead. The people
 * come from the PSP character sheets (one per person, named after them), on a flat green.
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
 * Dragons for the Chapter 3 row and the tips, from the SNES monsters sheet: 32px cells on a flat
 * blue background. Each is the first frame of its column (given by its left edge), which faces
 * the same way as the dragons in Mori's guide. They're listed in the guide's order.
 *
 * The sheet has no red or gold dragon, so those two are the green one with its three body
 * colours swapped. The replacement ramps were read off the guide's own red and gold dragons
 * (recruitment-guide-mori.jpeg, x 1227-1268 and x 1035-1076, y 1532-1581) and rounded to clean
 * values, since a JPEG is too soft to copy colour for colour.
 */
const MONSTER_CELL = 32
const MONSTER_TOP = 2
const MONSTER_BG = 0x6382bf
const GREEN_RAMP = [0x386840, 0x48a860, 0xa0e868]
const dragonSprites: Record<string, { left: number; ramp?: number[] }> = {
  gold: { left: 5, ramp: [0x685820, 0xb8a848, 0xd8c878] },
  green: { left: 5 },
  purple: { left: 177 },
  blue: { left: 46 },
  red: { left: 5, ramp: [0x702828, 0xc04858, 0xf08090] },
  pale: { left: 87 },
  white: { left: 131 },
  grey: { left: 222 },
  hydra: { left: 395 },
}

async function dragons() {
  const size = MONSTER_CELL
  for (const [name, { left, ramp }] of Object.entries(dragonSprites)) {
    const cell = await sharp(path.join(SPRITES, 'monsters.png'))
      .extract({ left, top: MONSTER_TOP, width: size, height: size })
      .removeAlpha()
      .raw()
      .toBuffer()

    // Key out the background and recolour, noting where the sprite sits in its cell.
    const sprite = Buffer.alloc(size * size * 4)
    let [minX, maxX, maxY] = [size, -1, -1]
    for (let i = 0; i < size * size; i++) {
      let rgb = (cell[i * 3] << 16) | (cell[i * 3 + 1] << 8) | cell[i * 3 + 2]
      if (rgb === MONSTER_BG) continue
      const tone = ramp ? GREEN_RAMP.indexOf(rgb) : -1
      if (ramp && tone >= 0) rgb = ramp[tone]
      sprite.writeUInt32BE(((rgb << 8) | 0xff) >>> 0, i * 4)
      const [x, y] = [i % size, Math.floor(i / size)]
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }

    // Centre it and stand it on the bottom edge, so a row of them shares one baseline.
    const dx = Math.floor((size - (maxX - minX + 1)) / 2) - minX
    const dy = size - 1 - maxY
    const out = Buffer.alloc(size * size * 4)
    for (let y = 0; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        sprite.copy(out, ((y + dy) * size + x + dx) * 4, (y * size + x) * 4, (y * size + x + 1) * 4)
      }
    }
    // Written at native size: the page shows one sprite pixel per CSS pixel with pixelated
    // rendering, so every sprite pixel lands on a whole number of device pixels.
    await sharp(out, { raw: { width: size, height: size, channels: 4 } })
      .webp({ lossless: true })
      .toFile(path.join(OUT, `dragon-${name}.webp`))
  }
}

/**
 * The people the guide marks with a little battle sprite, from the PSP character sheets: each
 * sheet is one person's frames on flat green, with their portraits down the right-hand side.
 * The first frame of the top row is the front-facing stand the guide uses. The frames aren't on
 * a fixed grid, but in every sheet the top row's feet sit on y = 39, so the frame is the first
 * run of non-green columns above that line.
 *
 * Like the dragons, each one is centred and stood on the bottom edge of a shared cell, so a row
 * of them shares one baseline. The tallest (Diego, Jeunan) is 29px and the widest 16px.
 */
const PEOPLE = [
  'canopus',
  'catiua',
  'denam',
  'diego',
  'dievold',
  'gildas',
  'hobyrim',
  'jeunan',
  'mirdyn',
  'oelias',
]
const PERSON_CELL = { width: 16, height: 30 }
const PERSON_FEET = 39
const PERSON_BG = 0x009e00

async function people() {
  for (const name of PEOPLE) {
    const { data, info } = await sharp(path.join(SPRITES, `${name}.png`))
      .extract({ left: 0, top: 0, width: 160, height: PERSON_FEET + 1 })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    const rgb = (x: number, y: number) => {
      const i = (y * info.width + x) * 3
      return (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    }
    const columnHasInk = (x: number) => {
      for (let y = 0; y < info.height; y++) if (rgb(x, y) !== PERSON_BG) return true
      return false
    }
    let x0 = 0
    while (x0 < info.width && !columnHasInk(x0)) x0++
    let x1 = x0
    while (x1 + 1 < info.width && columnHasInk(x1 + 1)) x1++
    const width = x1 - x0 + 1
    if (x0 >= info.width || width > PERSON_CELL.width) {
      throw new Error(`${name}.png: no first frame that fits the cell (found x ${x0} to ${x1})`)
    }

    const dx = Math.floor((PERSON_CELL.width - width) / 2) - x0
    const dy = PERSON_CELL.height - info.height
    const out = Buffer.alloc(PERSON_CELL.width * PERSON_CELL.height * 4)
    for (let y = Math.max(0, -dy); y < info.height; y++) {
      for (let x = x0; x <= x1; x++) {
        const colour = rgb(x, y)
        if (colour === PERSON_BG) continue
        out.writeUInt32BE(((colour << 8) | 0xff) >>> 0, ((y + dy) * PERSON_CELL.width + x + dx) * 4)
      }
    }
    await sharp(out, { raw: { ...PERSON_CELL, channels: 4 } })
      .webp({ lossless: true })
      .toFile(path.join(OUT, `person-${name}.webp`))
  }
}

/**
 * Keys out the chroma green: alpha falls off with how much green dominates red/blue,
 * and the green channel is clamped so anti-aliased edges don't keep a green fringe.
 * `erase` clears other art that falls inside the crop (rects in sheet coordinates).
 */
async function chromaKey(src: string, rect: Rect, erase: Rect[] = []): Promise<sharp.Sharp> {
  const { data, info } = await sharp(src)
    .extract(rect)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  for (const e of erase) {
    for (
      let y = Math.max(e.top, rect.top);
      y < Math.min(e.top + e.height, rect.top + rect.height);
      y++
    ) {
      const row = (y - rect.top) * info.width
      const x0 = Math.max(e.left, rect.left) - rect.left
      const x1 = Math.min(e.left + e.width, rect.left + rect.width) - rect.left
      if (x1 > x0) data.fill(0, (row + x0) * 4, (row + x1) * 4)
    }
  }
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
  await dragons()
  await people()

  await stoneTextures()
  await mottle()

  // Gold blackletter wordmark from the title screen, without the PSP subtitle. The tail of the
  // "g" hangs down beside the subtitle (to y 573, from x 356), so the crop goes that low and the
  // subtitle's rows to the left of the tail are erased.
  const logo = await chromaKey(path.join(SPRITES, 'title.png'), box(18, 448, 472, 574), [
    box(18, 564, 354, 574),
  ])
  await sharp(await logo.png().toBuffer())
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .avif({ quality: 65, effort: 9 })
    .toFile(path.join(OUT, 'logo.avif'))

  await mapBanner()
  await appIcon()

  console.log(`Wrote flavour art → ${OUT} and the app icon → public/icon.svg`)
}

await main()
