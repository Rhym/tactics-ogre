# Tactics Ogre: Reborn – Recruitment Tracker PWA

## Context

Ryan wants a personal, installable PWA that tracks a streamlined "recruit every unit" playthrough of _Tactics Ogre: Reborn_. The source of truth is Mori's recruitment infographic (`TEMP/hLPyW8U.jpeg`, 1500×5796), plus web research. The app follows Ryan's own 7-step route rather than the guide's chapter order, and copies the guide's look: a parchment background, dark slate section bars, muted stone cards, portraits, red "Must survive" warnings and gold bullet points.

The project folder is empty apart from the guide image, so this is a fresh build. Ryan is starting a fresh game in Chapter 1.

**Decisions made**

- Stack: Vite, React 19, TypeScript (strict), Tailwind v4, shadcn/ui, vite-plugin-pwa (Workbox).
- Art: portraits and dragon sprites come from The Spriters Resource and are sliced into `/public/portraits`. Until then, placeholders (shadcn Avatar with initials) stand in.
- Structure: three tabs.
  - **Route** (default): the 7 steps as phases, each with an ordered checklist and the recruits it unlocks.
  - **Roster**: a portrait grid of every unit with recruited/missable status and filters.
  - **Side quests**: the dragons for Deneb, Deneb's orbs, shrines, Palace of the Dead (PoTD) items and Lord marks.
- Saving: on the device (Zustand `persist` → localStorage), with JSON export/import. No backend.
- Hosting: Netlify or Cloudflare Pages (static SPA with an SPA fallback rule).

## The route (content model to transcribe)

| Step                              | What happens                                                                                                                                 | Recruits / goals                                                                                                                                                                                                                                                                                           |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Law + CODA 1 (Princess anchor) | Ch1 → Ch2 Law → Ch3 Law → Ch4 Law. Spare Catiua (Princess). Beat the game and enter CODA 1 to set the Princess-ending anchor.                | Canopus, Donnalto, Voltare & Sara, Ravness, Xapan (accept in Ch2), Jeunan, Vyce & Arycelle, Mirdyn & Gildas, Hobyrim, Diego (Law only), Olivya, Sherri, Ozma (Law), Catiua, Azelstan, Lindl, Ganpp/Obda/Berda, Ocionne & Agrikora (Law), Rudlum, Deneb, dragons. Iuria in CODA 1 (needs Canopus + Gildas). |
| 2. World → Lord marks             | World back to Ch4 Barnicia Castle and let Catiua die so the Lord class unlocks, then World back to CODA, where Catiua still counts as alive. | Lord marks. Warning: units recruited after a World hop are copies.                                                                                                                                                                                                                                         |
| 3. Neutral                        | World to the end of Ch1 and choose Chaos, then Ch2 Chaos → Ch3 Neutral → Ch4 Neutral.                                                        | Arycelle, Folcurt, Bayin, Cistina (Ch2 Chaos); Phresta/Chamos/Tamuz, Oelias & Dievold, Cerya (Ch3 Neutral); Cerya & Ehlrig (Ch4 Neutral only).                                                                                                                                                             |
| 4. Chaos                          | World to the Ch3 branch and choose Chaos, then Ch4 Chaos. Take the Princess ending again.                                                    | Cressida (Chaos only, Chaos Frame ≥ 50 Galgastani), Oelias revival ("The Balmamusa Dead").                                                                                                                                                                                                                 |
| 5. Ch4 shrines + PoTD             | Clear the shrines and PoTD (Nybeth on floor 100 drops _Secrets of the Master_) to get the craftable Palace Guide skip items.                 | Palace Guides, Oracle marks, Wicce relic.                                                                                                                                                                                                                                                                  |
| 6. Final boss                     | Beat the final boss.                                                                                                                         | None                                                                                                                                                                                                                                                                                                       |
| 7. CODAs                          | CODA I, II and III.                                                                                                                          | Iuria, Warren (Princess ending; Canopus, Gildas and Mirdyn; PoTD floor 115), Lancelot (Princess ending; Catiua; Heim).                                                                                                                                                                                     |

Each task carries a type (`battle | warrenReport | dialogue | survive | recruit | worldJump | note`), optional `unitIds`, `missable`/`mustSurvive` flags, the exact dialogue choice text, and a route badge.

