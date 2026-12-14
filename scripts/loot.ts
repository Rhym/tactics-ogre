/**
 * Loot tables: docs/reference/loot/<id>.csv → src/data/loot/generated/
 *
 *   node scripts/loot.ts                                build the JSON from the CSV files
 *   node scripts/loot.ts import <id> <pasted.txt>       make a dungeon's CSV from a guide page
 *   node scripts/loot.ts equipment                      fetch the equipment sheet's tabs
 *
 * The CSV files are what is kept: one row per drop, laid out as src/data/loot/csv.ts describes,
 * plus items.csv, which says what kind of thing each item is.
 * Building leaves out the filler (Krystallos Ore and Glass Pumpkins, which nearly every enemy
 * carries) and writes one JSON file per dungeon, plus items.json and enemies.json: the catalogues
 * the dungeon tables refer to by id, so a name or a category is set in one place. It stops on
 * any row that doesn't add up.
 *
 * A new dungeon starts as its guide page's text: select the whole page in a browser, copy, and
 * paste it into a file (the site blocks automated fetches; the page furniture is skipped). Give
 * the dungeon an entry below, with how its page is read (which lines are its headings, and
 * which area each one belongs to), and import it. The import stops on any line it can't place,
 * and won't write over a CSV that is already there unless it is given --force, since that file
 * may have been corrected by hand.
 *
 * The tables were data mined by Asvel and translated by the Neoseeker guide's authors, under
 * CC BY 4.0. The app credits them on its Credits page.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fromCsv, itemCategories, toCsv } from '../src/data/loot/csv.ts'
import { buildGear, EQUIPMENT_SHEET, EQUIPMENT_TABS, tidyTab } from '../src/data/loot/equipment.ts'
import { withoutFiller } from '../src/data/loot/items.ts'
import {
  newCatalogue,
  parseDungeon,
  type BattleOverride,
  type DungeonConfig,
} from '../src/data/loot/parse.ts'
import type { LootEnemy, LootItem } from '../src/data/loot/types.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const SOURCES = path.join(ROOT, 'docs/reference/loot')
const OUT = path.join(ROOT, 'src/data/loot/generated')
const EQUIPMENT = path.join(ROOT, 'docs/reference/equipment')

/* ── Palace of the Dead ─────────────────────────────────────────────────────────────────── */

/** Floor bands, as the Palace Guidebooks split them. */
const POTD_BANDS: [from: number, to: number, title: string][] = [
  [1, 25, 'B1 to B25'],
  [26, 50, 'B26 to B50'],
  [51, 75, 'B51 to B75'],
  [76, 100, 'B76 to B100'],
  [101, 115, 'B101 to B115'],
]

const potd: DungeonConfig = {
  id: 'potd',
  name: 'Palace of the Dead',
  short: 'PoTD',
  areas: POTD_BANDS.map(([from, to, title]) => ({ id: `b${from}-${to}`, title })),
  notes: [
    'Shops are on **B24**, **B65** and **B103**. All three stock the same; new items and arcana turn up at Union level 40.',
    'An enemy that drops one recipe book often drops others too. If you’re after a different book, keep farming the same enemy.',
    '**Ring of the Dead** can’t drop until the story battle on **B41** has explained it. On a first run, carry on into the B50s for it. It’s unique, so you can only hold one.',
    'The paths branch, and some are dead ends. Where two routes meet again, check which one has a drop you want.',
    '**Special** battles turn up at random in place of the usual one. They’re much harder, and drop rare crafting parts.',
    'Positions count from 0.',
  ],
  heading: /^Palace (of the Dead|—) /,
  place(title) {
    const floor = title.includes('Altar of the Beyond')
      ? 100
      : Number(/(?:B|Chamber of the Seal )(\d+)$/.exec(title)?.[1])
    const band = POTD_BANDS.find(([from, to]) => floor >= from && floor <= to)
    if (!band) throw new Error(`No floor in "${title}"`)
    const name =
      floor === 100 ? ' Altar of the Beyond' : floor === 115 ? ' Chamber of the Seal' : ''
    return { label: `B${floor}${name}`, area: `b${band[0]}-${band[1]}`, order: floor }
  },
  overrides: {
    // These labels went into the CSV when the page was imported. They are kept here as the
    // record of how the page was read, and for importing it afresh.
    // The necromancers only stand here once Cressida has joined.
    'B18#1': { variant: { kind: 'alt', label: 'Cressida recruited' } },
    'B18#2': { variant: { kind: 'alt', label: 'Without Cressida' } },
    // One of the Heaven's Fork fights, though the page leaves the fork off its heading.
    'B77#1': { variant: { kind: 'fork', label: 'Heaven’s Fork' } },
    // A Special battle (Aym, with the Special drops) that the page doesn't mark as one.
    'B89#3': { variant: { kind: 'special', label: 'Special' } },
    'B100 Altar of the Beyond#1': { variant: { kind: 'story', label: 'Nybeth' } },
    // The forks on these two headings are drops, not a way in.
    'B100 Altar of the Beyond#2': { variant: { kind: 'special', label: 'Blackmoor' } },
    'B100 Altar of the Beyond#3': {
      variant: { kind: 'alt', label: 'Repeat visits' },
      note: null,
    },
    'B115 Chamber of the Seal#1': { variant: null },
    // The page lists these three after everything else: the battles of the hunt for Warren.
    'B88#2': { variant: { kind: 'story', label: 'Search for Warren' } },
    'B98#2': { variant: { kind: 'story', label: 'Search for Warren' } },
    'B105#2': { variant: { kind: 'story', label: 'Search for Warren' } },
  },
}

