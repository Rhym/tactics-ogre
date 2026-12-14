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
  /** What sort of equipment it is ("2H Sword", "Helm"), where the equipment sheet lists it. */
  type?: string
}

/** A label and its value, as the item drawer lists them: ["WT", 11], ["On use", "Bolt x3"]. */
export type GearPair = [label: string, value: number | string]

/**
 * What a piece of equipment is and does, from the community equipment sheet: one entry of
 * generated/gear.json. Only what drops in the loot tables is kept.
 */
export interface LootGear {
  slot: 'weapon' | 'armour'
  type: string
  /** The sheet's rarity: Relic, Unique, Cursed, Rare or Crafted. */
  rarity?: string
  /** How many classes can equip it; the sheet doesn't say which. */
  classes?: number
  /** The headline number: ATK for a weapon, DEF for armour. */
  lead?: GearPair
  /** Range, WT, RT and the rest of the numbers that aren't attributes. */
  meta: GearPair[]
  /** The attributes in GEAR_ATTRS order, null where the item has none, so positions hold. */
  attrs: (number | null)[]
  /** Damage bonuses, written out: "Slashing 30", "Air 30", "vs Dragon 35". */
  bonus: string[]
  /** Armour's resistances, by group, non-zero only. */
  resist?: { physical?: GearPair[]; elemental?: GearPair[]; racial?: GearPair[] }
  effects: GearPair[]
  /** Set id. */
  set?: string
}

/** The attributes of a piece of equipment, in the order the game's status screen lists them. */
export const GEAR_ATTRS = [
  'HP',
  'MP',
  'STR',
  'VIT',
  'DEX',
  'AGI',
  'AVD',
  'INT',
  'MND',
  'RES',
  'LUK',
] as const

/** Something named in the equipment data, and its item id where it drops in the loot tables. */
export interface GearRef {
  name: string
  id?: string
  qty?: number
}

export interface GearSet {
  name: string
  /** What the set grants: "Dragonslayer (action skill, 35 MP)". */
  bonus: string
  effect: string
  requirement: string
  pieces: (GearRef & { type: string })[]
}

/** generated/gear.json: the equipment sheet, cut down to what the loot tables drop. */
export interface GearData {
  /** By item id. */
  items: Record<string, LootGear>
  /** By set id. */
  sets: Record<string, GearSet>
  /** By material item id: what it goes into. */
  usedIn: Record<string, GearRef[]>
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
