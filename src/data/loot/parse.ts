/**
 * Turns the pasted text of a loot-table guide page into a dungeon's battles, and gathers the
 * enemies and items it names into a catalogue the battles refer to by id. Used by the import
 * step of `scripts/loot.ts` (which holds how each page is read), to make a dungeon's CSV for the
 * first time. From then on the CSV is what is kept and corrected; see ./csv.ts.
 *
 * The text is what a browser gives when the page is selected and copied: one line per table
 * row, cells separated by tabs.
 *
 *   Palace of the Dead B8 (Chapter 4) 📖      a heading opens a battle
 *   🍴 To access this battle, you'll need…    text before the table is the battle's note
 *   Enemy ⇥ Coordinates ⇥ Item ⇥ Drop rate    the column header opens the table
 *   Earth Dragon ⇥ 20,13 ⇥ Krystallos Ore 💎 ⇥ 25%     an enemy and its first drop
 *   Krystallos Ore x 5 💎 ⇥ 15%               another drop for that enemy
 *
 * Some tables have a fifth, empty "E & A" column. Those paste as the name on one line and the
 * rest of the row on a later one that starts with a tab.
 */
import type { LootArea, LootBattle, LootDungeon, LootSpawn, LootVariant } from './types.ts'

/** Where a battle belongs in its dungeon. */
export interface Place {
  label: string
  /** Area id. */
  area: string
  /** Position within the area. Battles of one place share it. */
  order: number
}

export interface BattleOverride {
  /** `null` for none, where the heading's icons would wrongly give one. */
  variant?: LootVariant | null
  /** `null` drops the note the page has. */
  note?: string | null
  boss?: boolean
  /** Sorts a place's battles: lower comes first. 0 if left out, and ties keep the page's order. */
  rank?: number
}

export interface DungeonConfig {
  id: string
  name: string
  short: string
  areas: LootArea[]
  notes: string[]
  /** Matches the lines that open a battle. */
  heading: RegExp
  /**
   * Where a heading's battle goes, given the heading without its chapter, version and icons
   * ("Palace of the Dead B5"). Called in page order, so it may remember the last heading.
   */
  place: (title: string) => Place
  /** Fixes for single battles, keyed `label#n`: the nth battle on the page with that label. */
  overrides?: Record<string, BattleOverride>
}

