/**
 * What kind of thing a drop is: the filter chips and the colours on the Loot page. They follow
 * the legend of the community drop spreadsheet, with classmarks split out of its Misc.
 */
export type LootCategory =
  | 'relic' // the rare named weapons, armour and accessories
  | 'unique' // one of a kind: the Ogre set, Ring of the Dead
  | 'cursed' // cursed weapons
  | 'recipe' // enchiridions and the shrine crafting books
  | 'spell' // spells, ninjutsu, dances and finishing-move scrolls
  | 'classmark'
  | 'misc' // everything else: crafting parts, ordinary gear, guidebooks

/** An item that drops somewhere: one entry of generated/items.json. */
export interface LootItem {
  id: string
  name: string
  category: LootCategory
}

/** An enemy that drops something: one entry of generated/enemies.json. */
export interface LootEnemy {
  id: string
  name: string
}

export interface LootDrop {
  /** Item id. */
  item: string
  /** Chance in percent. 0 where the source lists none. */
  rate: number
  /** How many drop at once, when more than one. */
  qty?: number
}

/** One enemy standing in a battle, and what that one can drop. */
export interface LootSpawn {
  /** Enemy id. */
  enemy: string
  /** Starting tile, counted from 0. Absent where the source has no position. */
  pos?: [x: number, y: number]
  drops: LootDrop[]
}

/** Why a place has more than one battle, and which of them this is. */
export interface LootVariant {
  kind: 'story' | 'special' | 'fork' | 'alt'
  label: string
}

/** One battle: a fixed set of enemies, each with its own drops. A place can have several. */
export interface LootBattle {
  id: string
  /** Area id within the dungeon. */
  area: string
  /** The place: "B18", "Floating Ruins 4", "Sanctum of Vaasa". */
  label: string
  chapter?: 4 | 'coda'
  variant?: LootVariant
  boss?: boolean
  note?: string
  enemies: LootSpawn[]
}

export interface LootArea {
  id: string
  title: string
}

export interface LootDungeon {
  id: string
  name: string
  /** Short name for filter chips and item sources. */
  short: string
  areas: LootArea[]
  /** Shops, caveats and how to read coordinates here. Supports the task markup. */
  notes: string[]
  /** In the order they are met: by area, then place, story battles first. */
  battles: LootBattle[]
}