/* ── San Bronsa ─────────────────────────────────────────────────────────────────────────── */

const sanBronsa: DungeonConfig = {
  id: 'san-bronsa',
  name: 'San Bronsa',
  short: 'San Bronsa',
  areas: [
    { id: 'tower', title: 'Tower of Law Eternal' },
    { id: 'ruins', title: 'Floating Ruins' },
  ],
  notes: [
    'Read positions from the top-down view; they count from 0. Panned left, they are (Y, X): Y down from the top, X in from the right. Panned right, they are (X, Y): X from the left, Y down from the top.',
    'The first row and column are hard to spot on these maps, so allow one tile either way.',
  ],
  heading: /^(Tower of Law Eternal|Floating Ruins) /,
  place(title) {
    const tower = /^Tower of Law Eternal (\d+)F$/.exec(title)
    if (tower) return { label: title, area: 'tower', order: Number(tower[1]) }
    const ruins = /^Floating Ruins (\d+)$/.exec(title)
    if (ruins) return { label: title, area: 'ruins', order: Number(ruins[1]) }
    if (title.endsWith('Central Garden'))
      return { label: 'Floating Ruins: Central Garden', area: 'ruins', order: 99 }
    throw new Error(`No place for "${title}"`)
  },
}

/* ── Shrines ────────────────────────────────────────────────────────────────────────────── */

/**
 * Each shrine's fortress and temple, in the order the Route page takes the fortresses (see
 * src/data/sideQuests.ts): Gecho first, as it has the most to do before it opens. The page lists
 * them in another order; this one sets the order of the Loot page's tables, not the CSV's rows.
 */
const SHRINES = [
  ['Gecho', 'Vaasa'],
  ['Lhazan', 'Lyuneram'],
  ['Qadriga', 'Nestharot'],
  ['Boed', 'Xoshonell'],
  ['Geyld', 'Greuza'],
  ['Ndamsa', 'Hahnela'],
] as const

/**
 * The page lists every fortress and sanctum twice: once as you find it on later visits, and
 * again near the end with its guardian or boss and their guaranteed drops. That reading of the
 * two tables is ours; the page doesn't label them.
 */
const firstClear: BattleOverride = { variant: { kind: 'story', label: 'First clear' }, rank: -1 }
const repeat: BattleOverride = { variant: { kind: 'alt', label: 'Repeat visits' } }

