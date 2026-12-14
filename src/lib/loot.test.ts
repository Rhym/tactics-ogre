import { dungeons, lootRows } from '@/data/loot'
import {
  dropLines,
  emptyQuery,
  findRows,
  groupByFloor,
  groupByItem,
  markPattern,
  parseQuery,
  queryParams,
  searchWords,
  type LootQuery,
} from './loot'

const find = (patch: Partial<LootQuery>) => findRows({ ...emptyQuery, ...patch })
const labels = (patch: Partial<LootQuery>) => [...new Set(find(patch).map((r) => r.battle.label))]

describe('searching the loot tables', () => {
  it('finds an item by name, whatever the case or apostrophe', () => {
    expect(labels({ q: 'boreas' })).toEqual(['B64'])
    expect(find({ q: 'BOREAS' })).toHaveLength(4)
    expect(find({ q: "ji'ygla's bow" }).length).toBeGreaterThan(0)
    expect(find({ q: 'ji’yglas bow' })).toEqual(find({ q: "ji'ygla's bow" }))
  })

  it('reads past hyphens, typed or not', () => {
    const sword = [...new Set(find({ q: '2h sword' }).map((r) => r.item.name))]
    // The tables spell it both ways.
    expect(sword.toSorted()).toEqual(['2-H Sword Enchiridion', 'Cursed 2H Sword'])
    expect(find({ q: '2-h sword' })).toEqual(find({ q: '2h sword' }))
    expect(find({ q: 'urwhale' }).length).toBeGreaterThan(0)
  })

  it('marks the match in a name as it is written', () => {
    const marked = (q: string, name: string) => name.match(markPattern(q)!)?.[0]
    expect(marked('oracles', 'Oracle’s Mark')).toBe('Oracle’s')
    expect(marked("oracle's", 'Oracle’s Mark')).toBe('Oracle’s')
    expect(marked('2h', '2-H Sword Enchiridion')).toBe('2-H')
    expect(marked('BOREAS', 'Boreas')).toBe('Boreas')
    expect(marked('a+b', 'a+b')).toBe('a+b')
    // Floor words pick a place, so they mark nothing.
    expect(markPattern('b64')).toBeNull()
    expect(markPattern('b64 incubus')?.test('B64')).toBe(false)
  })

  it('finds an enemy, and narrows with every extra word', () => {
    const lich = find({ q: 'lich king' })
    expect(lich.length).toBeGreaterThan(0)
    expect(lich.every((r) => r.enemy.name === 'Lich King')).toBe(true)
    expect(find({ q: 'lich king ogre' }).length).toBeLessThan(lich.length)
  })

  it('takes a number as that floor and no other', () => {
    expect(labels({ q: 'b6', dungeon: 'potd' })).toEqual(['B6'])
    expect(labels({ q: '64' })).toEqual(['B64'])
    expect(labels({ q: '2f' })).toEqual(['Tower of Law Eternal 2F'])
    expect(labels({ q: 'vaasa b4' })).toEqual(['Temple of Vaasa B4'])
  })

  it('keeps quoted words together', () => {
    expect(searchWords('“The Bow” b12')).toEqual(['the bow', 'b12'])
    const exact = find({ q: '"the bow"' })
    expect([...new Set(exact.map((r) => r.item.name))]).toEqual(['The Bow'])
    expect(find({ q: 'the bow' }).length).toBeGreaterThan(exact.length)
  })

  it('never finds the ore or pumpkins', () => {
    expect(find({ q: 'krystallos' })).toEqual([])
    expect(find({ q: 'glass pumpkin' })).toEqual([])
  })

  it('filters by dungeon and by kind of item', () => {
    expect(find({ dungeon: 'shrines' }).every((r) => r.dungeon.id === 'shrines')).toBe(true)
    const marks = find({ categories: ['classmark', 'cursed'] })
    expect(new Set(marks.map((r) => r.item.category))).toEqual(new Set(['classmark', 'cursed']))
  })
})

