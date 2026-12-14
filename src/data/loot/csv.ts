/**
 * The loot tables as CSV: the form they are kept in, in docs/reference/loot/<id>.csv, and the
 * one to check or correct by hand. `scripts/loot.ts` reads these and writes the JSON the app
 * loads; the app never reads them itself.
 *
 * One row is one drop, and every row says in full where it belongs, so the file sorts and
 * filters in a spreadsheet:
 *
 *   area     the dungeon's area id ("b51-75", "vaasa")
 *   place    where the battle is ("B64", "Sanctum of Vaasa")
 *   chapter  4, coda, or empty
 *   variant  which of the place's battles this is ("Special", "Line-up 2"), or empty
 *   kind     what sort of variant: story, special, fork or alt; empty with no variant
 *   boss     yes, or empty
 *   unit     which enemy of the battle, counted from 1; an enemy with two drops has two rows
 *   enemy    its name
 *   x, y     its starting tile, counted from 0; both empty where none was recorded
 *   item     what it can drop
 *   qty      how many at once, when more than one
 *   rate     the chance, in percent
 *   note     the battle's note, on its first row
 *
 * A battle is the rows that share a place and variant, which have to sit together; battles and
 * the enemies in them are kept in the file's order. Apostrophes may be typed straight.
 */
import { categoryOrder } from './items.ts'
import { register, slug, type Catalogue } from './parse.ts'
import type { LootBattle, LootCategory, LootDungeon, LootSpawn, LootVariant } from './types.ts'

export const CSV_COLUMNS = [
  'area',
  'place',
  'chapter',
  'variant',
  'kind',
  'boss',
  'unit',
  'enemy',
  'x',
  'y',
  'item',
  'qty',
  'rate',
  'note',
] as const

type Column = (typeof CSV_COLUMNS)[number]

/** A dungeon without its battles: what the CSV doesn't hold. */
export type DungeonMeta = Omit<LootDungeon, 'battles'>

const KINDS: LootVariant['kind'][] = ['story', 'special', 'fork', 'alt']

/** Quotes a cell where the format needs it. */
export const cell = (value: string | number | undefined) => {
  const s = String(value ?? '')
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replaceAll('"', '""')}"` : s
}

/** Rows of cells from CSV text: quoted cells, doubled quotes and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') value += c
      else if (text[i + 1] === '"') {
        value += '"'
        i++
      } else quoted = false
    } else if (c === '"' && value === '') quoted = true
    else if (c === ',') {
      row.push(value)
      value = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(value)
      rows.push(row)
      row = []
      value = ''
    } else value += c
  }
  if (quoted) throw new Error('A quoted cell is never closed')
  if (value !== '' || row.length > 0) rows.push([...row, value])
  return rows
}

/** A dungeon's battles as CSV text, with the names its ids stand for. */
export function toCsv(dungeon: LootDungeon, catalogue: Catalogue): string {
  // Straight apostrophes, so a name can be typed into a search or a cell as the keyboard has it.
  const plain = (s: string | undefined) => s?.replaceAll('’', "'")
  const lines = [CSV_COLUMNS.join(',')]
  for (const battle of dungeon.battles) {
    let first = true
    for (const [n, spawn] of battle.enemies.entries()) {
      for (const drop of spawn.drops) {
        const row: Record<Column, string | number | undefined> = {
          area: battle.area,
          place: plain(battle.label),
          chapter: battle.chapter,
          variant: plain(battle.variant?.label),
          kind: battle.variant?.kind,
          boss: battle.boss ? 'yes' : '',
          unit: n + 1,
          enemy: plain(catalogue.enemies.get(spawn.enemy)),
          x: spawn.pos?.[0],
          y: spawn.pos?.[1],
          item: plain(catalogue.items.get(drop.item)),
          qty: drop.qty,
          rate: drop.rate,
          note: first ? plain(battle.note) : '',
        }
        lines.push(CSV_COLUMNS.map((c) => cell(row[c])).join(','))
        first = false
      }
    }
  }
  return lines.join('\n') + '\n'
}

/** A whole number in a cell, or `undefined` for an empty one. */
function whole(value: string, what: string, fail: (why: string) => never) {
  if (value === '') return undefined
  if (!/^\d+$/.test(value)) return fail(`"${value}" is not a ${what}`)
  return Number(value)
}

/**
 * A dungeon from its CSV, adding the enemies and items it names to the catalogue. It stops on
 * any row that doesn't add up, naming the line, so a slip in a hand edit shows up here and not
 * as a wrong table in the app.
 */