let fortress: (typeof SHRINES)[number] | undefined
const shrines: DungeonConfig = {
  id: 'shrines',
  name: 'Shrines',
  short: 'Shrines',
  areas: SHRINES.map(([, temple]) => ({ id: temple.toLowerCase(), title: `Temple of ${temple}` })),
  notes: [
    '**First clear** battles are each shrine’s guardian and boss fights, with guaranteed drops. **Repeat visits** are what you meet there afterwards. The tables don’t name the two; this is the tracker’s reading of them.',
  ],
  heading: /^(\w+ Fortress|Within the Fortress|Temple of \w+ B\d|Sanctum of \w+)\b/,
  place(title) {
    const fort = SHRINES.find(([name]) => title === `${name} Fortress`)
    if (fort) {
      fortress = fort
      return { label: title, area: fort[1].toLowerCase(), order: 0 }
    }
    if (title === 'Within the Fortress') {
      if (!fortress) throw new Error('"Within the Fortress" before any fortress')
      return { label: `Within ${fortress[0]} Fortress`, area: fortress[1].toLowerCase(), order: 1 }
    }
    const temple = /^(?:Temple of (\w+) B(\d)|Sanctum of (\w+))$/.exec(title)
    const shrine = SHRINES.find(([, name]) => name === (temple?.[1] ?? temple?.[3]))
    if (!temple || !shrine) throw new Error(`No place for "${title}"`)
    return {
      label: title,
      area: shrine[1].toLowerCase(),
      order: temple[2] ? 1 + Number(temple[2]) : 6,
    }
  },
  overrides: {
    ...Object.fromEntries(
      SHRINES.flatMap(([fort, temple]) => [
        [`${fort} Fortress#1`, repeat],
        [`${fort} Fortress#2`, firstClear],
        [`Sanctum of ${temple}#1`, repeat],
        [`Sanctum of ${temple}#2`, firstClear],
      ]),
    ),
    // Lhazan has a third table, a second ordinary line-up, ahead of its guardian's.
    'Lhazan Fortress#2': { variant: { kind: 'alt', label: 'Repeat visits, line-up 2' } },
    'Lhazan Fortress#3': firstClear,
  },
}

/* ── Pirate's Graveyard ─────────────────────────────────────────────────────────────────── */

const GRAVEYARD_MAPS = [
  'Cape of Spite',
  'Astride the Border',
  'Crystal Halls',
  'Valley of Shadow and Light',
  'Ripples of Grief',
  'Crumbling Garden',
  'Memories of Turquoise',
  'Wonder’s Hollow',
  'Bosom of the Sea God',
  'Midline Rift',
  'On Holy Ground',
  'Into the Darkness',
]

const piratesGraveyard: DungeonConfig = {
  id: 'pirates-graveyard',
  name: 'Pirate’s Graveyard',
  short: 'Graveyard',
  areas: [{ id: 'graveyard', title: 'Pirate’s Graveyard' }],
  notes: [
    'Every map has more than one line-up of enemies, so check each one for the drop you’re after.',
  ],
  heading: new RegExp(`^(${GRAVEYARD_MAPS.join('|')})\\b`),
  place(title) {
    const order = GRAVEYARD_MAPS.indexOf(title)
    if (order < 0) throw new Error(`No place for "${title}"`)
    return { label: title, area: 'graveyard', order }
  },
  overrides: {
    // Two short tables at the end of the page, with no chapter on their headings.
    'Cape of Spite#3': { variant: { kind: 'alt', label: 'Line-up 3' } },
    'Bosom of the Sea God#3': { variant: { kind: 'alt', label: 'Line-up 3' } },
  },
}

/* ── Run ────────────────────────────────────────────────────────────────────────────────── */

/**
 * In the order the Loot page lists them, which is the order the game opens them: Pirate's
 * Graveyard on the Chapter 4 story, the shrines late in Chapter 4, Palace of the Dead after
 * them on the Route page, and San Bronsa in CODA.
 */
const DUNGEONS = [piratesGraveyard, shrines, potd, sanBronsa]

const csvPath = (id: string) => path.join(SOURCES, `${id}.csv`)

/** A guide page's pasted text → the dungeon's CSV. */
function importPage(id: string | undefined, file: string | undefined, force: boolean) {
  const config = DUNGEONS.find((d) => d.id === id)
  if (!config || !file) {
    console.error(
      `Usage: node scripts/loot.ts import <id> <pasted.txt> [--force]\n  ids: ${DUNGEONS.map((d) => d.id).join(', ')}`,
    )
    process.exit(1)
  }
  const out = csvPath(config.id)
  if (existsSync(out) && !force) {
    console.error(`${path.relative(ROOT, out)} is already there. Pass --force to write over it.`)
    process.exit(1)
  }
  const catalogue = newCatalogue()
  const dungeon = parseDungeon(readFileSync(file, 'utf8'), config, catalogue)
  mkdirSync(SOURCES, { recursive: true })
  writeFileSync(out, toCsv(dungeon, catalogue))
  console.log(
    `${path.relative(ROOT, out)}: ${dungeon.battles.length} battles. Now run: npm run loot`,
  )
}

