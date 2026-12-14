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
| Blood  | `--blood`                 | "Must survive", missable, destructive actions                                      |

Strategy: restrained. Stone neutrals carry the surface; gold and blood mark state only. The exception is the Loot page's item category tints, listed under Components.

## Typography

- Display: **Michroma** (wide, Eurostile-like), uppercase, for section bars, step titles and unit names only.
- UI and body: **Source Sans 3 Variable**. Fixed rem scale, ratio ~1.2.

## Components

- `.section-bar`: slate strip with uppercase cream lettering (like "CHAPTER 2 LAW").
- `.stone-card`: unit/recruit card. Portraits on the left, name in display caps, class below, then the instructions.
- `.banner-card`: non-recruit tasks, with a gold bullet glyph.
- `.route-pill`: "LAW ROUTE ONLY" style pill.
- Warnings: red text with an icon, worded like the guide ("Must survive battle.").
- Drop tables (Loot page): real tables, sized for a phone first, one `.stone-card` per area or category. Four columns in this order: item (or place), enemy, tile, rate. A drop's name and rate are said once, either side of every enemy that carries it. Each battle (or item) is headed by a solid band in the body font, not the display font, that sticks to the top of the screen on phones. A best-rate star goes before the name, and equipment gets its type ("2H Sword") on a muted line under it. This page is reference data and is kept dense on purpose: nothing hides data, so no accordions here. The one thing to press is an item's name, which opens its drawer: a quiet underline at rest, with the whole item cell (or band) as the tap target.
- Item drawer (Loot page): a sheet like the Roster's unit sheet, full screen on a phone and 512px on desktop. Its header is a band in the item's category tint (stone for Misc) with the name in the display face, "Relic · 1H Axe · Ogre set", and the best place to get it ("Best: 35% · PoTD B64 · Incubus"), so where to farm is answered before any scrolling. Then, all open: Stats (the ATK or DEF figure large, the costs beside it, the eleven attributes in a fixed six-column grid written +15 and −5, then bonuses and resistances as labelled lines), Effects, Where it drops (the drop table, compact), the set, and Used to make. Section headings are small muted caps in the body font. Names that drop elsewhere are underlined links that open in the drawer, with a "‹ Previous item" link at the top to step back, since an installed iPhone app has no back button. The open item is in the address, so Back closes the drawer.
- Item category tints (Loot page only): `--loot-relic`, `--loot-unique`, `--loot-cursed`, `--loot-recipe`, `--loot-spell`, `--loot-classmark`. An item's cell takes its category's tint, and so does its band in the By item view; Misc has none. The hues follow a community drop spreadsheet's legend, toned for stone, and body and muted ink pass AA on each. This is the one place a full palette is used, and it marks data, never state. The category filter chips carry the same colours as a key.

## Motion

150–220 ms ease-out-quart on state changes (check, expand). No load choreography. Reduced motion respected globally.
