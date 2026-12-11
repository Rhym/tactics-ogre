/**
 * Colour helpers for the asset scripts. The tokens below mirror `src/index.css`; keep them in
 * step, because the scripts bake these colours into the art.
 */

export type RGB = [r: number, g: number, b: number]

/** OKLCH → gamma-encoded sRGB, each channel 0..1 (clamped). */
export function oklch(l: number, c: number, hDeg: number): RGB {
  const h = (hDeg * Math.PI) / 180
  const a = c * Math.cos(h)
  const b = c * Math.sin(h)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const linear = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
  return linear.map((v) => {
    const x = Math.min(1, Math.max(0, v))
    return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
  }) as RGB
}

/** An RGB colour as `#rrggbb`. */
export const hex = (rgb: RGB) =>
  '#' +
  rgb
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

export const tokens = {
  stonePage: oklch(0.82, 0.015, 62),
  stoneCard: oklch(0.855, 0.013, 62),
  stoneCardHi: oklch(0.9, 0.01, 62),
  stoneSunk: oklch(0.78, 0.016, 60),
  slate: oklch(0.37, 0.008, 48),
  gold: oklch(0.79, 0.15, 85),
  banner: oklch(0.55, 0.017, 58),
  /** Portrait drop shadow. */
  shade: oklch(0.2, 0.01, 50),
} satisfies Record<string, RGB>

/** W3C soft-light for one channel: `base` is the backdrop, `src` the texture. */
export function softLight(base: number, src: number): number {
  if (src <= 0.5) return base - (1 - 2 * src) * base * (1 - base)
  const d = base <= 0.25 ? ((16 * base - 12) * base + 4) * base : Math.sqrt(base)
  return base + (2 * src - 1) * (d - base)
}
