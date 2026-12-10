/**
 * Portrait pipeline → src/assets/portraits/<unitId>.avif
 *
 *   node scripts/portraits.ts avatars         Use the LUCT avatar sheet (default source); any unit
 *                                             missing from `avatarCells` falls back to the guide.
 *   node scripts/portraits.ts review <out.png>  Guide portrait vs chosen avatar cell vs nearest
 *                                             look-alikes, to check `avatarCells`.
 *   node scripts/portraits.ts guide           Crop every portrait out of the reference guide.
 *   node scripts/portraits.ts import <dir>    Use <dir>/<unitId>.(png|jpg|webp|gif) instead,
 *                                             e.g. higher-res art saved from The Spriters Resource.
 *   node scripts/portraits.ts sheet <out.png> [bg]  Contact sheet of the current portraits, for review.
 *
 * Imported files win over guide crops, so you can replace portraits one at a time.
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { tokens } from './color.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const GUIDE = path.join(ROOT, 'docs/reference/recruitment-guide-mori.jpeg')
const OUT = path.join(ROOT, 'src/assets/portraits')
const AVATARS = path.join(ROOT, 'docs/reference/sprites/avatars.png')
/** The avatar sheet is a 32×20 grid of 128px cells, one portrait (~80×112, transparent) per cell. */
const AVATAR_CELL = 128
const AVATAR_GRID = { rows: 20, cols: 32 }

type Cell = [row: number, col: number]
/** Where each unit's portrait sits on the avatar sheet. Check with `review`. */
const avatarCells: Record<string, Cell> = {
  canopus: [0, 7],
  donnalto: [18, 14],
  felicia: [0, 8],
  voltare: [1, 11],
  sara: [0, 0],
  xapan: [19, 21],
  arycelle: [17, 24],
  folcurt: [7, 10],
  bayin: [18, 2],
  cistina: [1, 31],
  jeunan: [9, 12],
  mirdyn: [1, 17],
  ravness: [18, 16],
  vyce: [2, 9],
  phaesta: [2, 7],
  chamos: [2, 14],
  tamuz: [1, 11],
  hobyrim: [9, 5],
  oelias: [18, 8],
  dievold: [5, 2],
  gildas: [1, 2],
  cerya: [1, 29],
  olivya: [1, 23],
  cressida: [4, 28],
  sherri: [1, 30],
  ozma: [1, 25],
  ehlrig: [0, 9],
  catiua: [1, 9],
  azelstan: [0, 2],
  lindl: [11, 0],
  ganpp: [7, 11],
  obda: [1, 1],
  berda: [1, 1],
  ocionne: [18, 9],
  agrikora: [0, 16],
  rudlum: [18, 15],
  deneb: [0, 12],
  iuria: [2, 15],
  warren: [2, 10],
  lancelot: [1, 13],
}

/** Top-left corner of each portrait frame in the 1500×5796 guide. Frames are ~82×114. */
const FRAME = { w: 82, h: 114 }
const guideFrames: Record<string, [x: number, y: number, w?: number]> = {
  canopus: [27, 352],
  donnalto: [27, 494],
  felicia: [836, 494],
  voltare: [28, 633],
  sara: [117, 633],
  xapan: [27, 1075],
  arycelle: [770, 908],
  folcurt: [770, 1048],
  bayin: [770, 1186],
  cistina: [770, 1326],
  jeunan: [27, 1625],
  mirdyn: [770, 1628],
  ravness: [28, 1968],
  vyce: [28, 2104],
  phaesta: [768, 1830],
  chamos: [853, 1830],
  tamuz: [938, 1830],
  hobyrim: [768, 1972],
  oelias: [770, 2110],
  dievold: [855, 2110],
  gildas: [117, 2245],
  cerya: [768, 2606],
  olivya: [27, 2960],
  cressida: [27, 3228],
  sherri: [28, 3508],
  ozma: [28, 3648],
  ehlrig: [117, 3790],
  catiua: [28, 4064],
  azelstan: [28, 4202],
  lindl: [28, 4340],
  ganpp: [28, 4478],
  obda: [117, 4478],
  berda: [205, 4478],
  ocionne: [28, 4618],
  agrikora: [117, 4618, 86],
  rudlum: [28, 4764],
  deneb: [28, 5080],
  iuria: [28, 5274],
  warren: [519, 5274],
  lancelot: [1010, 5274],
}

