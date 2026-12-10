# Design

Source of truth for tokens: `src/index.css`. Visual reference: `docs/reference/recruitment-guide-mori.jpeg`.

## Colour (OKLCH, sampled from the guide)

| Role   | Token                     | Use                                                                                |
| ------ | ------------------------- | ---------------------------------------------------------------------------------- |
| Page   | `--stone-page`            | warm grey stone with grain + mottle texture (baked image overlays, no blend modes) |
| Card   | `--stone-card`            | unit and task cards; inset white top highlight                                     |
| Banner | `--banner`                | darker notes ("Keep X alive", reports, World jumps); white text, AA-checked        |
| Slate  | `--slate` / `--slate-ink` | section bars, route pills, primary buttons; cream embossed lettering               |
| Ink    | `--ink` / `--ink-muted`   | body text; muted text is ≥ 4.5:1 on the page colour                                |
| Gold   | `--gold`                  | bullets, tips, "next up" marker; never used for text on stone                      |
| Blood  | `--blood`                 | "Must survive", missable, destructive actions                                      |

Strategy: restrained. Stone neutrals carry the surface; gold and blood mark state only.

## Type

- Display: **Michroma** (wide, Eurostile-like), uppercase, for section bars, step titles and unit names only.
- UI and body: **Source Sans 3 Variable**. Fixed rem scale, ratio ~1.2.

## Components

- `.section-bar`: slate strip with uppercase cream lettering (like "CHAPTER 2 LAW").
- `.stone-card`: unit/recruit card. Portraits on the left, name in display caps, class below, then the instructions.
- `.banner-card`: non-recruit tasks, with a gold bullet glyph.
- `.route-pill`: "LAW ROUTE ONLY" style pill.
- Warnings: red text with an icon, worded like the guide ("Must survive battle.").

## Motion

150–220 ms ease-out-quart on state changes (check, expand). No load choreography. Reduced motion respected globally.
