import {
  categoryOrder,
  dungeons,
  isBestRate,
  lootRows,
  type LootArea,
  type LootBattle,
  type LootCategory,
  type LootDungeon,
  type LootFind,
  type LootRow,
  type LootSpawn,
} from '@/data/loot'

export type LootView = 'floor' | 'item'

/** What the Loot page is showing. Kept in the address, so a link or a refresh brings it back. */
export interface LootQuery {
  q: string
  view: LootView
  /** A dungeon id, or '' for all of them. */
  dungeon: string
  categories: LootCategory[]
}

export const emptyQuery: LootQuery = {
  q: '',
  view: 'floor',
  dungeon: '',
  categories: [],
}

export function parseQuery(params: URLSearchParams): LootQuery {
  const dungeon = params.get('d') ?? ''
  return {
    q: params.get('q') ?? '',
    view: params.get('view') === 'item' ? 'item' : 'floor',
    dungeon: dungeons.some((d) => d.id === dungeon) ? dungeon : '',
    categories: categoryOrder.filter((c) => params.getAll('cat').includes(c)),
  }
}

/** The address for a query, with nothing in it that is at its default. */
export function queryParams(query: LootQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.q.trim()) params.set('q', query.q.trim())
  if (query.view !== 'floor') params.set('view', query.view)
  if (query.dungeon) params.set('d', query.dungeon)
  for (const c of query.categories) params.append('cat', c)
  return params
}

/**
 * Lower case, with no apostrophes or hyphens: phones type ’ where keyboards type ', and nobody
 * types "2-H Sword" when "2h sword" will do.
 */