describe('arranging the results', () => {
  const total = dungeons.reduce((n, d) => n + d.battles.length, 0)

  it('lists every battle by floor while nothing narrows them down', () => {
    const groups = groupByFloor(find({}), emptyQuery)
    expect(groups.map((g) => g.dungeon.id)).toEqual(dungeons.map((d) => d.id))
    expect(groups.reduce((n, g) => n + g.battleCount, 0)).toBe(total)
    const battles = groups.flatMap((g) => g.areas.flatMap((a) => a.battles))
    expect(battles.every((b) => b.lines.length > 0)).toBe(true)
  })

  it('gathers a battle’s drops into one line an item, with everyone who carries it', () => {
    const b64 = groupByFloor(findRows(emptyQuery), emptyQuery)
      .find((g) => g.dungeon.id === 'potd')!
      .areas.flatMap((a) => a.battles)
      .find((b) => b.battle.label === 'B64')!
    const line = (name: string) => b64.lines.filter((l) => l.item.name === name)
    expect(b64.lines.map((l) => l.item.name).slice(0, 4)).toEqual([
      'Thunder Bow',
      'Petronel',
      'Brimstone Bow',
      'Asmak',
    ])
    expect(line('Boreas')).toHaveLength(1)
    expect(line('Boreas')[0]).toMatchObject({ rate: 35, best: false })
    expect(line('Boreas')[0].rows.map((r) => `${r.enemy.name} ${r.spawn.pos}`)).toEqual([
      'Incubus 18,7',
      'Gryphon 18,12',
      'Cockatrice 14,14',
      'Cyclops 13,0',
    ])
    expect(line('Ancient Bone')[0]).toMatchObject({ rate: 15, qty: 3 })
    // Every drop is on exactly one line.
    const drops = lootRows.filter((r) => r.battle === b64.battle)
    expect(b64.lines.flatMap((l) => l.rows)).toHaveLength(drops.length)
  })

  it('keeps apart two rates for one item in one battle', () => {
    const lines = dropLines(lootRows)
    expect(lines.flatMap((l) => l.rows)).toHaveLength(lootRows.length)
    for (const l of lines) {
      expect(new Set(l.rows.map((r) => `${r.battle.id} ${r.item.id} ${r.drop.rate}`)).size).toBe(1)
    }
    const perBattleItem = new Set(lines.map((l) => `${l.battle.id} ${l.item.id}`))
    expect(lines.length).toBeGreaterThan(perBattleItem.size)
  })

  it('keeps only the battles a search matches', () => {
    const query = { ...emptyQuery, q: 'boreas' }
    const groups = groupByFloor(findRows(query), query)
    expect(groups).toHaveLength(1)
    expect(groups[0].areas.map((a) => a.area.title)).toEqual(['B51 to B75'])
    expect(groups[0].areas[0].battles[0].lines).toHaveLength(1)
  })

  it('groups by item under its category, best rate first', () => {
    const groups = groupByItem(find({ q: 'holy crown' }))
    expect(groups.map((g) => g.category)).toEqual(['relic'])
    const rates = groups[0].items[0].lines.map((l) => l.rate)
    expect(rates).toEqual(rates.toSorted((a, b) => b - a))
  })
})

describe('the address', () => {
  it('round-trips a query, leaving defaults out', () => {
    expect(queryParams(emptyQuery).toString()).toBe('')
    const query: LootQuery = {
      q: 'holy crown',
      view: 'item',
      dungeon: 'potd',
      categories: ['relic', 'cursed'],
    }
    const params = queryParams(query)
    expect(params.toString()).toBe('q=holy+crown&view=item&d=potd&cat=relic&cat=cursed')
    expect(parseQuery(params)).toEqual(query)
  })

  it('ignores what it doesn’t know', () => {
    expect(parseQuery(new URLSearchParams('d=nowhere&cat=junk&view=sideways'))).toEqual(emptyQuery)
  })
})