/** Output canvas: 2× the guide's frame, so portraits keep their tall shape. */
const OUT_W = 164
const OUT_H = 228
/** Extra room around each frame — hair, hats and horns break out of the frame in the guide. */
const MARGIN = { x: 10, top: 14, bottom: 4 }
/** How far (RGB distance) a pixel can be from the card colour and still count as background. */
const BG_TOLERANCE = 30

type RGBA = { data: Buffer; width: number; height: number }

/**
 * Turns a guide crop into a transparent cut-out: flood-fills the card background
 * in from the edges (the portrait's dark outline stops it), keeps only the largest
 * remaining shape (dropping slivers of neighbouring portraits), and softens the fringe.
 */
function cutOut({ data, width: w, height: h }: RGBA): Buffer {
  const px = (i: number) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]] as const

  // Background colour = median of the border pixels.
  const border: number[] = []
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x)
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1)
  const median = (c: 0 | 1 | 2) => {
    const v = border.map((i) => px(i)[c]).sort((a, b) => a - b)
    return v[v.length >> 1]
  }
  const bg = [median(0), median(1), median(2)]
  const distBg = (i: number) => {
    const [r, g, b] = px(i)
    return Math.hypot(r - bg[0], g - bg[1], b - bg[2])
  }

  // 1. Flood-fill background from the edges.
  const isBg = new Uint8Array(w * h)
  const queue: number[] = []
  for (const i of border) {
    if (isBg[i] || distBg(i) >= BG_TOLERANCE) continue
    isBg[i] = 1
    queue.push(i)
  }
  while (queue.length) {
    const i = queue.pop()!
    const x = i % w
    for (const n of [i - w, i + w, x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1]) {
      if (n < 0 || n >= w * h || isBg[n] || distBg(n) >= BG_TOLERANCE) continue
      isBg[n] = 1
      queue.push(n)
    }
  }

  // 2. Keep the largest connected foreground shape.
  const label = new Int32Array(w * h)
  let best = 0
  let bestSize = 0
  let next = 0
  for (let s = 0; s < w * h; s++) {
    if (isBg[s] || label[s]) continue
    const id = ++next
    let size = 0
    const stack = [s]
    label[s] = id
    while (stack.length) {
      const i = stack.pop()!
      size++
      const x = i % w
      for (const n of [i - w, i + w, x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1]) {
        if (n < 0 || n >= w * h || isBg[n] || label[n]) continue
        label[n] = id
        stack.push(n)
      }
    }
    if (size > bestSize) {
      best = id
      bestSize = size
    }
  }

  // 3. Alpha: background and stray shapes go clear; edge pixels fade by how bg-like they are.
  const out = Buffer.from(data)
  for (let i = 0; i < w * h; i++) {
    if (label[i] !== best) {
      out[i * 4 + 3] = 0
      continue
    }
    const x = i % w
    const touchesBg = [i - w, i + w, x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1].some(
      (n) => n < 0 || n >= w * h || label[n] !== best,
    )
    if (touchesBg) {
      out[i * 4 + 3] = Math.round(Math.min(1, distBg(i) / (BG_TOLERANCE * 2.5)) * 255)
    }
  }
  return out
}

/**
 * The soft shadow each portrait casts on its card, baked into the file so the page doesn't run
 * a drop-shadow filter per portrait. Sizes are in output pixels (about 2.5 per CSS pixel at the
 * sizes the app shows portraits), and `room` is kept clear under the art for it to fall into.
 */
const SHADOW = { offset: 3, blur: 2, opacity: 0.35, room: 6 }

