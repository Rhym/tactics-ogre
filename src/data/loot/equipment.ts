/**
 * The community equipment sheet, as kept in docs/reference/equipment/, turned into what the
 * Loot page's item drawer shows. `scripts/loot.ts` runs this; the app never reads the CSV.
 *
 *   weapons.csv, armour.csv  the sheet's Weapon List and Armor List tabs, as `npm run
 *                            loot:equipment` fetched them: one row an item, the sheet's own
 *                            column names, the type filled down onto every row
 *   sets.csv                 the sheet's set bonus tab, tidied by hand to one row a set
 *   effects.csv              kept by hand: what each effect the items name does
 *
 * Only what drops in the loot tables is kept, matched by name with allowance for apostrophes,
 * spacing and case.
 */
import { cell, parseCsv } from './csv.ts'
import { slug } from './parse.ts'
import {
  GEAR_STATS,
  type GearData,
  type GearEffect,
  type GearPair,
  type GearRef,
  type GearSet,
  type LootGear,
  type LootItem,
} from './types.ts'

export const EQUIPMENT_SHEET = '1QeEj1TD5eIze9i-HIl4DO6pZ9J3WClmg6n1316MlJts'

/**
 * The tabs the import fetches, by gid, and how many items each held when it was first read: a
 * fetch that comes back shorter has lost rows.
 */
export const EQUIPMENT_TABS = [
  { file: 'weapons', gid: '0', type: 'Weapon Type', rows: 298 },
  { file: 'armour', gid: '709222628', type: 'Armor Type', rows: 160 },
] as const

export const SET_COLUMNS = ['set', 'pieces', 'bonus', 'effect', 'requirement'] as const

export const EFFECT_COLUMNS = ['effect', 'description'] as const

/**
 * Uniques that are not equipment, so the sheet has no row for them: books, a relic and the
 * Ring of the Dead.
 */
export const NOT_EQUIPMENT = new Set([
  'book-of-the-dead',
  'ensanguined-rood',
  'gorgon-head',
  'ring-of-the-dead',
  'seal-of-rebirth',
])

/** A name as matching sees it: case, apostrophes, spaces and punctuation set aside. */
export const matchKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9+]/g, '')

/**
 * A tab as the sheet exports it → the CSV kept: blank columns and rows dropped, and the type,
 * which the sheet writes only on the first row of each group, filled down.
 */
export function tidyTab(text: string, typeColumn: string): { csv: string; rows: number } {
  const [header, ...rows] = parseCsv(text)
  if (header?.[0] !== typeColumn)
    throw new Error(`Expected the first column to be "${typeColumn}", not "${header?.[0]}"`)
  const keep = header.flatMap((name, i) => (name.trim() ? [i] : []))
  let type = ''
  const out = [keep.map((i) => header[i])]
  for (const cells of rows) {
    if (cells.every((c) => c.trim() === '')) continue
    type = cells[0].trim() || type
    out.push(keep.map((i) => (i === 0 ? type : (cells[i] ?? '').trim())))
  }
  return { csv: out.map((r) => r.map(cell).join(',')).join('\n') + '\n', rows: out.length - 1 }
}

/** The rows of a kept tab, by column name. */
function readTab(text: string, file: string) {
  const [header, ...rows] = parseCsv(text)
  if (!header?.includes('Name')) throw new Error(`${file}.csv: no Name column`)
  return rows
    .filter((cells) => cells.some((c) => c.trim()))
    .map((cells, i) => {
      const row = Object.fromEntries(header.map((name, j) => [name, (cells[j] ?? '').trim()]))
      return { row, line: i + 2 }
    })
}

type Row = Record<string, string>

