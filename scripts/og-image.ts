/**
 * The social preview card → public/og-image.jpg (1200 × 630)
 *
 *   node scripts/og-image.ts
 *
 * Built from the generated art, so run `npm run assets` and `npm run portraits` first if those
 * have changed. It's the app header blown up: slate with the stone grain, the Valeria map fading
 * in from the right, the Reborn logo, cream Michroma lettering and a line-up of recruits.
 *
 * The logo is the official Reborn one (`docs/reference/reborn-logo.jpg`), a JPEG on white, so
 * the white is keyed out here.
 */
import path from 'node:path'
import sharp from 'sharp'
import { loadWoff, textPath } from './font.ts'
import { oklch, tokens, type RGB } from './color.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const ART = path.join(ROOT, 'src/assets/art')
const PORTRAITS = path.join(ROOT, 'src/assets/portraits')
const LOGO = path.join(ROOT, 'docs/reference/reborn-logo.jpg')
const OUT = path.join(ROOT, 'public/og-image.jpg')

const WIDTH = 1200
const HEIGHT = 630

const hex = (rgb: RGB) =>
  '#' +
  rgb
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

/** --slate-ink and --gold in src/index.css. */
const CREAM = hex(oklch(0.93, 0.035, 88))
const GOLD = hex(oklch(0.79, 0.15, 85))
const SLATE = hex(tokens.slate)

/** Recruits for the line-up, left to right. */
const LINEUP = [
  'vyce',
  'catiua',
  'canopus',
  'deneb',
  'lancelot',
  'cistina',
  'warren',
  'sherri',
  'ozma',
]
const PORTRAIT_HEIGHT = 170

/**
 * Keys out the white around the logo. The white areas that go are the ones touching the edge,
 * plus the holes inside letters, which the dark outline rings. The pale highlights inside
 * "REBORN" are ringed by the letter's own colour instead, so they stay. Pixels next to the
 * background get an alpha from how dark they are, with the white taken back out of their colour,
 * so the outline's anti-aliasing keeps no white fringe.
 */
async function keyWhite(file: string) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  const px = w * h
  const lum = (p: number) => (data[p * 3] + data[p * 3 + 1] + data[p * 3 + 2]) / 3
  const isWhite = (p: number) => Math.min(data[p * 3], data[p * 3 + 1], data[p * 3 + 2]) >= 215
  const neighbours = (p: number) => {
    const [x, y] = [p % w, Math.floor(p / w)]
    return [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]
  }

  const background = new Uint8Array(px)
  const seen = new Uint8Array(px)
  for (let start = 0; start < px; start++) {
    if (seen[start] || !isWhite(start)) continue
    // One connected white area, and whether it reaches the edge.
    const area: number[] = []
    let edge = false
    const stack = [start]
    seen[start] = 1
    while (stack.length) {
      const p = stack.pop()!
      area.push(p)
      const [x, y] = [p % w, Math.floor(p / w)]
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true
      for (const q of neighbours(p)) {
        if (q >= 0 && !seen[q] && isWhite(q)) {
          seen[q] = 1
          stack.push(q)
        }
      }
    }
    if (!edge) {
      // How much of the band just outside the area is outline.
      const inArea = new Set(area)
      const ring = new Set<number>()
      for (const p of area) {
        const [x, y] = [p % w, Math.floor(p / w)]
        for (let dy = -4; dy <= 4; dy++) {
          for (let dx = -4; dx <= 4; dx++) {
            const [xx, yy] = [x + dx, y + dy]
            const q = yy * w + xx
            if (xx >= 0 && yy >= 0 && xx < w && yy < h && !inArea.has(q)) ring.add(q)
          }
        }
      }
      const dark = [...ring].filter((q) => lum(q) < 80).length
      if (dark / ring.size < 0.4) continue
    }
    for (const p of area) background[p] = 1
  }

  const out = Buffer.alloc(px * 4)
  for (let p = 0; p < px; p++) {
    if (background[p]) continue
    const nearBackground = neighbours(p).some((q) => q >= 0 && background[q])
    const alpha = nearBackground ? Math.min(1, Math.max(0, (255 - lum(p)) / 115)) : 1
    if (alpha === 0) continue
    for (let c = 0; c < 3; c++) {
      const v = data[p * 3 + c]
      out[p * 4 + c] = Math.round(Math.min(255, Math.max(0, (v - 255 * (1 - alpha)) / alpha)))
    }
    out[p * 4 + 3] = Math.round(alpha * 255)
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer({ resolveWithObject: true })
}