async function writePortrait(input: sharp.Sharp, id: string, kernel: 'lanczos3' | 'nearest') {
  const clear = { r: 0, g: 0, b: 0, alpha: 0 }
  const art = await input
    .trim({ background: clear })
    .resize(OUT_W, OUT_H - SHADOW.room, {
      fit: 'contain',
      position: 'bottom',
      background: clear,
      kernel,
    })
    .png()
    .toBuffer()
  const placed = await sharp(art)
    .extend({ bottom: SHADOW.room, background: clear })
    .png()
    .toBuffer()

  // The art's silhouette in the shadow colour, nudged down, then blurred.
  const { data } = await sharp(placed).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const [r, g, b] = tokens.shade.map((v) => Math.round(v * 255))
  const silhouette = Buffer.alloc(OUT_W * OUT_H * 4)
  for (let y = 0; y < OUT_H; y++) {
    for (let x = 0; x < OUT_W; x++) {
      const i = (y * OUT_W + x) * 4
      const from = y - SHADOW.offset
      silhouette[i] = r
      silhouette[i + 1] = g
      silhouette[i + 2] = b
      silhouette[i + 3] =
        from < 0 ? 0 : Math.round(data[(from * OUT_W + x) * 4 + 3] * SHADOW.opacity)
    }
  }
  const shadow = await sharp(silhouette, { raw: { width: OUT_W, height: OUT_H, channels: 4 } })
    .blur(SHADOW.blur)
    .png()
    .toBuffer()

  await sharp(shadow)
    .composite([{ input: placed }])
    // AVIF at 60 measures the same as WebP at 88 against the lossless render, at half the bytes.
    .avif({ quality: 60, effort: 9 })
    .toFile(path.join(OUT, `${id}.avif`))
}

/** The guide portrait for a unit, cut out to a transparent PNG (unscaled). */
async function guideCutout(id: string): Promise<Buffer> {
  const [x, y, w = FRAME.w] = guideFrames[id]
  const meta = await sharp(GUIDE).metadata()
  const left = Math.max(0, x - MARGIN.x)
  const top = Math.max(0, y - MARGIN.top)
  const region = {
    left,
    top,
    width: Math.min(meta.width! - left, w + MARGIN.x * 2),
    height: Math.min(meta.height! - top, FRAME.h + MARGIN.top + MARGIN.bottom),
  }
  const { data, info } = await sharp(GUIDE)
    .extract(region)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const cut = cutOut({ data, width: info.width, height: info.height })
  return sharp(cut, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer()
}

async function fromGuide(only?: string[]) {
  const ids = only ?? Object.keys(guideFrames)
  for (const id of ids) await writePortrait(sharp(await guideCutout(id)), id, 'lanczos3')
  console.log(`Cut out ${ids.length} portraits from the guide → ${OUT}`)
}

/** One 128×128 cell of the avatar sheet. */
function avatarCell([row, col]: Cell): sharp.Sharp {
  return sharp(AVATARS).extract({
    left: col * AVATAR_CELL,
    top: row * AVATAR_CELL,
    width: AVATAR_CELL,
    height: AVATAR_CELL,
  })
}

async function fromAvatars() {
  for (const [id, cell] of Object.entries(avatarCells)) {
    await writePortrait(sharp(await avatarCell(cell).png().toBuffer()), id, 'lanczos3')
  }
  const missing = Object.keys(guideFrames).filter((id) => !(id in avatarCells))
  if (missing.length) await fromGuide(missing)
  console.log(`Wrote ${Object.keys(avatarCells).length} portraits from the avatar sheet → ${OUT}`)
}

/** Small colour fingerprint (luma + red/blue balance) used to find guide portraits on the sheet. */
async function fingerprint(png: Buffer): Promise<number[]> {
  const [w, h] = [16, 22]
  const data = await sharp(png)
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize(w, h, { fit: 'fill' })
    .flatten({ background: '#808080' })
    .raw()
    .toBuffer()
  const v: number[] = []
  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]
    v.push(r * 0.3 + g * 0.59 + b * 0.11, r - b)
  }
  const mean = v.reduce((a, b) => a + b, 0) / v.length
  const c = v.map((x) => x - mean)
  const norm = Math.hypot(...c)
  return c.map((x) => x / norm)
}

/**
 * Review sheet: for each unit, the guide portrait, the chosen avatar cell (gold frame)
 * and the closest other cells, labelled r<row>c<col>. Use it to check `avatarCells`.
 */
