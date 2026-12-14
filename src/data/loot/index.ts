/**
 * The dungeon drop tables. Everything in ./generated is written by `npm run loot` from the
 * pasted guide pages in docs/reference/loot; don't edit it by hand. There is one file per
 * dungeon, and two catalogues, items.json and enemies.json, that the dungeons refer to by id.
 *
 * Only the Loot page imports this, so the tables load with that page and not with the app.
 */
import enemyList from './generated/enemies.json'
import itemList from './generated/items.json'
import piratesGraveyard from './generated/pirates-graveyard.json'
import potd from './generated/potd.json'
import sanBronsa from './generated/san-bronsa.json'
import shrines from './generated/shrines.json'
import type { LootBattle, LootDrop, LootDungeon, LootEnemy, LootItem, LootSpawn } from './types'

export { categoryLabels, categoryNames, categoryOrder } from './items'
export * from './types'

/** In the order the game opens them, as scripts/loot.ts explains. The Loot page lists them so. */
export const dungeons = [piratesGraveyard, shrines, potd, sanBronsa] as unknown as LootDungeon[]

/** An item, with everywhere it drops. */
export interface LootFind extends LootItem {
  /** The highest rate anything drops it at. */
  best: number
  /** Whether something drops it at a lower rate too. Only then is the best rate worth marking. */
  varies: boolean
  /** Best rate first. */
  rows: LootRow[]
}

/** One line of a drop table: this enemy, standing here in this battle, can drop this item. */
export interface LootRow {
  dungeon: LootDungeon
  battle: LootBattle
  spawn: LootSpawn
  enemy: LootEnemy
  drop: LootDrop
  item: LootFind
}

export const enemiesById: Record<string, LootEnemy> = Object.fromEntries(
  (enemyList as LootEnemy[]).map((e) => [e.id, e]),
)

export const findsById: Record<string, LootFind> = Object.fromEntries(
  (itemList as LootItem[]).map((i) => [i.id, { ...i, best: 0, varies: false, rows: [] }]),
)

/** Every drop in every table, in table order. */
export const lootRows: LootRow[] = []

for (const dungeon of dungeons) {
  for (const battle of dungeon.battles) {
    for (const spawn of battle.enemies) {
      for (const drop of spawn.drops) {
        const row = {
          dungeon,
          battle,
          spawn,
          enemy: enemiesById[spawn.enemy],
          drop,
          item: findsById[drop.item],
        }
        row.item.rows.push(row)
        lootRows.push(row)
      }
    }
  }
}

/** Every item in the tables, by name. */
export const finds = Object.values(findsById).sort((a, b) => a.name.localeCompare(b.name))

for (const item of finds) {
  // The sort is stable, so equal rates stay in table order.
  item.rows.sort((a, b) => b.drop.rate - a.drop.rate)
  item.best = item.rows[0]?.drop.rate ?? 0
  item.varies = (item.rows.at(-1)?.drop.rate ?? 0) < item.best
}

/** Whether a row is the best place to get its item, where that says something. */
export const isBestRate = (row: LootRow) => row.item.varies && row.drop.rate === row.item.best