/** A cell's number, or null for a blank or a dash. */
function num(value: string | undefined): number | null {
  if (!value || value === '-') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

/** The sheet's misspellings, put right as it is read, so a fresh fetch keeps them right. */
const SPELLING: Record<string, string> = { Torndado: 'Tornado' }

/** A cell's text, or undefined for a blank or a dash. */
const text = (value: string | undefined) =>
  value && value !== '-' && value !== 'N/A'
    ? value.replace(/\s+x\s+(\d)/g, ' x$1').replace(/\w+/g, (word) => SPELLING[word] ?? word)
    : undefined

/** The sheet's damage words, where they differ from the resistance columns'. */
const DAMAGE: Record<string, string> = { Crushing: 'Crush', Slashing: 'Slash', Piercing: 'Pierce' }

/** "30 Slashing" → ["Slash", 30]: named as its resistance is, so both take the same icon. */
function bonusPair(value: string | undefined, column: string): GearPair | undefined {
  const t = text(value)
  if (!t) return undefined
  const m = /^(-?\d+)\s+(\w+)$/.exec(t)
  const name = m && (DAMAGE[m[2]] ?? m[2])
  if (!name || !Object.values(RESIST).some((names: readonly string[]) => names.includes(name)))
    throw new Error(`${column}: can't read "${t}" as a number and a damage, element or race`)
  return [name, Number(m[1])]
}

const RESIST = {
  physical: ['Crush', 'Slash', 'Pierce'],
  elemental: ['Air', 'Earth', 'Lightning', 'Water', 'Fire', 'Ice', 'Light', 'Dark'],
  racial: ['Human', 'Beast', 'Reptile', 'Dragon', 'Divine', 'Umbra', 'Faerie', 'Phantom', 'Golem'],
} as const

/** The set a hidden effect names, if it names one: "Dragonslayer Set" → "dragonslayer". */
const setOf = (hidden: string | undefined) => {
  const m = hidden && /^(.+?)\s+Set$/i.exec(hidden)
  return m ? slug(m[1]) : undefined
}

/** One row of the sheet as the drawer shows it. */
function toGear(row: Row, slot: LootGear['slot'], typeColumn: string): LootGear {
  const pairs = (labels: [column: string, label: string][]) =>
    labels.flatMap(([column, label]): GearPair[] => {
      const n = num(row[column])
      return n === null ? [] : [[label, n]]
    })

  const column = (stat: (typeof GEAR_STATS)[number]) =>
    stat === 'RANGE' ? 'Range' : stat === 'WEIGHT' ? 'WT' : stat

  const bonus = (['Physical', 'Elemental', 'Racial'] as const)
    .map((kind) => {
      const name = row[`${kind} Bonus/Cap`] === undefined ? `${kind} Bonus` : `${kind} Bonus/Cap`
      return bonusPair(row[name], name)
    })
    .filter((b) => b !== undefined)

  let resist: LootGear['resist']
  if (slot === 'armour') {
    resist = {}
    for (const [group, columns] of Object.entries(RESIST) as [
      keyof typeof RESIST,
      readonly string[],
    ][]) {
      const found = pairs(columns.map((c) => [c, c])).filter(([, v]) => v !== 0)
      if (found.length > 0) resist[group] = found
    }
    if (Object.keys(resist).length === 0) resist = undefined
  }

  // Each effect keys its line in effects.csv: the effect's own name for most, without the uses
  // or the rate; the label for the two whose meaning is the same on every item.
  const effects: GearEffect[] = []
  const effect = (label: string, value: string | undefined, about = value) =>
    value && effects.push(about ? [label, value, about] : [label, value])
  effect('Skill bonus', text(row['Skill Bonus']), 'Skill bonus')
  // "Spell Range +5" → "+5": the label says the rest.
  effect('Spell range', text(row['Spell Range'])?.replace(/^Spell Range\s*/i, ''), 'Spell range')
  const onHit = text(row['On-Hit Effect'])
  const rate = text(row['Infliction Rate'])
  effect('On hit', onHit && (rate ? `${onHit} (${rate})` : onHit), onHit)
  // "Firestorm II x3" → "Firestorm II (3 uses a battle)": the count is per battle, and refills.
  const onUse = /^(.+?)(?:\s+x(\d+))?$/.exec(text(row['On-Use Effect']) ?? '')
  if (onUse) {
    const [, name, uses] = onUse
    const count = uses && ` (${uses} ${uses === '1' ? 'use' : 'uses'} a battle)`
    effect('On use', `${name}${count || ''}`, name)
  }
  effect('Battle ability', text(row['Battle Ability']))
  effect('Move type', text(row['Move Type']))
  const hidden = text(row['Hidden Effect'])
  const set = setOf(hidden)
  if (!set) effect('Hidden effect', hidden)

  const access = text(row['Class Access'])
  // Most items say how many classes can use them, or "All Classes", which the drawer leaves out;
  // a class name in their place ("Songstress") is said as an effect.
  if (access && !/^(\d+ Classes?|All Classes)$/i.test(access)) effect('Only for', access, '')

  return {
    slot,
    type: row[typeColumn],
    ...(text(row.Rarity) && { rarity: row.Rarity }),
    stats: GEAR_STATS.map((stat) => num(row[column(stat)])),
    bonus,
    ...(resist && { resist }),
    effects,
    ...(set && { set }),
  }
}

/** sets.csv → the sets, by id. */
export function readSets(csv: string): Map<string, Omit<GearSet, 'pieces'> & { pieces: string[] }> {
  const [header, ...rows] = parseCsv(csv)
  if (header?.join(',') !== SET_COLUMNS.join(','))
    throw new Error(`sets.csv: the first line has to be\n  ${SET_COLUMNS.join(',')}`)
  const sets = new Map<string, Omit<GearSet, 'pieces'> & { pieces: string[] }>()
  for (const [i, cells] of rows.entries()) {
    if (cells.every((c) => c.trim() === '')) continue
    const [name, pieces, bonus, effect, requirement] = cells.map((c) => c.trim())
    if (!name || !pieces || !effect) throw new Error(`sets.csv, line ${i + 2}: a cell is empty`)
    sets.set(slug(name), {
      name,
      bonus,
      effect,
      requirement,
      pieces: pieces.split(';').map((p) => p.trim()),
    })
  }
  return sets
}

/** effects.csv → what each effect does, by its name. */
export function readEffects(csv: string): Map<string, string> {
  const [header, ...rows] = parseCsv(csv)
  if (header?.join(',') !== EFFECT_COLUMNS.join(','))
    throw new Error(`effects.csv: the first line has to be\n  ${EFFECT_COLUMNS.join(',')}`)
  const effects = new Map<string, string>()
  for (const [i, cells] of rows.entries()) {
    if (cells.every((c) => c.trim() === '')) continue
    const [name, description] = cells.map((c) => c.trim())
    if (!name || !description) throw new Error(`effects.csv, line ${i + 2}: a cell is empty`)
    if (effects.has(name)) throw new Error(`effects.csv, line ${i + 2}: "${name}" again`)
    effects.set(name, description)
  }
  return effects
}

/**
 * The equipment sheet, cut down to the loot items: their gear, the sets they belong to and what
 * their effects do. Stops on any name that doesn't add up.
 */
export function buildGear(
  files: { weapons: string; armour: string; sets: string; effects: string },
  items: LootItem[],
): GearData {
  const byKey = new Map(items.map((item) => [matchKey(item.name), item]))
  const ref = (name: string): GearRef => {
    const id = byKey.get(matchKey(name))?.id
    return { name: name.replaceAll("'", '’'), ...(id && { id }) }
  }

  const rows = [
    ...readTab(files.weapons, 'weapons').map((r) => ({ ...r, slot: 'weapon' as const })),
    ...readTab(files.armour, 'armour').map((r) => ({ ...r, slot: 'armour' as const })),
  ]
  const typeColumn = (slot: LootGear['slot']) => (slot === 'weapon' ? 'Weapon Type' : 'Armor Type')

  const gear: GearData['items'] = {}
  const names = new Map<string, string>()

  for (const { row, line, slot } of rows) {
    const key = matchKey(row.Name)
    if (!key)
      throw new Error(`${slot === 'weapon' ? 'weapons' : 'armour'}.csv, line ${line}: no name`)
    names.set(key, row[typeColumn(slot)])
    const item = byKey.get(key)
    if (item) {
      if (gear[item.id])
        throw new Error(`"${item.name}" matches two rows of the equipment sheet; add an alias`)
      gear[item.id] = toGear(row, slot, typeColumn(slot))
    }
  }

  const sets: GearData['sets'] = {}
  for (const [id, set] of readSets(files.sets)) {
    sets[id] = {
      ...set,
      pieces: set.pieces.map((piece) => {
        const type = names.get(matchKey(piece))
        if (!type)
          throw new Error(`sets.csv: "${piece}" (${set.name}) isn't in the equipment sheet`)
        return { ...ref(piece), type }
      }),
    }
  }

  const fail: string[] = []
  for (const item of items) {
    const g = gear[item.id]
    if (g?.set && !sets[g.set])
      fail.push(`"${item.name}" names a set sets.csv doesn't have: ${g.set}`)
    if (g) continue
    if (item.category === 'relic' || item.category === 'cursed')
      fail.push(`${item.category} "${item.name}" has no row in the equipment sheet`)
    if (item.category === 'unique' && !NOT_EQUIPMENT.has(item.id))
      fail.push(
        `unique "${item.name}" has no row in the equipment sheet, nor is it in NOT_EQUIPMENT`,
      )
  }
  // Every effect the items name says what it does, and every line of effects.csv is for one.
  const known = readEffects(files.effects)
  const used = new Set(
    Object.values(gear).flatMap((g) => g.effects.flatMap(([, , about]) => about ?? [])),
  )
  const effects: GearData['effects'] = {}
  for (const about of [...used].sort()) {
    const description = known.get(about)
    if (description) effects[about] = description
    else fail.push(`effects.csv has no line for "${about}"`)
  }
  for (const name of known.keys())
    if (!used.has(name)) fail.push(`effects.csv has a line for "${name}", which no item names`)

  if (fail.length > 0) throw new Error(`Equipment:\n  ${fail.join('\n  ')}`)

  return { items: gear, sets, effects }
}