async function review(out: string) {
  const cells: { cell: Cell; fp: number[] }[] = []
  for (let r = 0; r < AVATAR_GRID.rows; r++) {
    for (let c = 0; c < AVATAR_GRID.cols; c++) {
      const png = await avatarCell([r, c]).png().toBuffer()
      if ((await sharp(png).stats()).channels[3].max === 0) continue
      cells.push({ cell: [r, c], fp: await fingerprint(png) })
    }
  }
  const ids = Object.keys(guideFrames)
  const [tw, th, labelW] = [96, 112, 90]
  const per = 5
  const tiles: sharp.OverlayOptions[] = []
  const labels: string[] = []
  for (const [i, id] of ids.entries()) {
    const guide = await guideCutout(id)
    const fp = await fingerprint(guide)
    const chosen = avatarCells[id]
    const ranked = cells
      .map((x) => ({ ...x, s: x.fp.reduce((a, b, k) => a + b * fp[k], 0) }))
      .sort((a, b) => b.s - a.s)
      .filter((x) => !chosen || x.cell[0] !== chosen[0] || x.cell[1] !== chosen[1])
    const row: { png?: Buffer; cell?: Cell; label: string; gold?: boolean }[] = [
      { png: guide, label: 'guide' },
      ...(chosen ? [{ cell: chosen, label: `r${chosen[0]}c${chosen[1]}`, gold: true }] : []),
      ...ranked.slice(0, per - (chosen ? 2 : 1)).map((x) => ({
        cell: x.cell,
        label: `r${x.cell[0]}c${x.cell[1]} ${x.s.toFixed(2)}`,
      })),
    ]
    const y = i * (th + 18)
    labels.push(
      `<text x="6" y="${y + th / 2}" font-size="15" font-family="sans-serif">${id}</text>`,
    )
    for (const [j, t] of row.entries()) {
      const png = t.png ?? (await avatarCell(t.cell!).png().toBuffer())
      const x = labelW + j * (tw + 8)
      tiles.push({
        input: await sharp(png)
          .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .resize(tw, th, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .toBuffer(),
        left: x,
        top: y,
      })
      labels.push(
        `<text x="${x}" y="${y + th + 14}" font-size="12" font-family="sans-serif">${t.label}</text>`,
      )
      if (t.gold) {
        labels.push(
          `<rect x="${x - 2}" y="${y - 2}" width="${tw + 4}" height="${th + 4}" fill="none" stroke="#c89400" stroke-width="3"/>`,
        )
      }
    }
  }
  const width = labelW + per * (tw + 8)
  const height = ids.length * (th + 18)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${labels.join('')}</svg>`
  await sharp({ create: { width, height, channels: 3, background: '#cec5bb' } })
    .composite([...tiles, { input: Buffer.from(svg), left: 0, top: 0 }])
    .png()
    .toFile(out)
  console.log(`Review sheet → ${out}`)
}

async function fromDir(dir: string) {
  const files = readdirSync(dir).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f))
  const known = new Set(Object.keys(guideFrames))
  let n = 0
  for (const file of files) {
    const id = path.parse(file).name.toLowerCase()
    if (!known.has(id)) {
      console.warn(`skip ${file}: "${id}" isn't a unit id`)
      continue
    }
    // Keep the whole image (transparent edges trimmed); scale small pixel art up crisply.
    const src = sharp(path.join(dir, file)).ensureAlpha()
    const { width = OUT_W } = await src.metadata()
    await writePortrait(src, id, width < OUT_W / 2 ? 'nearest' : 'lanczos3')
    n++
  }
  console.log(`Imported ${n} portraits from ${dir}`)
}

async function contactSheet(out: string, background = '#cec5bb') {
  const ids = Object.keys(guideFrames).filter((id) => existsSync(path.join(OUT, `${id}.avif`)))
  const cols = 10
  const [cw, ch] = [OUT_W / 2 + 12, OUT_H / 2 + 12]
  const tiles = await Promise.all(
    ids.map(async (id, i) => ({
      input: await sharp(path.join(OUT, `${id}.avif`))
        .resize(OUT_W / 2, OUT_H / 2)
        .toBuffer(),
      left: (i % cols) * cw + 6,
      top: Math.floor(i / cols) * ch + 6,
    })),
  )
  await sharp({
    create: {
      width: cols * cw,
      height: Math.ceil(ids.length / cols) * ch,
      channels: 3,
      background,
    },
  })
    .composite(tiles)
    .png()
    .toFile(out)
  console.log(`Contact sheet of ${ids.length} portraits → ${out}`)
}

mkdirSync(OUT, { recursive: true })
const [mode, arg] = process.argv.slice(2)
if (mode === 'avatars') await fromAvatars()
else if (mode === 'review' && arg) await review(path.resolve(arg))
else if (mode === 'guide') await fromGuide()
else if (mode === 'import' && arg) await fromDir(path.resolve(arg))
else if (mode === 'sheet' && arg) await contactSheet(path.resolve(arg), process.argv[4])
else {
  console.error(
    'Usage: node scripts/portraits.ts <avatars | review <out.png> | guide | import <dir> | sheet <out.png>>',
  )
  process.exit(1)
}