async function main() {
  const michroma = loadWoff(
    path.join(ROOT, 'node_modules/@fontsource/michroma/files/michroma-latin-400-normal.woff'),
  )

  // The map banner is already tinted and faded for slate; stretch it to the card's height.
  const map = await sharp(path.join(ART, 'map-banner.avif'))
    .resize({ height: HEIGHT })
    .toBuffer({ resolveWithObject: true })
  const mapLayer = await sharp(map.data)
    .extract({ left: map.info.width - WIDTH, top: 0, width: WIDTH, height: HEIGHT })
    .toBuffer()

  // Darken the edges so the lettering and line-up sit in a pool of light.
  const vignette = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
      <defs>
        <radialGradient id="v" cx="50%" cy="38%" r="75%">
          <stop offset="0.35" stop-color="#000" stop-opacity="0"/>
          <stop offset="1" stop-color="#000" stop-opacity="0.55"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#v)"/>
    </svg>`,
  )

  // At its native size: the source is only 600px wide.
  const logo = await keyWhite(LOGO)
  const logoTop = 34

  const titleY = logoTop + logo.info.height + 66
  const title = textPath(michroma, 'RECRUITMENT TRACKER', {
    x: WIDTH / 2,
    y: titleY,
    size: 34,
    tracking: 0.08,
    anchor: 'middle',
    fill: CREAM,
  })
  const tagline = textPath(michroma, 'EVERY UNIQUE UNIT  /  A 7-STEP ROUTE  /  WORKS OFFLINE', {
    x: WIDTH / 2,
    y: titleY + 48,
    size: 15,
    tracking: 0.14,
    anchor: 'middle',
    fill: CREAM,
  })
  const rule = (y: number) =>
    `<rect x="${(WIDTH - title.width) / 2}" y="${y}" width="${title.width}" height="2" fill="${GOLD}" opacity="0.8"/>`
  const lettering = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
      ${title.svg}
      <g opacity="0.75">${tagline.svg}</g>
      ${rule(titleY - 52)}
    </svg>`,
  )

  // The line-up stands on the bottom edge, shoulder to shoulder.
  const portraits = await Promise.all(
    LINEUP.map((id) =>
      sharp(path.join(PORTRAITS, `${id}.avif`))
        .resize({ height: PORTRAIT_HEIGHT })
        .png()
        .toBuffer({ resolveWithObject: true }),
    ),
  )
  const step = 118
  const rowWidth = step * (portraits.length - 1) + portraits[0].info.width
  const rowLeft = Math.round((WIDTH - rowWidth) / 2)
  // The portraits are cut off by the edge, so they fade into the slate instead.
  const floor = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
      <defs>
        <linearGradient id="f" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${SLATE}" stop-opacity="0"/>
          <stop offset="1" stop-color="${SLATE}" stop-opacity="0.95"/>
        </linearGradient>
      </defs>
      <rect y="${HEIGHT - 90}" width="100%" height="90" fill="url(#f)"/>
    </svg>`,
  )

  await sharp({
    create: { width: WIDTH, height: HEIGHT, channels: 4, background: SLATE },
  })
    .composite([
      { input: mapLayer },
      { input: path.join(ART, 'stone-dark.webp'), tile: true },
      { input: vignette },
      { input: logo.data, left: Math.round((WIDTH - logo.info.width) / 2), top: logoTop },
      { input: lettering },
      ...portraits.map(({ data, info }, i) => ({
        input: data,
        left: rowLeft + i * step,
        top: HEIGHT - info.height + 14,
      })),
      { input: floor },
    ])
    .removeAlpha()
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(OUT)

  console.log(`Wrote the social preview card → ${path.relative(ROOT, OUT)}`)
}

await main()
