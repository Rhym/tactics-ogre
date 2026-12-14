# Tactics Ogre: Reborn Recruitment Tracker

An offline PWA checklist for recruiting every unique unit in _Tactics Ogre: Reborn_. It follows a 7-step route:

1. Law route + CODA I (Princess-ending World anchor)
2. World back for Lord marks
3. Neutral route
4. Chaos route
5. Shrines & Palace of the Dead (Palace Guidebooks)
6. Beat the final boss
7. All the CODAs

There are five tabs:

- **Route**: the step-by-step checklist, with a "Jump to it" button for the next task.
- **Roster**: all 39 unique units, filterable by status and route. Open one to see every step that leads to them joining. (Felicia, the optional 40th, only appears on the route.)
- **Side quests**: orbs for Deneb, the Wicce relic, Ancient Temples, Palace of the Dead and class marks.
- **Loot**: the drop tables for Pirate's Graveyard, the shrines, Palace of the Dead and San Bronsa, searchable by item, enemy or floor. Tap a piece of equipment for its stats.
- **Credits**: where the information and art come from, and the app's version number.

Progress is saved in the browser (localStorage). Use **Settings → Export backup** to save a JSON file, and **Import backup** to load it on another device. Tabs open on the same device stay in step with each other.

The Roster's filters and open unit, like the Loot page's search and open item, are kept in the address (`/roster?status=missing&unit=ozma`), so a link or a refresh brings them back and Back closes the sheet.

## Development

```sh
npm install
npm run dev          # http://localhost:5173
npm run check        # typecheck + lint + tests
npm run build        # production build with service worker → dist/
npm run preview      # serve dist/ (test PWA install + offline here)
```

Stack: Vite 8 · React 19 · TypeScript 7 · Tailwind v4 · shadcn/ui (Radix) · Zustand · React Router · vite-plugin-pwa · Vitest.

### Where things live

| Path                     | What                                                                   |
| ------------------------ | ---------------------------------------------------------------------- |
| `src/data/units.ts`      | every recruitable unit                                                 |
| `src/data/route.ts`      | the 7 steps → sections → tasks                                         |
| `src/data/sideQuests.ts` | orbs, temples, PotD, marks (shared with the route)                     |
| `src/store/progress.ts`  | persisted progress (checked task ids)                                  |
| `src/index.css`          | theme tokens (see `DESIGN.md`)                                         |
| `src/assets/`            | generated art and portraits (hashed by the build, see below)           |
| `docs/reference/`        | Mori's original infographic, plus the LUCT sprite sheets in `sprites/` |

Task ids are saved in your progress, so don't rename one without adding a migration in `src/store/progress.ts`.

## Portraits and art

The game art comes from the _Tactics Ogre: Let Us Cling Together_ (PSP) sheets on The Spriters Resource, saved in `docs/reference/sprites/`.

**Portraits** come from the avatar sheet (`avatars.png`), a 32×20 grid of 128px cells with transparent backgrounds. `avatarCells` in `scripts/portraits.ts` maps each unit to a `[row, col]` cell.

```sh
npm run portraits -- avatars                    # write src/assets/portraits from the avatar sheet
npm run portraits -- review /tmp/review.png     # guide portrait vs chosen cell vs look-alikes
npm run portraits -- sheet /tmp/sheet.png '#ff00ff'  # contact sheet of the current portraits
```

The sheet repeats many faces in brown, red and blue tints. If a unit looks wrong, run `review`, pick the right cell and update `avatarCells`.

There are two fallbacks:

- `npm run portraits -- guide` cuts portraits out of Mori's guide instead. `avatars` already does this for any unit missing from `avatarCells`.
- `npm run portraits -- import <dir>` takes `<unitId>.png` files from a folder.

Every mode bakes the portrait's soft drop shadow into the file.

**Flavour art** (`npm run assets` → `src/assets/art/`) is cut from the other sheets by measured rectangles in `scripts/assets.ts`:

- the gold wordmark (title screen, with the chroma green keyed out),
- the Valeria world map (Next Up banner), with its tint and fade baked into `map-banner.avif`,
- the L / N / C alignment emblems (HUD sheet),
- the item drawer's bonus and resistance icons (`gear-icons.webp`, HUD sheet): the three kinds of physical damage, the eight elements and the nine races, as one strip. `npm run assets -- gear` redraws just this,
- the nine dragons (`dragon-*.webp`) for the Chapter 3 line-up, the tip boxes and the orb cards, from `monsters.png`. That one is the SNES monsters sheet (ripped by Bimps), which has no red or gold dragon, so those two are the green dragon with its body colours swapped for ramps read off the dragons in Mori's guide,
- the people the guide marks with a little battle sprite (`person-*.webp`): the first standing frame of each PSP character sheet (`canopus.png`, `jeunan.png` and so on, one sheet per person). To add someone, drop their sheet in `docs/reference/sprites/`, add the name to `PEOPLE` in the script and to `PersonName` in `src/data/types.ts`, then point a task's `art` at `person-<name>`,
- the stone texture tile, baked into two alpha overlays (`stone-light.webp` for the page and cards, `stone-dark.webp` for slate) that reproduce a soft-light blend over the theme colours,
- the page mottle (`mottle.avif`), generated as tileable noise,
- the icons, both Iuria from her battle sprites (`iuria.png`), drawn as vector pixels. `npm run assets -- icons` redraws just these:
  - the browser-tab icon (`public/favicon.svg` and `favicon.ico`): a close-up of her head in a gold rim, on a 16 × 16 grid so each sprite pixel lands on whole screen pixels at tab size,
  - the home-screen icon (`public/icon.svg`): her whole sprite mid-jump. After changing it, run `npx pwa-assets-generator` to rebuild the touch and PWA icons.