/** Ads and page furniture that land between the rows, and lines commented out with a #. */
const JUNK =
  /^(#|<$|Click here|More Information|Dear Ad-Block|Neoseeker is entirely|For users who prefer|Upgrade to |Support Neoseeker)/

/** The guide's icons: emoji, their joiners and variation selectors, and zero-width spaces. */
const ICONS = /\p{Extended_Pictographic}|\uFE0F|\u200D|\u200B/gu

/** Spellings that differ from the rest of the tables (as they read once tidied). */
const ITEM_ALIASES: Record<string, string> = {
  'Nathalork’s Rockcoat': 'Nathalork Rockcoat',
  'Golok (1H Katana)': 'Golok',
  GnomeII: 'Gnome II',
}
const ENEMY_ALIASES: Record<string, string> = {
  'Gremlin Rogues': 'Gremlin Rogue',
  'Pumkin Familiar': 'Pumpkin Familiar',
}

/** A cell or line without the icons, with typographic apostrophes and single spaces. */
const tidy = (s: string) =>
  s.replace(ICONS, '').replaceAll('Ⅱ', 'II').replaceAll("'", '’').replace(/\s+/g, ' ').trim()

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

interface Heading {
  title: string
  chapter?: 4 | 'coda'
  version?: number
  special: boolean
  story: boolean
  boss: boolean
  fork: boolean
}

function parseHeading(line: string): Heading {
  const chapter = /\(Chapter 4\)/i.test(line) ? 4 : /\(CODA\)/i.test(line) ? 'coda' : undefined
  const version = /\(v(\d+)\)/i.exec(line)?.[1]
  return {
    title: tidy(line.replace(/\((Chapter 4|CODA|Special|v\d+)\)/gi, '')),
    chapter,
    version: version ? Number(version) : undefined,
    special: /\(Special\)/i.test(line),
    story: line.includes('📖'),
    boss: line.includes('👿'),
    fork: line.includes('🍴'),
  }
}

/** What a heading's own markings say about its battle, if anything. */
function variantOf(h: Heading): LootVariant | undefined {
  if (h.story) return { kind: 'story', label: 'Story battle' }
  if (h.special) return { kind: 'special', label: 'Special' }
  if (h.fork) return { kind: 'fork', label: 'Heaven’s Fork' }
  if (h.version) return { kind: 'alt', label: `Version ${h.version}` }
  return undefined
}

interface Draft {
  heading: Heading
  place: Place
  /** Which battle with this label it is on the page, from 1. */
  nth: number
  /** Position on the page. */
  index: number
  notes: string[]
  enemies: LootSpawn[]
}

/**
 * The names behind the ids the tables use, gathered across every dungeon parsed with it: the
 * same enemy or item has one id wherever it turns up.
 */
export interface Catalogue {
  /** Item id → name. */
  items: Map<string, string>
  /** Enemy id → name. */
  enemies: Map<string, string>
}

export const newCatalogue = (): Catalogue => ({ items: new Map(), enemies: new Map() })

/** The id for a name, adding it to its catalogue. Two names may not share one. */
export function register(names: Map<string, string>, name: string, fail: (why: string) => never) {
  const id = slug(name)
  const taken = names.get(id)
  if (taken !== undefined && taken !== name)
    return fail(`"${name}" and "${taken}" would share the id "${id}"`)
  names.set(id, name)
  return id
}

export function parseDungeon(
  text: string,
  config: DungeonConfig,
  catalogue: Catalogue,
): LootDungeon {
  const drafts: Draft[] = []
  const seen: Record<string, number> = {}
  let current: Draft | undefined
  let enemy: LootSpawn | undefined
  /** A name waiting for the rest of its row (the five-column layout). */
  let pendingName: string | undefined
  let inTable = false

  const lines = text.split(/\r?\n/)
  for (const [i, line] of lines.entries()) {
    const fail = (why: string): never => {
      throw new Error(`${config.id}, line ${i + 1}: ${why}\n  ${JSON.stringify(line)}`)
    }
    const trimmed = line.trim()
    if (!trimmed || JUNK.test(trimmed)) continue

    if (!line.includes('\t') && config.heading.test(tidy(trimmed))) {
      if (pendingName) fail(`"${pendingName}" has no row before this heading`)
      const heading = parseHeading(trimmed)
      const place = config.place(heading.title)
      seen[place.label] = (seen[place.label] ?? 0) + 1
      current = {
        heading,
        place,
        nth: seen[place.label],
        index: drafts.length,
        notes: [],
        enemies: [],
      }
      drafts.push(current)
      enemy = undefined
      inTable = false
      continue
    }
    // Everything before the first heading is the page's introduction.
    if (!current) continue

    const cells = line.split('\t').map(tidy)
    if (cells[0] === 'Enemy' && cells.at(-1) === 'Drop rate') {
      inTable = true
      continue
    }
    if (!inTable) {
      const note = cells.filter(Boolean).join(' ')
      if (note) current.notes.push(note)
      continue
    }

    if (cells.length === 2 && cells[1] === '') {
      if (pendingName) fail(`"${pendingName}" has no row before this name`)
      pendingName = cells[0]
      continue
    }
    if (cells.length === 2) {
      if (!enemy) return fail('a drop with no enemy before it')
      addDrop(enemy, cells[0], cells[1], catalogue, fail)
      continue
    }
    if (cells.length !== 4 && cells.length !== 5) fail('not a table row')

    // Five columns: the second is the empty "E & A" one.
    const [name, pos, item, rate] = cells.length === 5 ? [cells[0], ...cells.slice(2)] : cells
    const who = name || pendingName
    if (!who) return fail('a row with no enemy name')
    if (name && pendingName) fail(`"${pendingName}" has no row before this one`)
    pendingName = undefined

    const xy = /^(\d+)\s*,\s*(\d+)$/.exec(pos)
    if (!xy) return fail(`"${pos}" is not a position`)
    const enemyName = tidy(who.replace(/[[\]]/g, ''))
    // 0,0 is what the tables hold where no position was recorded.
    const placed = xy[1] !== '0' || xy[2] !== '0'
    enemy = {
      enemy: register(catalogue.enemies, ENEMY_ALIASES[enemyName] ?? enemyName, fail),
      ...(placed && { pos: [Number(xy[1]), Number(xy[2])] }),
      drops: [],
    }
    current.enemies.push(enemy)
    addDrop(enemy, item, rate, catalogue, fail)
  }
  if (pendingName) throw new Error(`${config.id}: "${pendingName}" has no row at the end`)

  for (const d of drafts) {
    if (d.enemies.length === 0)
      throw new Error(`${config.id}: "${d.place.label}" (battle ${d.nth}) has no enemies`)
  }

  const areaIndex = new Map(config.areas.map((a, i) => [a.id, i]))
  for (const d of drafts) {
    if (!areaIndex.has(d.place.area))
      throw new Error(`${config.id}: "${d.place.label}" is in an unknown area "${d.place.area}"`)
  }
  for (const key of Object.keys(config.overrides ?? {})) {
    if (!drafts.some((d) => `${d.place.label}#${d.nth}` === key))
      throw new Error(`${config.id}: override "${key}" matches no battle`)
  }

  const override = (d: Draft) => config.overrides?.[`${d.place.label}#${d.nth}`] ?? {}
  const variants = new Map<Draft, LootVariant | undefined>()
  for (const d of drafts) {
    const o = override(d)
    variants.set(d, o.variant === null ? undefined : (o.variant ?? variantOf(d.heading)))
  }
  // Several plain battles in one place are only told apart by their line-up.
  const plain: Record<string, Draft[]> = {}
  for (const d of drafts) {
    if (!variants.get(d)) (plain[`${d.place.label}|${d.heading.chapter}`] ??= []).push(d)
  }
  for (const group of Object.values(plain)) {
    if (group.length < 2) continue
    for (const [n, d] of group.entries())
      variants.set(d, { kind: 'alt', label: `Line-up ${n + 1}` })
  }

  const ordered = drafts.toSorted(
    (a, b) =>
      areaIndex.get(a.place.area)! - areaIndex.get(b.place.area)! ||
      a.place.order - b.place.order ||
      (override(a).rank ?? 0) - (override(b).rank ?? 0) ||
      a.index - b.index,
  )

  const ids = new Set<string>()
  const battles = ordered.map((d): LootBattle => {
    const o = override(d)
    const variant = variants.get(d)
    const base = slug(`${config.id} ${d.place.label} ${variant?.label ?? ''}`)
    let id = base
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`
    ids.add(id)
    const note = o.note === null ? undefined : (o.note ?? (d.notes.join(' ') || undefined))
    return {
      id,
      area: d.place.area,
      label: d.place.label,
      ...(d.heading.chapter && { chapter: d.heading.chapter }),
      ...(variant && { variant }),
      ...((o.boss ?? d.heading.boss) && { boss: true }),
      ...(note && { note }),
      enemies: d.enemies,
    }
  })

  const used = new Set(battles.map((b) => b.area))
  return {
    id: config.id,
    name: config.name,
    short: config.short,
    areas: config.areas.filter((a) => used.has(a.id)),
    notes: config.notes,
    battles,
  }
}

function addDrop(
  enemy: LootSpawn,
  cell: string,
  rateCell: string,
  catalogue: Catalogue,
  fail: (why: string) => never,
) {
  const rate = /^(\d+)\s*%$/.exec(rateCell)
  if (!rate) return fail(`"${rateCell}" is not a drop rate`)
  const many = /^(.+?)\s+x\s*(\d+)$/.exec(cell)
  const name = many ? many[1] : cell
  if (!name) return fail('a drop with no item')
  const item = register(catalogue.items, ITEM_ALIASES[name] ?? name, fail)
  const qty = many ? Number(many[2]) : undefined
  // The page repeats a few rows word for word; one copy says all there is to say.
  if (enemy.drops.some((d) => d.item === item && d.qty === qty && d.rate === Number(rate[1])))
    return
  enemy.drops.push({ item, rate: Number(rate[1]), ...(qty && { qty }) })
}
