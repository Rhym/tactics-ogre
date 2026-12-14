# Loot tables

The drop tables behind the Loot page: one CSV file per dungeon, and `items.csv`, which says what kind of thing each item is. These are the files to check or correct; `npm run loot` turns them into the JSON the app loads (`src/data/loot/generated/`).

The tables were data mined by Asvel and translated by the authors of Neoseeker's _Tactics Ogre: Reborn_ guide, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They have been changed here: names are tidied, a few spellings are made consistent, and battles that share a place are labelled.

| File                    | Guide page                                                                |
| ----------------------- | ------------------------------------------------------------------------- |
| `pirates-graveyard.csv` | https://www.neoseeker.com/tactics-ogre-reborn/guides/Pirate's_Graveyard   |
| `shrines.csv`           | https://www.neoseeker.com/tactics-ogre-reborn/guides/Shrines              |
| `potd.csv`              | https://www.neoseeker.com/tactics-ogre-reborn/guides/Palace_of_the_Dead   |
| `san-bronsa.csv`        | https://www.neoseeker.com/tactics-ogre-reborn/guides/San_Bronsa           |

## Columns

One row is one drop. Every row says in full where it belongs, so the files sort and filter in a spreadsheet.

| Column    | Holds                                                                                      |
| --------- | ------------------------------------------------------------------------------------------ |
| `area`    | The dungeon's area id (`b51-75`, `vaasa`). The areas are listed in `scripts/loot.ts`.      |
| `place`   | Where the battle is: `B64`, `Sanctum of Vaasa`.                                            |
| `chapter` | `4`, `coda`, or empty.                                                                     |
| `variant` | Which of the place's battles this is (`Special`, `Line-up 2`), or empty if it has one.     |
| `kind`    | What sort of variant: `story`, `special`, `fork` or `alt`. Empty when `variant` is.        |
| `boss`    | `yes`, or empty.                                                                           |
| `unit`    | Which enemy of the battle, counted from 1. An enemy with two drops has two rows.           |
| `enemy`   | The enemy's name.                                                                          |
| `x`, `y`  | Its starting tile, counted from 0. Both empty where the source has no position.            |
| `item`    | What it can drop.                                                                          |
| `qty`     | How many drop at once, when more than one.                                                 |
| `rate`    | The chance, in percent.                                                                    |
| `note`    | The battle's note, on its first row.                                                       |

A battle is the rows that share a place and variant, and they have to sit together. Battles, and the enemies in them, appear in the app in the file's order. Apostrophes can be typed straight; the build makes them typographic.

## What each item is: `items.csv`

One row per item, saying what kind of thing it is. The Loot page's filter chips and colours come from this file.

| Column     | Holds                                                                                   |
| ---------- | --------------------------------------------------------------------------------------- |
| `item`     | The item's name, as the dungeon files have it.                                          |
| `category` | `relic`, `unique`, `cursed`, `recipe`, `spell`, `classmark` or `misc`.                  |
| `source`   | Where the category came from: `sheet`, `name`, `checked` or `guess`.                    |

The categories follow the colour legend of the community [Dungeon Drop Table spreadsheet](https://docs.google.com/spreadsheets/d/1bh5rwYBDPVEyt1JXOcvCaOZpSdfI-EGrE8bhI4UFSsU), with one change: it files classmarks under Misc, and here they are a group of their own.

- `sheet`: the spreadsheet colours this item, allowing for its spelling (`Pheonix Flamecoat`, `Asura (2H Katana)`).
- `name`: the spreadsheet doesn't list it, but the name settles it: a `Mark`, an `Enchiridion`, a `Cursed` weapon, or another rank or volume of something the spreadsheet does colour.
- `checked`: the spreadsheet doesn't list it, but someone who knows the game has said what it is (Bolon and Cavaquinho are instruments, Crescente a bow, Rimfire a fusil: ordinary gear, so `misc`).
- `guess`: none of these. These are the rows worth checking. To correct one, change its category if it's wrong and set its source to whatever now backs it.

Every item the dungeon files drop needs a row here, and every row has to be dropped somewhere; the build stops otherwise. Krystallos Ore and Glass Pumpkins are the exception: nearly every enemy carries them, so the dungeon files keep their rows as the source has them, but the build leaves them out of the app, and they have no row here.

`npm run loot` stops on any row that doesn't add up (an unknown area, a unit whose rows disagree on the enemy or tile, a rate over 100, the same drop twice) and names the line.

## Equipment stats

The item drawer's stats, sets and crafting lists come from a separate community spreadsheet, kept in `../equipment/`. The README at the project root explains those files under "Equipment stats". One correction to these tables came from its recipe lists: Tlaloc's first-clear drop at the Sanctum of Greuza, which the source gives as "Axe", is the recipe book "Axe, Spear & Hammer", cut off at its comma.
