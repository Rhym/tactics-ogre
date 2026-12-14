# Design

Source of truth for tokens: `src/index.css`. Visual reference: `docs/reference/recruitment-guide-mori.jpeg`.

## Colors (OKLCH, sampled from the guide)

| Role   | Token                     | Use                                                                                |
| ------ | ------------------------- | ---------------------------------------------------------------------------------- |
| Page   | `--stone-page`            | warm grey stone with grain + mottle texture (baked image overlays, no blend modes) |
| Card   | `--stone-card`            | unit and task cards; inset white top highlight                                     |
| Banner | `--banner`                | darker notes ("Keep X alive", reports, World jumps); white text, AA-checked        |
| Slate  | `--slate` / `--slate-ink` | section bars, route pills, primary buttons; cream embossed lettering               |
| Ink    | `--ink` / `--ink-muted`   | body text; muted text is ≥ 4.5:1 on the page colour                                |
| Gold   | `--gold`                  | bullets, tips, "next up" marker; never used for text on stone                      |
| Blood  | `--blood`                 | "Must survive", missable, destructive actions, stat penalties in the item drawer   |

Strategy: restrained. Stone neutrals carry the surface; gold and blood mark state only. The exception is the Loot page's item category tints, listed under Components.

## Typography

- Display: **Michroma** (wide, Eurostile-like), uppercase, for section bars, step titles and unit names, and for the stat names and figures in the Loot page's item drawer, as the game's item window sets them.
- UI and body: **Source Sans 3 Variable**. Fixed rem scale, ratio ~1.2.

## Components

- `.section-bar`: slate strip with uppercase cream lettering (like "CHAPTER 2 LAW").
- `.stone-card`: unit/recruit card. Portraits on the left, name in display caps, class below, then the instructions.
- `.banner-card`: non-recruit tasks, with a gold bullet glyph.
- `.route-pill`: "LAW ROUTE ONLY" style pill.
- Warnings: red text with an icon, worded like the guide ("Must survive battle.").
- Drop tables (Loot page): real tables, sized for a phone first, one `.stone-card` per area or category. Four columns in this order: item (or place), enemy, tile, rate. A drop's name and rate are said once, either side of every enemy that carries it. Each battle (or item) is headed by a solid band in the body font, not the display font, that sticks to the top of the screen on phones. A best-rate star goes before the name. Equipment's type ("2H Sword") is left to its drawer, so the tables stay a list of names. This page is reference data and is kept dense on purpose: nothing hides data, so no accordions here. The one thing to press is a piece of equipment's name, which opens its drawer: a quiet underline at rest, with the whole item cell (or band) as the tap target. Spells, classmarks, recipe books and materials stay plain text.
- Item drawer (Loot page, equipment only): laid out like the game's own item window. A sheet, full screen on a phone and 512px on desktop, that is one pale textured panel (`--stone-card-hi` with the light stone overlay) with thin rules between its parts and no cards inside it. The header is in the body face: the category swatch and "Relic · 1H Axe · Ogre set", the name large under it, then the best place to get it ("Best rate: 40% · PoTD B112 · Basilisk · 1 of 6 places"), so where to farm is answered before any scrolling and the count says there is more below. Then, all open:
  - the numbers: a two-column ledger (RANGE, WEIGHT, RT, ATK, DEF, HP, MP, LUK down the left; STR to RES down the right), every one in the same place for every item. Names are small Michroma caps with the display stroke (`.stat-label`), figures a larger Michroma without it (`.stat-figure`), written plainly with a true minus (a penalty in blood, since it is a warning), and a drawn hairline where the item has none;
  - Bonus and Resistance: the game's own damage, element and race icons (cut from the HUD sheet into `gear-icons.webp`), each with its name and figure, on the same two columns (one column below 360px);
  - Effects (each with a muted line under it saying what it does, always shown), Where it drops (the drop table laid flat on the panel, edge to edge, with the tables' best-rate star; where every place is in one dungeon, its name heads the column once, and an enemy standing more than once in a battle is said once, "Boogeyman ×2"), and the set.

  Captions are small muted caps in the body font. Set pieces that drop are underlined links that open in the drawer in place of the item shown: there is no stepping back through items. The open item is in the address, so Back closes the drawer, in one step however many items were tapped through. A link to something that isn't equipment names it and says it has no item window.

- Side sheets (Roster unit sheet, Loot item drawer): the close button is the round slate button bottom right, the same as the back-to-top button. On a phone the sheet covers the nav, so the button keeps the same 0.75rem from the bottom of the screen (above the home indicator) that the back-to-top button keeps from the nav. A sheet opens and closes at once, like everything else (see Motion). The open unit or item is in the address (`?unit=`, `?item=`), so Back closes the sheet. The close button is first in tab order. The sheet runs to the bottom edge of the screen and scrolls under the button, ending with room to scroll the last line clear of it; there is no fixed strip below the scroll (Chrome on Android draws under its gesture bar). On an installed iPhone the sheet keeps clear of the status bar, with a slate strip behind it so its white lettering stays readable.
- Floating buttons (back to top, a sheet's close): round, 44px, slate with the dark stone texture, bottom right, 0.75rem from the side and from what is under them (the nav bar, or the bottom of the screen in a sheet), and 1.5rem from the corner on desktop. Shared as `floatButtonVariants`.
- Item category tints (Loot page only): `--loot-relic`, `--loot-unique`, `--loot-cursed`, `--loot-recipe`, `--loot-spell`, `--loot-classmark`. An item's cell takes its category's tint, and so does its band in the By item view; Misc has none. The hues follow a community drop spreadsheet's legend, toned for stone, and body and muted ink pass AA on each. This is the one place a full palette is used, and it marks data, never state. The category filter chips carry the same colours as a key.

## Motion

None. Nothing animates or transitions: sheets, menus and dialogs open and close at once, state changes (check, expand) are instant, and scrolling jumps rather than glides. One global rule in `index.css` enforces it, so components keep the animation classes shadcn ships with but they do nothing.