const fold = (s: string) => s.toLowerCase().replace(/['’-]/g, '')

/**
 * The words of a search, folded. Every one has to match a row for it to show. Words in double
 * quotes stay together: "the bow" is that phrase, not anything with "the" and "bow" in it.
 */
export const searchWords = (q: string) =>
  [...fold(q.replace(/[“”]/g, '"')).matchAll(/"([^"]+)"|(\S+)/g)]
    .map((m) => (m[1] ?? m[2]).replaceAll('"', '').trim())
    .filter(Boolean)

/**
 * A word that names a floor: "64", "b64", "2f". It matches that floor only, not B6 or B640, and
 * a bare number matches whatever is numbered so: B2, 2F and Floating Ruins 2.
 */
export const FLOOR = /^b?\d+f?$/

/**
 * The pattern that marks what a search matched in a name, or null when nothing would. Floor
 * words pick a place and aren't part of any name, so they're left out. The words are folded, so
 * an apostrophe or hyphen may sit between any two letters of the name they match. It is one
 * capture group, so splitting a name on it puts the matches at the odd places.
 */
export function markPattern(q: string): RegExp | null {
  const words = searchWords(q).filter((w) => !FLOOR.test(w))
  if (words.length === 0) return null
  const escape = (c: string) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const loose = (w: string) => [...w].map(escape).join("['’-]?")
  return new RegExp(`(${words.map(loose).join('|')})`, 'i')
}

interface Indexed {
  /** Everything a search can match, folded. */
  text: string
  item: string
  /** The floor words its place answers to: "b64" and "64" for B64. */
  floors: string[]
}

const index = new Map<LootRow, Indexed>(
  lootRows.map((row) => {
    const { dungeon, battle, enemy, item } = row
    return [
      row,
      {
        text: fold(
          [item.name, enemy.name, battle.label, battle.variant?.label, dungeon.name, dungeon.short]
            .filter(Boolean)
            .join(' '),
        ),
        item: fold(item.name),
        floors: (fold(battle.label).match(/\bb?\d+f?\b/g) ?? []).flatMap((w) => [
          w,
          w.replace(/\D/g, ''),
        ]),
      },
    ]
  }),
)

/** Whether a search is on: the page then shows who carries each drop without being asked. */
export const isSearching = (query: LootQuery) => searchWords(query.q).length > 0

/** Whether anything narrows the tables down: a search or a category. */
export const isFiltered = (query: LootQuery) => isSearching(query) || query.categories.length > 0

/** The drops a query lets through, in table order. */
export function findRows(query: LootQuery): LootRow[] {
  const words = searchWords(query.q)
  return lootRows.filter((row) => {
    if (query.dungeon && row.dungeon.id !== query.dungeon) return false
    if (query.categories.length > 0 && !query.categories.includes(row.item.category)) return false
    const indexed = index.get(row)!
    return words.every((w) =>
      FLOOR.test(w) ? indexed.floors.includes(w) : indexed.text.includes(w),
    )
  })
}

/**
 * One line of the page: an item, at one rate, in one battle, and every enemy there that carries
 * it. Within a battle an item's carriers nearly always share a rate, so this is a third fewer
 * lines than one per enemy, and it answers "what's here?" before "who has it?".
 */
export interface DropLine {
  dungeon: LootDungeon
  battle: LootBattle
  item: LootFind
  rate: number
  qty?: number
  /** One row for each enemy carrying it, in table order. */
  rows: LootRow[]
  /** Whether this is the best rate anywhere for the item, where that says something. */
  best: boolean
}

/** Rows gathered into lines, in the order each line first turns up. */
export function dropLines(rows: LootRow[]): DropLine[] {
  const lines = new Map<string, DropLine>()
  for (const row of rows) {
    const { dungeon, battle, item, drop } = row
    const key = `${battle.id}|${item.id}|${drop.rate}|${drop.qty ?? 1}`
    const line = lines.get(key)
    if (line) line.rows.push(row)
    else
      lines.set(key, {
        dungeon,
        battle,
        item,
        rate: drop.rate,
        qty: drop.qty,
        rows: [row],
        best: isBestRate(row),
      })
  }
  return [...lines.values()]
}

export interface BattleGroup {
  battle: LootBattle
  /** What drops here, of what is on show. */
  lines: DropLine[]
}

export interface DungeonGroup {
  dungeon: LootDungeon
  areas: { area: LootArea; battles: BattleGroup[] }[]
  battleCount: number
}

/**
 * Rows arranged as the dungeons are: area, battle, item. A battle is listed when some of its
 * drops are on show.
 */
export function groupByFloor(rows: LootRow[], query: LootQuery): DungeonGroup[] {
  const byBattle = new Map<LootBattle, LootRow[]>()
  for (const row of rows) {
    const found = byBattle.get(row.battle)
    if (found) found.push(row)
    else byBattle.set(row.battle, [row])
  }

  const groups: DungeonGroup[] = []
  for (const dungeon of dungeons) {
    if (query.dungeon && dungeon.id !== query.dungeon) continue
    const areas = dungeon.areas
      .map((area) => ({
        area,
        battles: dungeon.battles
          .filter((b) => b.area === area.id && byBattle.has(b))
          .map((battle): BattleGroup => ({ battle, lines: dropLines(byBattle.get(battle) ?? []) })),
      }))
      .filter((a) => a.battles.length > 0)
    const battleCount = areas.reduce((n, a) => n + a.battles.length, 0)
    if (battleCount > 0) groups.push({ dungeon, areas, battleCount })
  }
  return groups
}

export interface ItemGroup {
  category: LootCategory
  items: { item: LootFind; lines: DropLine[] }[]
}

/** Rows arranged by item, each with the places it drops, best rate first, under its category. */
export function groupByItem(rows: LootRow[]): ItemGroup[] {
  const byItem = new Map<LootFind, LootRow[]>()
  for (const row of rows) {
    const found = byItem.get(row.item)
    if (found) found.push(row)
    else byItem.set(row.item, [row])
  }
  return categoryOrder
    .map((category) => ({
      category,
      items: [...byItem]
        .filter(([item]) => item.category === category)
        .map(([item, found]) => ({
          item,
          // Stable, so equal rates stay in table order.
          lines: dropLines(found).sort((a, b) => b.rate - a.rate),
        }))
        .sort((a, b) => a.item.name.localeCompare(b.item.name)),
    }))
    .filter((g) => g.items.length > 0)
}

/** "18,7" for a tile, as the tables write it. */
export const positionText = (spawn: LootSpawn) =>
  spawn.pos ? `${spawn.pos[0]},${spawn.pos[1]}` : ''

/** "35%", or "?" where the tables give no rate. */
export const rateText = (rate: number) => (rate > 0 ? `${rate}%` : '?')

/**
 * Whether a dungeon is all CODA, or has CODA battles among Chapter 4 ones. The first is said
 * once on the dungeon's heading; the second on each CODA battle.
 */
export function codaSpan(dungeon: LootDungeon): 'all' | 'some' | 'none' {
  const coda = dungeon.battles.filter((b) => b.chapter === 'coda').length
  return coda === 0 ? 'none' : coda === dungeon.battles.length ? 'all' : 'some'
}
