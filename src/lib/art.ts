/** URL of a flavour image in public/art (see scripts/assets.ts). */
export function artUrl(name: string) {
  return `${import.meta.env.BASE_URL}art/${name}.webp`
}

/** URL of a portrait in public/portraits (see scripts/portraits.ts). */
export function portraitUrl(id: string) {
  return `${import.meta.env.BASE_URL}portraits/${id}.webp`
}
