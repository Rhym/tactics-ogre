import type { SpriteName } from '@/data/types'

/*
 * Art and portraits are imported instead of being served from public/, so the build gives each
 * file a hashed name. The host can then cache them forever, and the service worker's install
 * reuses the copies the page already downloaded instead of fetching them a second time.
 * (The emblems and sprites are a few hundred bytes each, so Vite inlines them: no requests at all.)
 */
const art = byName(
  import.meta.glob<string>(
    '../assets/art/{logo.avif,map-banner.avif,emblem-*.webp,dragon-*.webp,person-*.webp}',
    {
      eager: true,
      query: '?url',
      import: 'default',
    },
  ),
)
const portraits = byName(
  import.meta.glob<string>('../assets/portraits/*.avif', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)

/** Re-keys a glob result by bare file name: `../assets/art/logo.avif` → `logo`. */
function byName(files: Record<string, string>): Record<string, string | undefined> {
  return Object.fromEntries(
    Object.entries(files).map(([file, url]) => [file.slice(file.lastIndexOf('/') + 1, -5), url]),
  )
}

type ArtName = 'logo' | 'map-banner' | `emblem-${'law' | 'neutral' | 'chaos'}` | SpriteName

/** URL of a flavour image in src/assets/art (see scripts/assets.ts). */
export function artUrl(name: ArtName) {
  return art[name]
}

/** URL of a portrait in src/assets/portraits (see scripts/portraits.ts), if the unit has one. */
export function portraitUrl(id: string) {
  return portraits[id]
}
