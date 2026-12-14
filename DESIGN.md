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
- Drop tables (Loot page): real tables, sized for a phone first, one `.stone-card` per area or category. Four columns in this order: item (or place), enemy, tile, rate. A drop's name and rate are said once, either side of every enemy that carries it. Each battle (or item) is headed by a solid band in the body font, not the display font, that sticks to the top of the screen on phones. A best-rate star goes before the name. This page is reference data and is kept dense on purpose: nothing opens, closes or is pressed, so no accordions here.
- Item category tints (Loot page only): `--loot-relic`, `--loot-unique`, `--loot-cursed`, `--loot-recipe`, `--loot-spell`, `--loot-classmark`. An item's cell takes its category's tint, and so does its band in the By item view; Misc has none. The hues follow a community drop spreadsheet's legend, toned for stone, and body and muted ink pass AA on each. This is the one place a full palette is used, and it marks data, never state. The category filter chips carry the same colours as a key.

## Motion

150–220 ms ease-out-quart on state changes (check, expand). No load choreography. Reduced motion respected globally.