export function fromCsv(text: string, meta: DungeonMeta, catalogue: Catalogue): LootDungeon {
  const [header, ...rows] = parseCsv(text)
  if (header?.join(',') !== CSV_COLUMNS.join(','))
    throw new Error(`${meta.id}: the first line has to be\n  ${CSV_COLUMNS.join(',')}`)

  const areas = new Set(meta.areas.map((a) => a.id))
  const battles: LootBattle[] = []
  const keys = new Set<string>()
  let battle: LootBattle | undefined
  let key: string | undefined
  let spawn: LootSpawn | undefined
  let unit = 0
  const units = new Set<number>()

  for (const [i, cells] of rows.entries()) {
    const fail = (why: string): never => {
      throw new Error(`${meta.id}, line ${i + 2}: ${why}\n  ${cells.join(',')}`)
    }
    if (cells.every((c) => c.trim() === '')) continue
    if (cells.length !== CSV_COLUMNS.length)
      fail(`${cells.length} cells where ${CSV_COLUMNS.length} belong`)
    // Typographic apostrophes are what the app shows, however the cell was typed.
    const at = (c: Column) => cells[CSV_COLUMNS.indexOf(c)].trim().replaceAll("'", '’')

    const place = at('place')
    if (!place) fail('no place')
    if (!areas.has(at('area'))) fail(`"${at('area')}" is not one of this dungeon’s areas`)
    const chapter = at('chapter')
    if (chapter !== '' && chapter !== '4' && chapter !== 'coda')
      fail(`"${chapter}" is not a chapter: 4, coda or empty`)
    const kind = at('kind') as LootVariant['kind'] | ''
    if (kind !== '' && !KINDS.includes(kind)) fail(`"${kind}" is not a kind of variant`)
    if ((kind === '') !== (at('variant') === '')) fail('variant and kind go together')
    const boss = at('boss')
    if (boss !== '' && boss !== 'yes') fail(`boss is "yes" or empty, not "${boss}"`)

    const rowKey = [at('area'), place, chapter, at('variant'), kind, boss].join('|')
    if (rowKey !== key) {
      const id = slug(`${meta.id} ${place} ${at('variant')}`)
      if (keys.has(id))
        fail(
          `"${place}" ${at('variant')} is already a battle. A battle’s rows sit together, and a place’s battles each need their own variant`,
        )
      keys.add(id)
      key = rowKey
      battle = {
        id,
        area: at('area'),
        label: place,
        ...(chapter && { chapter: chapter === '4' ? 4 : 'coda' }),
        ...(kind && { variant: { kind, label: at('variant') } }),
        ...(boss && { boss: true }),
        enemies: [],
      }
      battles.push(battle)
      spawn = undefined
      unit = 0
      units.clear()
    }

    const note = at('note')
    if (note) {
      if (battle!.note && battle!.note !== note) fail('a second note for this battle')
      battle!.note = note
    }

    const n = whole(at('unit'), 'unit number', fail)
    if (!n) return fail('no unit number')
    const enemy = at('enemy')
    if (!enemy) fail('no enemy')
    const x = whole(at('x'), 'tile', fail)
    const y = whole(at('y'), 'tile', fail)
    if ((x === undefined) !== (y === undefined)) fail('x and y go together')
    const enemyId = register(catalogue.enemies, enemy, fail)

    if (n !== unit) {
      if (units.has(n)) fail(`unit ${n} already has its rows: they have to sit together`)
      units.add(n)
      unit = n
      spawn = {
        enemy: enemyId,
        ...(x !== undefined && y !== undefined && { pos: [x, y] as [number, number] }),
        drops: [],
      }
      battle!.enemies.push(spawn)
    } else if (spawn!.enemy !== enemyId || spawn!.pos?.[0] !== x || spawn!.pos?.[1] !== y)
      fail(`unit ${n} is a different enemy or tile on the row before`)

    if (!at('item')) fail('no item')
    const item = register(catalogue.items, at('item'), fail)
    const qty = whole(at('qty'), 'quantity', fail)
    if (qty !== undefined && qty < 2) fail('qty is for more than one; leave it empty otherwise')
    const rate = whole(at('rate'), 'drop rate', fail)
    if (rate === undefined || rate > 100) return fail('the rate has to be from 0 to 100')
    if (spawn!.drops.some((d) => d.item === item && d.qty === qty && d.rate === rate))
      fail('the same drop twice for one enemy')
    spawn!.drops.push({ item, rate, ...(qty && { qty }) })
  }
  if (battles.length === 0) throw new Error(`${meta.id}: no rows`)

  // The note goes ahead of the enemies in the JSON, where the page parser puts it.
  const ordered = battles.map(({ note, enemies, ...rest }) => ({
    ...rest,
    ...(note && { note }),
    enemies,
  }))
  const used = new Set(ordered.map((b) => b.area))
  return {
    id: meta.id,
    name: meta.name,
    short: meta.short,
    areas: meta.areas.filter((a) => used.has(a.id)),
    notes: meta.notes,
    battles: ordered,
  }
}

export const ITEM_COLUMNS = ['item', 'category', 'source'] as const

/**
 * Where a category came from: the spreadsheet's colours, the item's own name, a player who
 * knows the game, or a guess.
 */
const SOURCES = ['sheet', 'name', 'checked', 'guess']

/**
 * What each item is, from docs/reference/loot/items.csv: one row an item, with its category and
 * where that came from. Names come back with typographic apostrophes, as the tables have them.
 */
export function itemCategories(text: string): Map<string, LootCategory> {
  const [header, ...rows] = parseCsv(text)
  if (header?.join(',') !== ITEM_COLUMNS.join(','))
    throw new Error(`items.csv: the first line has to be\n  ${ITEM_COLUMNS.join(',')}`)
  const categories = new Map<string, LootCategory>()
  for (const [i, cells] of rows.entries()) {
    const fail = (why: string): never => {
      throw new Error(`items.csv, line ${i + 2}: ${why}\n  ${cells.join(',')}`)
    }
    if (cells.every((c) => c.trim() === '')) continue
    if (cells.length !== ITEM_COLUMNS.length) fail(`${cells.length} cells where 3 belong`)
    const [item, category, source] = cells.map((c) => c.trim().replaceAll("'", '’'))
    if (!item) fail('no item')
    if (!categoryOrder.includes(category as LootCategory))
      fail(`"${category}" is not a category: ${categoryOrder.join(', ')}`)
    if (!SOURCES.includes(source)) fail(`"${source}" is not a source: ${SOURCES.join(', ')}`)
    if (categories.has(item)) fail(`"${item}" is listed twice`)
    categories.set(item, category as LootCategory)
  }
  return categories
}
