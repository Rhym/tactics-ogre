/**
 * Text as SVG paths, read straight from a TrueType WOFF file.
 *
 * sharp's own text rendering (Pango) ignores font files on macOS and falls back to Helvetica,
 * so the scripts draw lettering from the glyph outlines instead. This handles what the app's
 * fonts need: WOFF 1 (zlib) wrapping TrueType outlines, a format 4 cmap and simple glyphs.
 * There's no kerning, which is fine for the widely spaced caps it's used for.
 */
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

type Font = {
  unitsPerEm: number
  glyphFor: (char: string) => number
  advance: (glyph: number) => number
  outline: (glyph: number) => string
}

/** Unpacks a WOFF 1 file into its tables, by tag. */
function woffTables(woff: Buffer): Map<string, Buffer> {
  if (woff.toString('latin1', 0, 4) !== 'wOFF') throw new Error('Not a WOFF 1 file')
  const tables = new Map<string, Buffer>()
  for (let i = 0; i < woff.readUInt16BE(12); i++) {
    const entry = 44 + i * 20
    const offset = woff.readUInt32BE(entry + 4)
    const compressed = woff.readUInt32BE(entry + 8)
    const length = woff.readUInt32BE(entry + 12)
    const data = woff.subarray(offset, offset + compressed)
    tables.set(
      woff.toString('latin1', entry, entry + 4),
      compressed < length ? inflateSync(data) : data,
    )
  }
  return tables
}

