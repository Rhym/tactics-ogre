import type { LootCategory, LootDungeon } from './types.ts'

/**
 * What kind of thing each item is. The categories, and the colours the Loot page gives them,
 * follow the legend of the community "Dungeon Drop Table" spreadsheet, with classmarks split
 * out of its Misc. Which item is which is kept in docs/reference/loot/items.csv.
 */

/** In the order the Loot page lists them. */
export const categoryOrder: LootCategory[] = [
  'relic',
  'unique',
  'cursed',
  'recipe',
  'spell',
  'classmark',
  'misc',
]

export const categoryLabels: Record<LootCategory, string> = {
  relic: 'Relics',
  unique: 'Uniques',
  cursed: 'Cursed weapons',
  recipe: 'Recipes',
  spell: 'Spells and arts',
  classmark: 'Classmarks',
  misc: 'Misc',
}

/** One of a category, for a single item: "Relic", "Cursed weapon". */
export const categoryNames: Record<LootCategory, string> = {
  relic: 'Relic',
  unique: 'Unique',
  cursed: 'Cursed weapon',
  recipe: 'Recipe',
  spell: 'Spell or art',
  classmark: 'Classmark',
  misc: 'Misc',
}

/**
 * Filler nearly every enemy carries, by item id. The source tables list it, so the CSV files
 * keep it; the build leaves it out of what the app loads.
 */
export const FILLER = new Set(['krystallos-ore', 'glass-pumpkin'])

/**
 * A dungeon without its filler drops, and so without any enemy that carries nothing else, or
 * any battle left with no enemies.
 */
export function withoutFiller(dungeon: LootDungeon): LootDungeon {
  const battles = dungeon.battles
    .map((battle) => ({
      ...battle,
      enemies: battle.enemies
        .map((spawn) => ({ ...spawn, drops: spawn.drops.filter((d) => !FILLER.has(d.item)) }))
        .filter((spawn) => spawn.drops.length > 0),
    }))
    .filter((battle) => battle.enemies.length > 0)
  const used = new Set(battles.map((b) => b.area))
  return { ...dungeon, areas: dungeon.areas.filter((a) => used.has(a.id)), battles }
}
