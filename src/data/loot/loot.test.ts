import {
  dungeons,
  enemiesById,
  finds,
  findsById,
  isBestRate,
  lootRows,
  GEAR_STATS,
  type GearData,
  type LootBattle,
} from '@/data/loot'
import { CSV_COLUMNS, fromCsv, itemCategories, parseCsv, toCsv, type DungeonMeta } from './csv'
import { buildGear } from './equipment'
import gearJson from './generated/gear.json'
import { withoutFiller } from './items'
import { newCatalogue, parseDungeon, type DungeonConfig } from './parse'

/** The reference CSV files, as text. */
const csvFiles = import.meta.glob<string>('../../../docs/reference/loot/*.csv', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const dungeon = (id: string) => dungeons.find((d) => d.id === id)!
const battlesAt = (id: string, label: string) =>
  dungeon(id).battles.filter((b) => b.label === label)

/** The drops of the enemy standing on a tile, as "item rate" strings. */
function dropsAt(battle: LootBattle, x: number, y: number) {
  const spawn = battle.enemies.find((e) => e.pos?.[0] === x && e.pos[1] === y)!
  return {
    enemy: enemiesById[spawn.enemy].name,
    drops: spawn.drops.map((d) => `${findsById[d.item].name} ${d.rate}`),
  }
}

describe('the generated tables', () => {
  it('hold every battle of the four dungeons', () => {
    // In the order the game opens them.
    expect(dungeons.map((d) => [d.id, d.battles.length])).toEqual([
      ['pirates-graveyard', 25],
      ['shrines', 55],
      ['potd', 138],
      ['san-bronsa', 36],
    ])
    // The temples in the Route page's fortress order.
    expect(dungeons[1].areas.map((a) => a.id)).toEqual([
      'vaasa',
      'lyuneram',
      'nestharot',
      'xoshonell',
      'greuza',
      'hahnela',
    ])
    expect(lootRows).toHaveLength(1897)
  })

  it('give every battle its own id and an area that exists', () => {
    const ids = dungeons.flatMap((d) => d.battles.map((b) => b.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const d of dungeons) {
      const areas = new Set(d.areas.map((a) => a.id))
      for (const b of d.battles) expect(areas, b.id).toContain(b.area)
    }
  })

  it('only refer to enemies and items the catalogues hold, and hold no others', () => {
    for (const d of dungeons) {
      for (const b of d.battles) {
        expect(b.enemies.length, b.id).toBeGreaterThan(0)
        for (const spawn of b.enemies) {
          expect(enemiesById, b.id).toHaveProperty(spawn.enemy)
          expect(spawn.drops.length, b.id).toBeGreaterThan(0)
          for (const drop of spawn.drops) expect(findsById, b.id).toHaveProperty(drop.item)
        }
      }
    }
    expect(finds.filter((f) => f.rows.length === 0)).toEqual([])
    const standing = new Set(lootRows.map((r) => r.enemy.id))
    expect(Object.keys(enemiesById).filter((id) => !standing.has(id))).toEqual([])
  })

  it('have a rate from 1 to 100 on every drop', () => {
    // The only two rows the source leaves at 0% are ore, which the build leaves out.
    for (const row of lootRows) {
      expect(row.drop.rate, row.battle.id).toBeGreaterThanOrEqual(1)
      expect(row.drop.rate, row.battle.id).toBeLessThanOrEqual(100)
    }
  })

  it('keep the guide’s icons, straight quotes and dashes out of what is shown', () => {
    const shown = [
      ...finds.map((f) => f.name),
      ...Object.values(enemiesById).map((e) => e.name),
      ...dungeons.flatMap((d) => [
        d.name,
        ...d.notes,
        ...d.areas.map((a) => a.title),
        ...d.battles.flatMap((b) => [b.label, b.variant?.label ?? '', b.note ?? '']),
      ]),
    ]
    for (const text of shown) {
      expect(text).not.toMatch(/[\p{Extended_Pictographic}'—]/u)
      expect(text).toBe(text.trim())
    }
  })

  it('sort items into the spreadsheet legend’s categories', () => {
    const category = (id: string) => findsById[id].category
    expect(category('boreas')).toBe('relic')
    expect(category('sparkguard-ring')).toBe('relic')
    expect(category('ogre-blade')).toBe('unique')
    expect(category('ring-of-the-dead')).toBe('unique')
    expect(category('cursed-dagger')).toBe('cursed')
    expect(category('dagger-enchiridion')).toBe('recipe')
    expect(category('the-katana')).toBe('recipe')
    expect(category('fire-snake-ii')).toBe('spell')
    expect(category('black-plume')).toBe('spell')
    // The spreadsheet files marks under Misc; here they are a group of their own.
    expect(category('chiefs-mark')).toBe('classmark')
    expect(category('orichalcum')).toBe('misc')
    expect(category('heavens-fork')).toBe('misc')
    expect(category('sparkguard-boots')).toBe('misc')
  })

  it('leave out the ore and pumpkins, and what only carried them', () => {
    expect(findsById).not.toHaveProperty('krystallos-ore')
    expect(findsById).not.toHaveProperty('glass-pumpkin')
    // B2's story battle and some Pirate's Graveyard line-ups drop nothing else.
    expect(battlesAt('potd', 'B2').map((b) => b.variant?.label)).toEqual([undefined])
    expect(battlesAt('pirates-graveyard', 'Wonder’s Hollow')).toEqual([])
  })

  it('take each item’s category from items.csv, which lists every item and no other', () => {
    const categories = itemCategories(csvFiles['../../../docs/reference/loot/items.csv'])
    expect([...categories.keys()].sort()).toEqual(finds.map((f) => f.name).sort())
    for (const item of finds) expect(categories.get(item.name), item.name).toBe(item.category)
  })
})

describe('Palace of the Dead', () => {
  it('has Boreas on B64', () => {
    const [b64] = battlesAt('potd', 'B64')
    expect(b64.note).toMatch(/grab Boreas here/)
    expect(dropsAt(b64, 18, 7)).toEqual({
      enemy: 'Incubus',
      drops: ['Boreas 35'],
    })
    expect(findsById.boreas.rows.map((r) => r.battle.label)).toEqual(['B64', 'B64', 'B64', 'B64'])
  })

  it('tells a floor’s battles apart', () => {
    expect(battlesAt('potd', 'B1').map((b) => b.variant?.label)).toEqual([
      'Story battle',
      undefined,
    ])
    expect(battlesAt('potd', 'B5').map((b) => b.variant?.label)).toEqual([
      'Version 1',
      'Version 2',
      'Story battle',
    ])
    expect(battlesAt('potd', 'B18').map((b) => b.variant?.label)).toEqual([
      'Cressida recruited',
      'Without Cressida',
    ])
    expect(battlesAt('potd', 'B33').map((b) => b.variant?.kind)).toEqual([undefined, 'special'])
    expect(battlesAt('potd', 'B100 Altar of the Beyond').map((b) => b.variant?.label)).toEqual([
      'Nybeth',
      'Blackmoor',
      'Repeat visits',
    ])
    // Its heading carries a fork for the one it drops, not one it needs.
    expect(battlesAt('potd', 'B115 Chamber of the Seal')[0].variant).toBeUndefined()
  })

  it('marks the Heaven’s Fork fights and what they need', () => {
    const forks = dungeon('potd').battles.filter((b) => b.variant?.kind === 'fork')
    expect(forks.map((b) => b.label)).toEqual(['B77', 'B86', 'B89', 'B93', 'B96'])
    expect(forks.every((b) => b.boss)).toBe(true)
    expect(forks[1].note).toBe('To access this boss fight, you’ll need a Heaven’s Fork.')
  })

  it('files each floor under its band, and the chapters with it', () => {
    const band = (label: string) => battlesAt('potd', label)[0].area
    expect(band('B25')).toBe('b1-25')
    expect(band('B26')).toBe('b26-50')
    expect(band('B100 Altar of the Beyond')).toBe('b76-100')
    expect(band('B115 Chamber of the Seal')).toBe('b101-115')
    expect(battlesAt('potd', 'B88').map((b) => [b.chapter, b.variant?.label])).toEqual([
      [4, undefined],
      ['coda', 'Search for Warren'],
    ])
  })

  it('leaves out a position the source doesn’t have', () => {
    // The source has 15 enemies with no tile, all carrying only ore or pumpkins, so none of
    // them is left in the built table. Reading an empty tile is covered by the CSV tests.
    const csv = csvFiles['../../../docs/reference/loot/potd.csv']
    expect(csv.split('\n').filter((line) => /,\d+,[^,]+,,,/.test(line)).length).toBeGreaterThan(0)
    expect(dungeon('potd').battles.flatMap((b) => b.enemies.filter((e) => !e.pos))).toEqual([])
  })

  it('splits a quantity off the item’s name', () => {
    const [seal] = battlesAt('potd', 'B115 Chamber of the Seal')
    expect(seal.enemies[0].drops).toContainEqual({ item: 'palace-guidebook-ii', rate: 100, qty: 3 })
  })
})

describe('the other dungeons', () => {
  it('read San Bronsa’s five-column tables', () => {
    const [ruins11] = battlesAt('san-bronsa', 'Floating Ruins 11')
    expect(dropsAt(ruins11, 12, 2)).toEqual({ enemy: 'Titan', drops: ['Cat o’ Nine Tails 40'] })
    expect(battlesAt('san-bronsa', 'Floating Ruins: Central Garden')).toHaveLength(2)
    expect(dungeon('san-bronsa').areas.map((a) => a.title)).toEqual([
      'Tower of Law Eternal',
      'Floating Ruins',
    ])
  })

  it('put a shrine’s battles in visiting order, first clears before repeat visits', () => {
    const vaasa = dungeon('shrines').battles.filter((b) => b.area === 'vaasa')
    expect(vaasa.map((b) => [b.label, b.variant?.label].filter(Boolean).join(': '))).toEqual([
      'Gecho Fortress: First clear',
      'Gecho Fortress: Repeat visits',
      'Within Gecho Fortress',
      'Temple of Vaasa B1',
      'Temple of Vaasa B2',
      'Temple of Vaasa B3',
      'Temple of Vaasa B4',
      'Sanctum of Vaasa: First clear',
      'Sanctum of Vaasa: Repeat visits',
    ])
    const [first, repeat] = battlesAt('shrines', 'Sanctum of Xoshonell')
    expect(dropsAt(first, 9, 3).drops).toContain('Fusil Enchiridion 100')
    expect(dropsAt(repeat, 9, 3).drops).toEqual(['Supernova II 5', 'Oracle’s Mark 55'])
  })

  it('number the Pirate’s Graveyard line-ups', () => {
    // Line-ups 3 and 4 carry only ore and pumpkins, so they are left out.
    expect(battlesAt('pirates-graveyard', 'On Holy Ground').map((b) => b.variant?.label)).toEqual([
      'Line-up 1',
      'Line-up 2',
    ])
    expect(
      battlesAt('pirates-graveyard', 'Memories of Turquoise').map((b) => b.variant?.kind),
    ).toEqual(['fork', 'alt', 'alt'])
  })
})

describe('the item index', () => {
  it('lists an item’s sources best rate first', () => {
    const rates = findsById['holy-crown'].rows.map((r) => r.drop.rate)
    expect(rates).toEqual(rates.toSorted((a, b) => b - a))
    expect(findsById['holy-crown'].best).toBe(rates[0])
  })

  it('marks the best rate only where a worse one exists', () => {
    const crown = findsById['holy-crown']
    expect(crown.rows.filter(isBestRate).every((r) => r.drop.rate === crown.best)).toBe(true)
    expect(isBestRate(crown.rows.at(-1)!)).toBe(false)
    // Boreas drops at one rate everywhere.
    expect(findsById.boreas.rows.some(isBestRate)).toBe(false)
  })
})

describe('the page parser', () => {
  const config: DungeonConfig = {
    id: 'test',
    name: 'Test Dungeon',
    short: 'Test',
    areas: [
      { id: 'low', title: 'Low' },
      { id: 'high', title: 'High' },
    ],
    notes: [],
    heading: /^Test Dungeon /,
    place(title) {
      const floor = Number(/\d+$/.exec(title)![0])
      return { label: `F${floor}`, area: floor < 3 ? 'low' : 'high', order: floor }
    },
  }
  const parse = (text: string, overrides?: DungeonConfig['overrides']) =>
    parseDungeon(text, { ...config, overrides }, newCatalogue())

  const page = [
    'Some Site : Guides : Test Dungeon loot table',
    'Icon \tMeaning',
    'Test Dungeon 3 (CODA) 👿🍴',
    '🍴 You’ll need a fork.',
    'Click here to support us',
    'Enemy \tCoordinates \tItem \tDrop rate',
    'Big Boss 👿 \t4,6 \tShiny Thing ⭐ \t30%',
    'Krystallos Ore x 5 💎 \t15%',
    'Krystallos Ore x 5 💎 \t15%',
    'Test Dungeon 1 (Chapter 4)',
    'Enemy \tE & A \tCoordinates \tItem \tDrop rate',
    'Titan \t',
    '',
    "\t12,2 \tCat o' Nine Tails \t40%",
    '[Skeleton] \t? \t0,0 \tCurse Ⅱ \t8%',
    'Test Dungeon 1 (Chapter 4)',
    'Enemy \tCoordinates \tItem \tDrop rate',
    'Titan \t1,1 \tShiny Thing \t10%',
  ].join('\n')

  it('reads headings, notes, rows and both table layouts', () => {
    const catalogue = newCatalogue()
    const parsed = parseDungeon(page, config, catalogue)
    expect(parsed.battles).toEqual([
      {
        id: 'test-f1-line-up-1',
        area: 'low',
        label: 'F1',
        chapter: 4,
        variant: { kind: 'alt', label: 'Line-up 1' },
        enemies: [
          { enemy: 'titan', pos: [12, 2], drops: [{ item: 'cat-o-nine-tails', rate: 40 }] },
          { enemy: 'skeleton', drops: [{ item: 'curse-ii', rate: 8 }] },
        ],
      },
      {
        id: 'test-f1-line-up-2',
        area: 'low',
        label: 'F1',
        chapter: 4,
        variant: { kind: 'alt', label: 'Line-up 2' },
        enemies: [{ enemy: 'titan', pos: [1, 1], drops: [{ item: 'shiny-thing', rate: 10 }] }],
      },
      {
        id: 'test-f3-heavens-fork',
        area: 'high',
        label: 'F3',
        chapter: 'coda',
        variant: { kind: 'fork', label: 'Heaven’s Fork' },
        boss: true,
        note: 'You’ll need a fork.',
        enemies: [
          {
            enemy: 'big-boss',
            pos: [4, 6],
            drops: [
              { item: 'shiny-thing', rate: 30 },
              { item: 'krystallos-ore', rate: 15, qty: 5 },
            ],
          },
        ],
      },
    ])
    expect(Object.fromEntries(catalogue.items)).toEqual({
      'shiny-thing': 'Shiny Thing',
      'krystallos-ore': 'Krystallos Ore',
      'cat-o-nine-tails': 'Cat o’ Nine Tails',
      'curse-ii': 'Curse II',
    })
    expect([...catalogue.enemies.values()]).toEqual(['Big Boss', 'Titan', 'Skeleton'])
  })

  it('lets a config relabel a battle and reorder a place’s battles', () => {
    const parsed = parse(page, {
      'F1#2': { variant: { kind: 'story', label: 'First clear' }, rank: -1 },
      'F3#1': { variant: null, note: null },
    })
    expect(parsed.battles.map((b) => [b.label, b.variant?.label, b.note])).toEqual([
      ['F1', 'First clear', undefined],
      ['F1', undefined, undefined],
      ['F3', undefined, undefined],
    ])
  })

  it('writes a CSV that reads back as the same battles', () => {
    const catalogue = newCatalogue()
    const parsed = parseDungeon(page, config, catalogue)
    const csv = toCsv(parsed, catalogue)
    expect(csv.split('\n').slice(0, 3)).toEqual([
      CSV_COLUMNS.join(','),
      "low,F1,4,Line-up 1,alt,,1,Titan,12,2,Cat o' Nine Tails,,40,",
      'low,F1,4,Line-up 1,alt,,2,Skeleton,,,Curse II,,8,',
    ])
    expect(csv).toContain("high,F3,coda,Heaven's Fork,fork,yes,1,Big Boss,4,6,Shiny Thing,,30,")
    const again = newCatalogue()
    expect(fromCsv(csv, config, again)).toEqual(parsed)
    expect(again).toEqual(catalogue)
  })

  it('stops on a line it can’t place', () => {
    const heading = 'Test Dungeon 1 (Chapter 4)\nEnemy \tCoordinates \tItem \tDrop rate\n'
    expect(() => parse(heading + 'Titan \t1,1 \tThing \t10%\nSome stray prose')).toThrow(
      /line 4: not a table row/,
    )
    expect(() => parse(heading + 'Thing \t10%')).toThrow(/a drop with no enemy/)
    expect(() => parse(heading + 'Titan \tnear the door \tThing \t10%')).toThrow(/not a position/)
    expect(() => parse(heading + 'Titan \t1,1 \tThing \tsometimes')).toThrow(/not a drop rate/)
    expect(() => parse(heading)).toThrow(/has no enemies/)
    expect(() => parse(page, { 'F9#1': { note: null } })).toThrow(/matches no battle/)
  })
})

describe('the CSV files', () => {
  const meta: DungeonMeta = {
    id: 'test',
    name: 'Test Dungeon',
    short: 'Test',
    areas: [
      { id: 'low', title: 'Low' },
      { id: 'high', title: 'High' },
    ],
    notes: ['A note.'],
  }
  const head = CSV_COLUMNS.join(',') + '\n'
  const read = (rows: string) => fromCsv(head + rows, meta, newCatalogue())

  it('read quoted cells, and a note with a comma in it', () => {
    expect(parseCsv('a,"b, ""c""",\r\n"two\nlines",d,e')).toEqual([
      ['a', 'b, "c"', ''],
      ['two\nlines', 'd', 'e'],
    ])
    const dungeon = read(
      [
        'low,F1,4,,,,1,Titan,1,2,Shiny Thing,,10,"Careful, it\'s strong."',
        'low,F1,4,,,,1,Titan,1,2,Krystallos Ore,5,15,',
        'low,F1,4,,,,2,Titan,,,Shiny Thing,,10,',
        '',
        'low,F1,coda,Special,special,yes,1,Big Boss,0,0,Shiny Thing,,100,',
      ].join('\n'),
    )
    expect(dungeon).toEqual({
      ...meta,
      areas: [{ id: 'low', title: 'Low' }],
      battles: [
        {
          id: 'test-f1',
          area: 'low',
          label: 'F1',
          chapter: 4,
          note: 'Careful, it’s strong.',
          enemies: [
            {
              enemy: 'titan',
              pos: [1, 2],
              drops: [
                { item: 'shiny-thing', rate: 10 },
                { item: 'krystallos-ore', rate: 15, qty: 5 },
              ],
            },
            { enemy: 'titan', drops: [{ item: 'shiny-thing', rate: 10 }] },
          ],
        },
        {
          id: 'test-f1-special',
          area: 'low',
          label: 'F1',
          chapter: 'coda',
          variant: { kind: 'special', label: 'Special' },
          boss: true,
          enemies: [
            { enemy: 'big-boss', pos: [0, 0], drops: [{ item: 'shiny-thing', rate: 100 }] },
          ],
        },
      ],
    })
  })

  it('stop on a row that doesn’t add up, and name its line', () => {
    const row = 'low,F1,4,,,,1,Titan,1,2,Thing,,10,'
    const after = (next: string) => () => read(`${row}\n${next}`)
    expect(() => fromCsv('place,enemy\n', meta, newCatalogue())).toThrow(/first line has to be/)
    expect(() => read('')).toThrow(/no rows/)
    expect(() => read('low,F1,4,,,,1,Titan,1,2,Thing,,10')).toThrow(/line 2: 13 cells/)
    expect(() => read('cellar,F1,4,,,,1,Titan,1,2,Thing,,10,')).toThrow(/not one of this dungeon/)
    expect(() => read('low,F1,5,,,,1,Titan,1,2,Thing,,10,')).toThrow(/not a chapter/)
    expect(() => read('low,F1,4,Special,,,1,Titan,1,2,Thing,,10,')).toThrow(/go together/)
    expect(() => read('low,F1,4,,,true,1,Titan,1,2,Thing,,10,')).toThrow(/boss is "yes"/)
    expect(() => read('low,F1,4,,,,1,Titan,1,,Thing,,10,')).toThrow(/x and y go together/)
    expect(() => read('low,F1,4,,,,1,Titan,1,2,Thing,1,10,')).toThrow(/qty is for more than one/)
    expect(() => read('low,F1,4,,,,1,Titan,1,2,Thing,,101,')).toThrow(/from 0 to 100/)
    expect(() => read('low,F1,4,,,,1,Titan,1,2,Thing,,10%,')).toThrow(/not a drop rate/)
    expect(after(row)).toThrow(/line 3: the same drop twice/)
    expect(after('low,F1,4,,,,1,Titan,1,3,Other,,10,')).toThrow(/different enemy or tile/)
    expect(after('low,F1,4,,,,2,Titan,5,5,Thing,,10,\nlow,F1,4,,,,1,Titan,1,2,Other,,5,')).toThrow(
      /line 4: unit 1 already has its rows/,
    )
    expect(after('low,F2,4,,,,1,Titan,1,2,Thing,,10,\nlow,F1,4,,,,2,Titan,3,3,Thing,,10,')).toThrow(
      /line 4: "F1" .*already a battle/,
    )
    expect(after('low,F1,4,,,,2,Titan,3,3,Thing,,10,Second thoughts')).not.toThrow()
    expect(
      after('low,F1,4,,,,2,Titan,3,3,Thing,,10,One\nlow,F1,4,,,,3,Titan,4,4,Thing,,10,Two'),
    ).toThrow(/a second note/)
  })

  it('are what the generated tables were built from', () => {
    const catalogue = newCatalogue()
    for (const dungeon of dungeons) {
      const csv = csvFiles[`../../../docs/reference/loot/${dungeon.id}.csv`]
      expect(withoutFiller(fromCsv(csv, dungeon, catalogue)), dungeon.id).toEqual(dungeon)
    }
  })

  it('stop on an item row that doesn’t add up', () => {
    const read = (rows: string) => itemCategories(`item,category,source\n${rows}`)
    expect(read("Cat o' Nine Tails,relic,sheet\n\nThing,misc,guess")).toEqual(
      new Map([
        ['Cat o’ Nine Tails', 'relic'],
        ['Thing', 'misc'],
      ]),
    )
    expect(() => itemCategories('item,category\n')).toThrow(/first line has to be/)
    expect(() => read('Thing,gear,sheet')).toThrow(/line 2: "gear" is not a category/)
    expect(() => read('Thing,relic,hunch')).toThrow(/not a source/)
    expect(() => read('Thing,relic')).toThrow(/2 cells where 3 belong/)
    expect(() => read('Thing,relic,sheet\nThing,misc,guess')).toThrow(
      /line 3: "Thing" is listed twice/,
    )
  })
})

describe('the equipment data', () => {
  const equipmentFiles = import.meta.glob<string>('../../../docs/reference/equipment/*.csv', {
    query: '?raw',
    import: 'default',
    eager: true,
  })
  const file = (name: string) => equipmentFiles[`../../../docs/reference/equipment/${name}.csv`]
  const gear = gearJson as unknown as GearData

  it('is what the generated gear was built from', () => {
    const items = finds.map(({ id, name, category }) => ({ id, name, category }))
    const built = buildGear(
      {
        weapons: file('weapons'),
        armour: file('armour'),
        sets: file('sets'),
        effects: file('effects'),
      },
      items,
    )
    expect(built).toEqual(gear)
  })

  it('covers every relic and cursed weapon, and gives the tables their type', () => {
    for (const item of finds.filter((i) => i.category === 'relic' || i.category === 'cursed')) {
      expect(gear.items[item.id], item.name).toBeDefined()
      expect(item.type, item.name).toBe(gear.items[item.id].type)
    }
  })

  it('refers only to items and sets that exist', () => {
    const refs = Object.values(gear.sets).flatMap((s) => s.pieces)
    for (const ref of refs.filter((r) => r.id)) expect(findsById[ref.id!], ref.name).toBeDefined()
    for (const [id, g] of Object.entries(gear.items))
      if (g.set) expect(gear.sets[g.set], id).toBeDefined()
  })

  it('reads a row as the drawer shows it', () => {
    const aegis = gear.items.aegis
    expect(aegis).toMatchObject({ slot: 'armour', type: 'Shield', rarity: 'Relic' })
    // Every number keeps its place, null where the item has none. A shield has both ATK and DEF.
    const stat = (g: typeof aegis, name: (typeof GEAR_STATS)[number]) =>
      g.stats[GEAR_STATS.indexOf(name)]
    expect(aegis.stats).toHaveLength(GEAR_STATS.length)
    expect(stat(aegis, 'DEF')).toBe(37)
    expect(stat(aegis, 'ATK')).toBe(55)
    expect(stat(aegis, 'WEIGHT')).toBe(5)
    expect(stat(aegis, 'RES')).toBe(10)
    expect(stat(aegis, 'STR')).toBeNull()
    expect(stat(gear.items['ogre-blade'], 'DEF')).toBeNull()
    expect(stat(gear.items['ogre-blade'], 'AVD')).toBe(-5)
    // Bonuses are named as resistances are, so each takes the same icon.
    expect(aegis.bonus).toEqual([
      ['Crush', 8],
      ['Light', 15],
    ])
    expect(gear.items.bentisca.bonus).toContainEqual(['Dragon', expect.any(Number)])
    expect(aegis.resist?.physical).toEqual([
      ['Crush', 18],
      ['Slash', 17],
      ['Pierce', 12],
    ])
    // The infliction rate goes with its effect, as a percentage.
    expect(gear.items['ogre-blade'].effects).toContainEqual([
      'On hit',
      'Dark Averse (20%)',
      'Dark Averse',
    ])
    // Each effect keys what it does, without the uses or the rate.
    expect(gear.items['sparkguard-boots'].effects).toContainEqual([
      'Move type',
      'Lavawalk',
      'Lavawalk',
    ])
    expect(gear.items.yama.effects).toContainEqual(['On use', expect.any(String), 'Firestorm II'])
    expect(gear.effects.Lavawalk).toBeTruthy()
    // The sheet's misspelling is put right.
    expect(gear.effects['Tornado II']).toBeTruthy()
    expect(gear.items['ogre-blade'].set).toBe('ogre')
  })

  it('stops on a name that doesn’t add up', () => {
    const items = finds.map(({ id, name, category }) => ({ id, name, category }))
    const files = {
      weapons: file('weapons'),
      armour: file('armour'),
      sets: file('sets'),
      effects: file('effects'),
    }
    expect(() =>
      buildGear(
        { ...files, weapons: files.weapons.replace(',Aqua Hammer,', ',Aqua Hamer,') },
        items,
      ),
    ).toThrow(/relic "Aqua Hammer" has no row/)
    expect(() =>
      buildGear({ ...files, sets: files.sets.replace('Ogre Helm;', 'Ogre Hat;') }, items),
    ).toThrow(/"Ogre Hat" \(Ogre\) isn't in the equipment sheet/)
    expect(() =>
      buildGear({ ...files, effects: files.effects.replace(/^Lavawalk,.*\n/m, '') }, items),
    ).toThrow(/effects.csv has no line for "Lavawalk"/)
    expect(() =>
      buildGear({ ...files, effects: `${files.effects}Moonwalk,Walks backwards.\n` }, items),
    ).toThrow(/effects.csv has a line for "Moonwalk", which no item names/)
  })
})