/** Every dungeon's CSV → the JSON the app loads. */
function build() {
  const write = (name: string, data: unknown) =>
    writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(data, null, 1) + '\n')

  mkdirSync(OUT, { recursive: true })
  const catalogue = newCatalogue()
  // Filler is left out, so the catalogues hold only what the filtered tables still name.
  const usedItems = new Set<string>()
  const usedEnemies = new Set<string>()
  for (const config of DUNGEONS) {
    const dungeon = withoutFiller(
      fromCsv(readFileSync(csvPath(config.id), 'utf8'), config, catalogue),
    )
    write(config.id, dungeon)
    for (const spawn of dungeon.battles.flatMap((b) => b.enemies)) {
      usedEnemies.add(spawn.enemy)
      for (const drop of spawn.drops) usedItems.add(drop.item)
    }

    const standing = dungeon.battles.flatMap((b) => b.enemies)
    console.log(
      `${config.name}: ${dungeon.battles.length} battles, ${standing.length} enemies standing, ${standing.flatMap((e) => e.drops).length} drops`,
    )
  }

  // The catalogues the tables refer to by id, in name order so a new entry is a one-line diff.
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)
  // What each item is comes from items.csv, which has to cover the tables exactly: a new item
  // needs a row before it can be shown, and a row nothing drops is a slip.
  const categories = itemCategories(readFileSync(csvPath('items'), 'utf8'))
  const dropped = new Set([...usedItems].map((id) => catalogue.items.get(id)!))
  const missing = [...dropped].filter((name) => !categories.has(name)).sort()
  const unused = [...categories.keys()].filter((name) => !dropped.has(name)).sort()
  if (missing.length > 0) throw new Error(`items.csv has no row for: ${missing.join(', ')}`)
  if (unused.length > 0)
    throw new Error(`items.csv lists items nothing drops: ${unused.join(', ')}`)
  const items: LootItem[] = [...catalogue.items]
    .filter(([id]) => usedItems.has(id))
    .map(([id, name]) => ({ id, name, category: categories.get(name)! }))
    .sort(byName)

  // What the equipment among them is and does, for the item drawer. The tables show the type.
  const equipment = (file: string) => readFileSync(path.join(EQUIPMENT, `${file}.csv`), 'utf8')
  const gear = buildGear(
    {
      weapons: equipment('weapons'),
      armour: equipment('armour'),
      sets: equipment('sets'),
      effects: equipment('effects'),
    },
    items,
  )
  for (const item of items) {
    const type = gear.items[item.id]?.type
    if (type) item.type = type
  }
  writeFileSync(path.join(OUT, 'gear.json'), JSON.stringify(gear) + '\n')
  const enemies: LootEnemy[] = [...catalogue.enemies]
    .filter(([id]) => usedEnemies.has(id))
    .map(([id, name]) => ({ id, name }))
    .sort(byName)
  write('items', items)
  write('enemies', enemies)
  console.log(
    `${items.length} items, ${enemies.length} enemies; ${Object.keys(gear.items).length} with equipment stats`,
  )
}

/**
 * The equipment sheet's weapon and armour tabs → docs/reference/equipment/. Each tab comes as
 * CSV of the sheet's shown values ("20%" rather than 0.2). sets.csv is kept by hand.
 */
async function importEquipment(force: boolean) {
  mkdirSync(EQUIPMENT, { recursive: true })
  for (const tab of EQUIPMENT_TABS) {
    const out = path.join(EQUIPMENT, `${tab.file}.csv`)
    if (existsSync(out) && !force) {
      console.error(`${path.relative(ROOT, out)} is already there. Pass --force to write over it.`)
      process.exit(1)
    }
    const url = `https://docs.google.com/spreadsheets/d/${EQUIPMENT_SHEET}/gviz/tq?tqx=out:csv&gid=${tab.gid}`
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${tab.file}: the sheet answered ${response.status}`)
    const { csv, rows } = tidyTab(await response.text(), tab.type)
    if (rows < tab.rows)
      throw new Error(`${tab.file}: ${rows} rows where there were ${tab.rows}; rows were lost`)
    writeFileSync(out, csv)
    console.log(`${path.relative(ROOT, out)}: ${rows} items`)
  }
  console.log('Now run: npm run loot')
}

const [command, ...args] = process.argv.slice(2)
if (command === 'import') {
  const rest = args.filter((a) => a !== '--force')
  importPage(rest[0], rest[1], args.includes('--force'))
} else if (command === 'equipment') {
  await importEquipment(args.includes('--force'))
} else if (command) {
  console.error(
    `Unknown command "${command}". Run with no arguments to build, or with "import" or "equipment".`,
  )
  process.exit(1)
} else build()