Textures, tints and shadows are baked into these files on purpose: blend modes and filters at paint time make scrolling stutter on phones. The scripts take the theme colours from `scripts/color.ts`, so if you change a stone, slate or banner token in `src/index.css`, update it there too and rerun `npm run assets`.

**Install prompt screenshots** (`npm run screenshots` → `public/screenshots/`) are what Chrome shows when someone installs the app, on a phone and on desktop. The script makes them from the announcement's PNGs in `screenshots/`, as WebP; the manifest in `vite.config.ts` lists them. Rerun it after retaking those PNGs.

**Link preview** (`npm run og-image` → `public/og-image.jpg`) is the 1200 × 630 card shown when the site is shared. It uses the official _Reborn_ logo (`docs/reference/reborn-logo.jpg`, a JPEG on white that the script keys out), plus the generated art and portraits, so rerun it after `assets` or `portraits` if the map, stone or line-up changed. The lettering is Michroma, drawn from the font's glyph outlines by `scripts/font.ts`, because sharp's text rendering ignores font files on macOS.

## Loot data

The Loot page's drop tables come from the loot table pages of Neoseeker's _Tactics Ogre: Reborn_ guide (Asvel's datamine, CC BY 4.0). They are kept as CSV, one file per dungeon in `docs/reference/loot/`, with one row per drop; the README there lists the columns. `npm run loot` turns them into what the app loads: everything in `src/data/loot/generated/`, which is one JSON file per dungeon plus `items.json` and `enemies.json`, the catalogues the dungeon files refer to by id. It leaves out Krystallos Ore and Glass Pumpkins, which nearly every enemy carries (the CSV files keep them, as the source has them), stops on any row that doesn't add up, and prints the counts.

To correct a table, edit its CSV and run `npm run loot`. Don't edit the generated files by hand. What kind of thing an item is (relic, unique, cursed weapon and so on) is set in `docs/reference/loot/items.csv`; the categories and their colours follow the legend of a community drop spreadsheet, linked in that folder's README.

To add a dungeon:

1. The site blocks automated fetches, so open the dungeon's loot table page, select all, copy, and paste it into a text file anywhere. Trimming the site's header, footer and comments is optional.
2. Give the dungeon an entry in `scripts/loot.ts`: its name, the areas it splits into, which lines of the page are its headings, and any battles that need a label the page doesn't give them.
3. Run `npm run loot:import <id> <pasted.txt>`. It writes `docs/reference/loot/<id>.csv`, and stops on any line of the page it can't place. From here the CSV is the copy to keep; the pasted text can go.
4. Run `npm run loot`. It will stop and list any items the new dungeon drops that `items.csv` has no row for: add them. Then add the new dungeon's JSON to the list in `src/data/loot/index.ts`.

Still to add: the campaign battles, Phorampa Wildwood and the Heavenly Generals.

### Equipment stats

Tapping a piece of equipment's name opens its drawer, laid out like the game's item window: what it is, its stats, bonuses and resistances, effects, where it drops (best rate first) and its set. Other loot (spells, classmarks, recipe books, materials) has no drawer. The stats come from a community equipment spreadsheet (linked on the Credits page), kept in `docs/reference/equipment/`:

- `weapons.csv` and `armour.csv`: the sheet's Weapon List and Armor List tabs, with the sheet's own column names, one row per item. `npm run loot:equipment` fetches them again (add `--force` to write over the files) and stops if a tab comes back with fewer rows than it had.
- `sets.csv`: the five set bonuses, tidied by hand to one row per set (`set, pieces, bonus, effect, requirement`, with the pieces separated by semicolons). The sheet spreads each effect over several rows, so this one isn't fetched.
- `effects.csv`: what each effect the drawer names does (`effect, description`), written by hand from the guides and data sites credited on the Credits page. One row per effect, named as the drawer shows it but without the uses or the infliction rate (`Lavawalk`, `Counterattack III`, `Firestorm II`, `Dark Averse`), plus `Skill bonus` and `Spell range`, which mean the same on every item. The drawer shows the description under the effect.

`npm run loot` matches the sheet to the loot items by name (case, apostrophes and spacing aside) and writes `src/data/loot/generated/gear.json` with just the items that drop, plus each item's type in `items.json`, which tells the tables which names open a drawer. It stops if a relic or cursed weapon has no row in the sheet, if a unique has none and isn't listed as not being equipment (`NOT_EQUIPMENT` in `src/data/loot/equipment.ts`), if a set names a piece the sheet doesn't have, or if an effect has no row in `effects.csv` (or a row there is for an effect no item has). It also puts right the sheet's one misspelt effect, "Torndado II", as it reads it. The drawer and `gear.json` load as a chunk of their own, so they don't slow down the tables.

## Deploy

It's a static site: build command `npm run build`, output folder `dist`.

- **Netlify**: connect the repo or run `npx netlify deploy --prod`. `netlify.toml` sets the build and the SPA fallback.
- **Cloudflare Pages**: connect the repo or run `npx wrangler pages deploy dist`. SPA routing works automatically.

The Credits page shows the `version` from `package.json` at the bottom. Bump it with each change (`npm version patch --no-git-tag-version` updates the lockfile too), so you can tell at a glance whether a device is running the latest deploy.

Both hosts read `public/_headers` (long-lived caching for hashed assets, no-cache for `sw.js` and `index.html`).

Link previews and the canonical URL need the site's address, which the build fills in from `SITE_URL`, or failing that the address Netlify (`URL`) or Cloudflare Pages (`CF_PAGES_URL`) provides. Set `SITE_URL` on Cloudflare Pages, since `CF_PAGES_URL` is the address of that one deployment rather than the site. The build also writes `robots.txt` and, when it knows the address, `sitemap.xml`.

When you deploy a new version, the installed app downloads it in the background and switches to it the next time it is opened after being fully closed.

## Credits

Recruitment info comes from **Mori's** _Tactics Ogre Reborn Recruitment Guide_ (v1.1), plus community notes from Reddit, GameFAQs, Steam and TheGamer. Game art (portraits, logo, map, icons) © Square Enix, from sheets ripped and shared on The Spriters Resource. This is a personal, non-commercial fan tool.

## Announcement

Announcement for r/TacticsOgre. Upload the images from `screenshots/` in the order below.

**Title**

```text
I replay Tactics Ogre every year, so this time I turned Mori's recruitment infographic into a website/PWA
```

**Body**

```md
I do a full playthrough every year (to the detriment of spending time with my family). I love Mori's recruitment infographic, but zooming in and out of it on my phone wasn't something I could be arsed with this year.

So I made an installable (or not, your choice) web version of it. Same shit, just as a checklist you can tick off as you go. I built it for my own run, but figured I'd share it in case anyone else is keen for running PoTD for hundreds of hours this holiday season.

[https://tactics-ogre-tracker.com](https://tactics-ogre-tracker.com)

- **Route**: the whole thing as one run through Law, Neutral and Chaos so I don't have to keep checking my [Reddit comments](https://www.reddit.com/r/Tactics_Ogre/comments/z8blp4/can_someone_share_an_optimal_path_for_routes_and/iyat9nf/) for what I did 4 years ago. Anything missable is flagged, like who has to survive a battle, which Warren Reports are time-sensitive, and which line to pick. There's a "Jump to it" button that takes you to whatever's next.
- **Roster**: all 39 unique units, with filters for status and route.
- **Side quests**: Deneb's orbs, the Wicce relic, the Ancient Temples, Palace of the Dead and class marks.
- No ads, no money; no problems. You can add it to your home screen and it works offline. Progress saves on your device, and you can export a backup if you want to move it to another one. Safari does shit the bed sometimes with localstorage, so maybe good to do a backup every now and again.

A big thank you to the people this is built on, because none of the info is mine and I blatently copied the look/vibe as I really love the infographic:

- **Mori**, for the Tactics Ogre Reborn Recruitment Guide (v1.1). All the units, routes and requirements come straight from it, and so does the design. If the tracker helps you out, please [tip Mori on Ko-fi](https://ko-fi.com/morimotes).
- **This sub**, [r/Tactics_Ogre](https://www.reddit.com/r/Tactics_Ogre/), plus [GameFAQs](https://gamefaqs.gamespot.com/) and the [Steam Community](https://steamcommunity.com/), for all the discussion and corrections around Reborn.
- [The Spriters Resource](https://www.spriters-resource.com/) for all the portraits, though why they don't have the monsters I have no idea.

If you spot anything wrong, or a unit joins differently for you, let me know and I'll sort it.

Chur
```

**Screenshots** (`screenshots/`, phone size unless noted)

1. `1-route.png`: the Route tab, part-way through Chapter 2.
2. `2-next-task.png`: the next tasks, with a tip, a Warren Report and the dragons for Deneb's orbs.
3. `3-roster.png`: the Roster, with five units recruited.
4. `4-unit.png`: one unit opened (Ravness), showing every step that leads to her joining.
5. `5-side-quests.png`: Side quests, with Deneb's orbs open.
6. `6-desktop.png`: the Route tab on a desktop screen.