export function loadWoff(file: string): Font {
  const tables = woffTables(readFileSync(file))
  const table = (tag: string) => {
    const data = tables.get(tag)
    if (!data) throw new Error(`${file}: no ${tag} table`)
    return data
  }
  const [head, hhea, hmtx, loca, glyf, cmap] = ['head', 'hhea', 'hmtx', 'loca', 'glyf', 'cmap'].map(
    table,
  )
  const longLoca = head.readInt16BE(50) === 1
  const metrics = hhea.readUInt16BE(34)

  // Format 4 subtable of the Unicode (platform 0) or Windows Unicode BMP (3, 1) encoding.
  let sub = -1
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const [platform, encoding] = [cmap.readUInt16BE(4 + i * 8), cmap.readUInt16BE(6 + i * 8)]
    const offset = cmap.readUInt32BE(8 + i * 8)
    if ((platform === 0 || (platform === 3 && encoding === 1)) && cmap.readUInt16BE(offset) === 4) {
      sub = offset
      break
    }
  }
  if (sub < 0) throw new Error(`${file}: no format 4 cmap`)
  const segments = cmap.readUInt16BE(sub + 6) / 2
  const ends = sub + 14
  const starts = ends + segments * 2 + 2
  const deltas = starts + segments * 2
  const ranges = deltas + segments * 2

  function glyphFor(char: string): number {
    const code = char.codePointAt(0) ?? 0
    for (let s = 0; s < segments; s++) {
      if (code > cmap.readUInt16BE(ends + s * 2)) continue
      const start = cmap.readUInt16BE(starts + s * 2)
      if (code < start) return 0
      const delta = cmap.readInt16BE(deltas + s * 2)
      const range = cmap.readUInt16BE(ranges + s * 2)
      if (range === 0) return (code + delta) & 0xffff
      const glyph = cmap.readUInt16BE(ranges + s * 2 + range + (code - start) * 2)
      return glyph === 0 ? 0 : (glyph + delta) & 0xffff
    }
    return 0
  }

  const advance = (glyph: number) => hmtx.readUInt16BE(Math.min(glyph, metrics - 1) * 4)

  /** The glyph's outline as SVG path data, in font units with y pointing up. */
  function outline(glyph: number): string {
    const start = longLoca ? loca.readUInt32BE(glyph * 4) : loca.readUInt16BE(glyph * 2) * 2
    const end = longLoca ? loca.readUInt32BE(glyph * 4 + 4) : loca.readUInt16BE(glyph * 2 + 2) * 2
    if (start === end) return ''
    const g = glyf.subarray(start, end)
    const contours = g.readInt16BE(0)
    if (contours < 0) throw new Error(`Glyph ${glyph} is composite, which isn't supported`)

    const endPoints = Array.from({ length: contours }, (_, i) => g.readUInt16BE(10 + i * 2))
    const count = (endPoints.at(-1) ?? -1) + 1
    let p = 10 + contours * 2
    p += 2 + g.readUInt16BE(p)

    const flags: number[] = []
    while (flags.length < count) {
      const flag = g[p++]
      flags.push(flag)
      if (flag & 8) for (let r = g[p++]; r > 0; r--) flags.push(flag)
    }
    const coords = (short: number, same: number) => {
      let value = 0
      return flags.map((flag) => {
        if (flag & short) value += flag & same ? g[p++] : -g[p++]
        else if (!(flag & same)) {
          value += g.readInt16BE(p)
          p += 2
        }
        return value
      })
    }
    const xs = coords(2, 16)
    const ys = coords(4, 32)

    // Quadratic contours: two off-curve points in a row imply an on-curve point between them.
    let d = ''
    let first = 0
    for (const last of endPoints) {
      const points = Array.from({ length: last - first + 1 }, (_, i) => ({
        x: xs[first + i],
        y: ys[first + i],
        on: (flags[first + i] & 1) === 1,
      }))
      first = last + 1
      const at = points.findIndex((pt) => pt.on)
      const ring =
        at >= 0
          ? [...points.slice(at), ...points.slice(0, at)]
          : [
              {
                x: (points[0].x + points[1].x) / 2,
                y: (points[0].y + points[1].y) / 2,
                on: true,
              },
              ...points.slice(1),
              points[0],
            ]
      d += `M${ring[0].x} ${ring[0].y}`
      for (let i = 1; i <= ring.length; i++) {
        const pt = ring[i % ring.length]
        if (pt.on) {
          d += `L${pt.x} ${pt.y}`
          continue
        }
        const next = ring[(i + 1) % ring.length]
        const to = next.on ? next : { x: (pt.x + next.x) / 2, y: (pt.y + next.y) / 2 }
        d += `Q${pt.x} ${pt.y} ${to.x} ${to.y}`
        if (next.on) i++
      }
      d += 'Z'
    }
    return d
  }

  return { unitsPerEm: head.readUInt16BE(18), glyphFor, advance, outline }
}

/**
 * A line of text as one SVG <path>, with its baseline at `y` and the given letter spacing (in
 * ems). `anchor` says whether `x` is the line's start, middle or end. Returns the path and the
 * line's width.
 */
export function textPath(
  font: Font,
  text: string,
  {
    x,
    y,
    size,
    tracking = 0,
    anchor = 'start',
    fill,
  }: {
    x: number
    y: number
    size: number
    tracking?: number
    anchor?: 'start' | 'middle' | 'end'
    fill: string
  },
): { svg: string; width: number } {
  const scale = size / font.unitsPerEm
  const glyphs = [...text].map((char) => font.glyphFor(char))
  const advances = glyphs.map((glyph) => font.advance(glyph) * scale + tracking * size)
  // Trailing tracking isn't part of the line's visible width.
  const width = advances.reduce((sum, a) => sum + a, 0) - tracking * size
  let pen = x - (anchor === 'middle' ? width / 2 : anchor === 'end' ? width : 0)
  const parts = glyphs.map((glyph, i) => {
    const d = font.outline(glyph)
    const part = d
      ? `<path transform="translate(${pen.toFixed(2)} ${y}) scale(${scale} ${-scale})" d="${d}"/>`
      : ''
    pen += advances[i]
    return part
  })
  return { svg: `<g fill="${fill}">${parts.join('')}</g>`, width }
}