**To verify while transcribing:** Felicia (she's only recruitable if Donnalto dies at Krysaro, so a Ch1 World hop might be needed), the Xapan Ch2 vs Ch4 choice, the Lord-mark World trick (from a Steam thread, so unofficial), and whether shrines and PoTD skip items match Reborn and not the PSP version.

## Project layout

```
package.json, vite.config.ts, tsconfig*.json, components.json, eslint.config.js
public/  _redirects (Netlify) · _headers · portraits/*.webp · icons/*
docs/PLAN.md                 ← a copy of this plan, kept in the repo
scripts/slice-portraits.ts   ← sharp: slices the sprite sheets into portraits/{unitId}.webp
src/
  main.tsx, App.tsx, routes.tsx (React Router, library mode: /, /roster, /side-quests)
  data/units.ts      Unit { id, name, className, portrait, routes[], chapter, prereqs[], notes }
  data/route.ts      Step → Section (chapter/route) → Task[]
  data/sideQuests.ts dragons (9 elements), orbs, shrines, PoTD milestones, Lord marks
  data/types.ts
  store/progress.ts  Zustand + persist (schema `version` + `migrate`); checked task ids; selectors
  lib/exportImport.ts  JSON download/upload with zod validation
  components/ui/*    shadcn (generated)
  components/        AppShell, BottomNav, SectionBar, StepCard, TaskRow, RecruitCard,
                     UnitPortrait, RouteBadge, SurviveWarning, RosterGrid, UnitSheet,
                     ProgressHeader, SettingsDialog, UpdatePrompt
  styles/index.css   Tailwind v4 + theme tokens
  test/              data integrity + store tests
```

**Derived state:** a unit counts as recruited if any `recruit` task that references it is checked. Recruits that happen on more than one route (Mirdyn, Hobyrim, Xapan and others) therefore work. Clicking a unit in the Roster opens a Sheet listing all of that unit's recruit tasks.

**shadcn components:** card, checkbox, badge, tabs, progress, accordion, sheet, dialog, button, avatar, toggle-group, tooltip, separator, scroll-area, dropdown-menu, sonner.

## Visual style (matching the guide)

- Tokens: parchment background with a subtle noise texture (~`#d8d2c6`), slate section bars (~`#3a3936`) with light uppercase text, stone cards (~`#9c9488` to `#8a8276`) with a darker border, near-black titles, red warnings (~`#b3261e`), gold bullets (~`#e0b02a`), and black pill route badges ("LAW ROUTE ONLY").
- Type: wide display serif for headings (Cinzel, self-hosted via @fontsource) and a clean sans for body text (Inter or Source Sans 3).
- Portrait-left card layout like the guide. Mobile-first, single column on phones, two columns (Law | Chaos) on wide screens. Bottom nav on mobile, top tabs on desktop.
- Load the `impeccable` skill during the theme phase for a design/a11y pass.

## Phases

0. **Scaffold:** git init; Vite React-TS; Tailwind v4; `shadcn init`; ESLint + Prettier; Vitest; `@/` alias; copy this plan to `docs/PLAN.md`; move the guide to `docs/reference/`.
1. **Data:** crop the guide at full resolution section by section (sharp, scratchpad) and transcribe it into `units.ts`, `route.ts` and `sideQuests.ts`. Cross-check against TheGamer/GameSkinny. Integrity tests: ids are unique, every `unitId` exists, every unit has at least one recruit task, and prerequisite references resolve.
2. **Theme + shell:** tokens, fonts, texture, AppShell, navigation, SectionBar, RouteBadge, SurviveWarning, placeholder portraits.
3. **Route view:** a progress header (overall and per step), StepCards as an accordion, TaskRows with checkboxes, inline RecruitCards, auto-scroll to the next unchecked task, and a "World jump" callout style.
4. **Roster + side quests:** a portrait grid, filters (route, chapter, status), the UnitSheet, the dragon element tracker and the PoTD/shrine checklist.
5. **Persistence:** Zustand persist with versioning, export/import/reset in the SettingsDialog, toasts.
6. **PWA:** manifest (name, theme colour, standalone), icons via `@vite-pwa/assets-generator`, precaching of the app shell and portraits, an `UpdatePrompt` (registerType `prompt`), offline test, and `_redirects`/`_headers` for Netlify/CF.
7. **Portraits:** download the Reborn portrait sheets from The Spriters Resource (manually if the site blocks automated fetches), slice them with `scripts/slice-portraits.ts`, and convert to WebP.
8. **Polish + deploy:** a11y (keyboard and contrast), Lighthouse, deploy to Netlify or Cloudflare Pages, and test installing on a phone.

Each phase ends with a check-in before the next one starts.

## Verification

- `npm run typecheck && npm run lint && npm test` (data integrity and store migration tests).
- `npm run dev` and click through all three tabs; checking a recruit task updates the Roster status.
- Export → reset → import brings progress back exactly.
- `npm run build && npm run preview`: Chrome DevTools shows the manifest and an active service worker; the app works with DevTools offline; Lighthouse PWA/installability passes.
- After deploying, install it on a phone, toggle airplane mode, and confirm progress persists.

---

## Status (2026-12-10)

Phases 0–7 are done, and phase 8 is done except for deployment.

| Phase                  | Status | Notes                                                                                                                                                                                                                                                                  |
| ---------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 Scaffold             | ✅     | oxlint (the Vite template default) instead of ESLint; TS 7 has no `baseUrl`                                                                                                                                                                                            |
| 1 Data                 | ✅     | 40 units (39 + Felicia bonus), 7 steps, side quests. Diego = Azelstan's alias, not a separate recruit                                                                                                                                                                  |
| 2 Theme + shell        | ✅     | Michroma (display) + Source Sans 3 instead of Cinzel, to match the guide's wide caps                                                                                                                                                                                   |
| 3 Route view           | ✅     | accordion steps, "Next up → Jump to it"                                                                                                                                                                                                                                |
| 4 Roster + side quests | ✅     | filters, unit sheet, dragon grid                                                                                                                                                                                                                                       |
| 5 Persistence          | ✅     | Zustand persist v1, export/import (zod/mini, lazy-loaded), reset with undo                                                                                                                                                                                             |
| 6 PWA                  | ✅     | prompt-to-update, offline verified (deep link works offline)                                                                                                                                                                                                           |
| 7 Portraits            | ✅     | Portraits come from the LUCT avatar sheet (`npm run portraits -- avatars`, checked with `review`). Flavour art (logo, Valeria map, L/N/C emblems, stone texture, the guide's dragon line-up, tip sprites and the battle sprites of people) comes from `npm run assets` |
| 8 Polish + deploy      | ◐      | axe: 0 WCAG 2.2 AA violations on all 3 pages. **Deploy + phone install still to do** (needs your Netlify/Cloudflare account)                                                                                                                                           |

Verification research (2026-12-10, Reborn sources only):

- Confirmed: the Lord-mark World trick (Catiua dies at Barnicia, Lord classmarks are handed out at Phidoch, and CODA keeps the Princess ending if you jump straight back), the Xapan Ch2/Ch4 Law recruits, Secrets of the Master on floor 100 (from any boss there), Warren on floor 115, and the Oracle's Marks ×3.
- Corrected: the temple names and unlock chain, the golem orb alternates (removed; no Reborn source), Deneb's trigger (leave the shop), the Palace Guide**books** and their floors, the Nybeth condition (his floor-5 story battle), and the Felicia anchor ("Duke Ronwey's Liberation").

Guide audit (2026-12-11): every block of Mori's guide was proofread at full size against the data files. All 40 units, 15 Warren Reports, dialogue answers, keep-alive bars, prerequisites and tips are present and worded correctly. Added from the audit: the Phorampa Wildwood pointer for dragons, each unit's lead-up steps in their Roster sheet, the guide's Discord and strategy guide credits, and an optional CODA Episode IV task (flagged "Unconfirmed": its details come from forum summaries). Left out for lack of a reliable Reborn source: where each dragon spawns.

## Loot page (2026-12-14)

A fifth tab, **Loot**: the drop tables for Pirate's Graveyard, the shrines, Palace of the Dead and San Bronsa, in the order the game opens them (254 battles, about 1,900 drops; Krystallos Ore and Glass Pumpkins, which nearly every enemy carries, are left out), searchable by item, enemy or floor, filterable by dungeon and kind of item, and viewable by floor or by item. It is a reference only: nothing is ticked or saved.

- Data: Asvel's datamine (CC BY 4.0) as translated on Neoseeker's loot table pages, kept as one CSV per dungeon in `docs/reference/loot/` (one row per drop) and built by `npm run loot` into `src/data/loot/generated/` (one file per dungeon, plus `items.json` and `enemies.json`, which the dungeons refer to by id). See "Loot data" in the README.
- Still to add: the campaign battles, Phorampa Wildwood and the Heavenly Generals.
- Item drawer (2026-12-14): tapping a piece of equipment opens a drawer, laid out like the game's item window, with its stats, bonuses and resistances (with the game's icons), effects and set (from a community equipment spreadsheet, kept in `docs/reference/equipment/`) and every place it drops. Other loot has no drawer. See "Equipment stats" in the README. The source's "Axe" (Tlaloc's first-clear drop at the Sanctum of Greuza) is the recipe book "Axe, Spear & Hammer", cut off at its comma; it is renamed in the CSV.
- Item drawer changes (2026-12-14): every effect says what it does, from `docs/reference/equipment/effects.csv` (written by hand). Tapping a set piece replaces the item shown rather than stacking a way back. The close button on both side sheets is the round back-to-top button, in its place, and the sheets scroll to the bottom edge, which fixes a strip of empty panel under the scroll on Android.
- Readings of ours, not the source's: the shrine battles labelled "First clear" and "Repeat visits", the B18 "Cressida recruited" split, the three CODA battles filed as "Search for Warren", and the item categories: they follow a community drop spreadsheet's colour legend, and the 15 items still unconfirmed are marked `guess` in `docs/reference/loot/items.csv`.
