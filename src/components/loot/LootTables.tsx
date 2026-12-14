import { cva } from 'class-variance-authority'
import { SkullIcon, StarIcon } from 'lucide-react'
import { memo, type ReactNode } from 'react'
import { RichText } from '@/components/RichText'
import { SectionBar } from '@/components/SectionBar'
import {
  categoryLabels,
  categoryNames,
  type LootBattle,
  type LootCategory,
  type LootItem,
  type LootRow,
  type LootVariant,
} from '@/data/loot'
import {
  codaSpan,
  positionText,
  rateText,
  type BattleGroup,
  type DropLine,
  type DungeonGroup,
  type ItemGroup,
} from '@/lib/loot'
import { bandTintVariants, itemLinkClass, tintVariants } from './tint'

const pillVariants = cva(
  'inline-flex items-center gap-1 rounded-sm px-1.5 py-[0.1875rem] text-[0.6875rem] leading-none font-bold tracking-wide uppercase',
  {
    variants: {
      tone: {
        slate: 'bg-slate text-slate-ink',
        blood: 'bg-blood text-white',
        quiet: 'border border-ink-muted/60 py-0.5 text-ink-muted',
      },
    },
  },
)

/** Harder fights get the warning colour; the rest stay quiet. */
const variantTone: Record<LootVariant['kind'], 'slate' | 'blood' | 'quiet'> = {
  story: 'slate',
  fork: 'slate',
  special: 'blood',
  alt: 'quiet',
}

/**
 * The band that heads a battle (or, by item, an item) inside a table. On a phone it stays at the
 * top of the screen while its rows scroll under it, so a long table always says where you are.
 * Its colour (`bandTintVariants`) is solid for that reason: rows must not show through. Its lines
 * above and below go on the band's inner box, since a table's own borders don't travel with a
 * sticky cell; that way it keeps its bottom edge while the rows slide under it. Sticky or
 * relative, it is positioned, so an item link's tap area can fill it.
 */
const bandClass = 'z-10 p-0 text-left font-normal max-md:sticky max-md:top-0 md:relative'

/** An item drawer's address, for a link's href. */
export type ItemHref = (id: string) => string

/** The line between columns: on the left of every cell but the first. */
const dividerClass = 'border-l border-stone-line/60'

/**
 * A hairline above each new drop but the first under a band, which draws its own line below;
 * the further enemies carrying a drop follow without one.
 */
const rowVariants = cva('', {
  variants: {
    first: { true: 'border-t border-stone-line/60', false: '' },
  },
})

/** Marks the part of a name the search matched. */
function Marked({ text, mark }: { text: string; mark: RegExp | null }) {
  if (!mark) return text
  // The pattern is one capture group, so the odd pieces are the matches.
  return text.split(mark).map((piece, i) =>
    i % 2 ? (
      <mark key={i} className="rounded-xs bg-gold/45 text-inherit">
        {piece}
      </mark>
    ) : (
      piece
    ),
  )
}

/** Goes ahead of the name it marks, so it can never be left alone on a wrapped line. */
export function BestMark() {
  return (
    <>
      <span className="inline-block align-[-0.0625rem]" title="Best rate anywhere for this item">
        <StarIcon className="size-3 fill-gold text-gold-ink" aria-hidden />
        <span className="sr-only">Best rate anywhere: </span>
      </span>
      {'\u00A0'}
    </>
  )
}

const Qty = ({ qty }: { qty?: number }) => qty && <span className="text-ink-muted"> ×{qty}</span>

function BattlePills({ battle, coda }: { battle: LootBattle; coda: boolean }) {
  return (
    <>
      {battle.variant && (
        <span className={pillVariants({ tone: variantTone[battle.variant.kind] })}>
          {battle.variant.label}
        </span>
      )}
      {battle.boss && (
        <span className={pillVariants({ tone: 'blood' })}>
          <SkullIcon className="-my-0.5 size-3" aria-hidden />
          Boss
        </span>
      )}
      {coda && <span className={pillVariants({ tone: 'quiet' })}>CODA</span>}
    </>
  )
}

/**
 * A panel of drops on the page, or in the item drawer (`compact`).
 *
 * On the page, a card: the browser skips laying out and painting cards that are off screen,
 * which roughly halves the time to open the page or clear a search on a phone. They are all
 * still in the page, so find in page still reaches every row. 1500px is a stand-in height until
 * a card is first drawn.
 *
 * In the drawer, one small table, which would only get a wrong scroll height from that. It lies
 * flat on the drawer's panel, edge to edge, under a rule (the drawer's next rule closes it).
 * Its outer cells take the drawer's 16px margin, so the place names line up with everything
 * above them. (The first cell of a row is a th only on a drop's first row, and the rate cell
 * always carries a rowspan.)
 */
const dropTableVariants = cva('overflow-clip', {
  variants: {
    compact: {
      false: 'stone-card [contain-intrinsic-size:auto_1500px] [content-visibility:auto]',
      true: '-mx-4 border-t border-stone-line [&_td[rowspan]]:pr-4 [&_thead_th]:pt-1 [&_thead_th:last-child]:pr-4 [&_tr>th:first-child]:pl-4',
    },
  },
  defaultVariants: { compact: false },
})

/**
 * Column widths. With room to spare, the enemy keeps to a fixed width so its tile stays beside
 * it; in the drawer, which is never wider than 512px, the phone widths hold at every size.
 */
const enemyColVariants = cva('', {
  variants: { compact: { false: 'sm:w-60', true: '' } },
  defaultVariants: { compact: false },
})
const tileColVariants = cva('w-11', {
  variants: { compact: { false: 'sm:w-16', true: '' } },
  defaultVariants: { compact: false },
})
const rateColVariants = cva('w-[3.125rem]', {
  variants: { compact: { false: 'sm:w-20', true: '' } },
  defaultVariants: { compact: false },
})

/**
 * One panel of drops: four columns sized for a phone first. What drops comes first and who
 * carries it next, sharing the room; the tile and the rate are narrow, fixed, and last.
 * `what` names the first column.
 */
export function DropTable({
  what,
  compact = false,
  children,
}: {
  what: string
  compact?: boolean
  children: ReactNode
}) {
  return (
    <div className={dropTableVariants({ compact })}>
      <table className="w-full table-fixed text-[0.8125rem] leading-5 sm:text-sm sm:leading-6">
        <colgroup>
          <col />
          <col className={enemyColVariants({ compact })} />
          <col className={tileColVariants({ compact })} />
          <col className={rateColVariants({ compact })} />
        </colgroup>
        <thead>
          <tr className="text-left text-xs leading-5 text-ink-muted *:font-semibold sm:leading-6">
            <th scope="col" className="pr-1 pl-2 sm:pl-4">
              {what}
            </th>
            <th scope="col" className={`px-1.5 ${dividerClass}`}>
              Enemy
            </th>
            <th scope="col" className={`px-1.5 text-right ${dividerClass}`}>
              Tile
            </th>
            <th scope="col" className={`pr-2 pl-1 text-right sm:pr-4 ${dividerClass}`}>
              Rate
            </th>
          </tr>
        </thead>
        {children}
      </table>
    </div>
  )
}

/** Who carries a drop: an enemy, and the tile each of its kind starts on. */
interface Carrier {
  enemy: LootRow['enemy']
  spawns: LootRow['spawn'][]
}

/**
 * A drop's carriers, one to a row as the source has them, or (`fold`) with the same enemy
 * standing more than once in a battle said once, as "Boogeyman ×2" with both tiles.
 */
function carriers(rows: LootRow[], fold: boolean): Carrier[] {
  if (!fold) return rows.map(({ enemy, spawn }) => ({ enemy, spawns: [spawn] }))
  const byEnemy = new Map<string, Carrier>()
  for (const { enemy, spawn } of rows) {
    const found = byEnemy.get(enemy.id)
    if (found) found.spawns.push(spawn)
    else byEnemy.set(enemy.id, { enemy, spawns: [spawn] })
  }
  return [...byEnemy.values()]
}

/**
 * The rows for some drops. A drop's name and rate are said once, either side of every enemy
 * that carries it, each on a row of its own with the tile it starts on.
 */
export function DropRows({
  lines,
  mark,
  lead,
  tint,
  fold = false,
}: {
  lines: DropLine[]
  mark: RegExp | null
  /** What a line is a rate for: the item by floor, the place by item. */
  lead: (line: DropLine) => ReactNode
  /** The category whose colour the first cell takes, where it is an item's. */
  tint?: (line: DropLine) => LootCategory
  /** Say an enemy that stands more than once in a battle once (the item drawer). */
  fold?: boolean
}) {
  return lines.map((line, i) => {
    const rows = carriers(line.rows, fold)
    return rows.map(({ enemy, spawns }, j) => (
      <tr key={`${i}.${j}`} className={rowVariants({ first: j === 0 && i > 0 })}>
        {j === 0 && (
          <th
            rowSpan={rows.length}
            scope="row"
            className={`relative pr-1 pl-2 text-left align-top font-normal wrap-break-word text-ink sm:pl-4 ${tintVariants({ category: tint?.(line) })}`}
          >
            {lead(line)}
          </th>
        )}
        <td className={`px-1.5 align-top wrap-break-word text-ink-muted ${dividerClass}`}>
          <Marked text={enemy.name} mark={mark} />
          {spawns.length > 1 && ` ×${spawns.length}`}
        </td>
        <td className={`px-1.5 text-right align-top text-ink-muted tabular-nums ${dividerClass}`}>
          {/* One tile is plain text, as nearly every row has; only folded rows stack theirs. */}
          {spawns.length === 1
            ? positionText(spawns[0]) || <span className="sr-only">Not recorded</span>
            : spawns.map((spawn, k) => (
                <span key={k} className="block">
                  {positionText(spawn) || <span className="sr-only">Not recorded</span>}
                </span>
              ))}
        </td>
        {j === 0 && (
          <td
            rowSpan={rows.length}
            className={`pr-2 pl-1 text-right align-top font-semibold text-ink tabular-nums sm:pr-4 ${dividerClass}`}
          >
            {line.rate === 0 && <span className="sr-only">Not known</span>}
            <span aria-hidden={line.rate === 0}>{rateText(line.rate)}</span>
          </td>
        )}
      </tr>
    ))
  })
}

/**
 * An item's name: a link to its drawer where it is equipment (it has a type), plain text for
 * everything else. The click itself is handled once, on the tables' wrapper (see LootPage), so
 * the href is only for opening in a new tab and for the address.
 */
function ItemName({ item, href, mark }: { item: LootItem; href: ItemHref; mark: RegExp | null }) {
  const name = <Marked text={item.name} mark={mark} />
  if (!item.type) return name
  return (
    <a href={href(item.id)} data-item={item.id} className={itemLinkClass}>
      {name}
    </a>
  )
}

/** The kind of equipment, under its name: "2H Sword". */
const ItemType = ({ type }: { type?: string }) =>
  type && <span className="block text-xs leading-4 text-ink-muted">{type}</span>

/** Where a drop is, as the By item view and the item drawer write it. */
export function PlaceLead({ line, bare }: { line: DropLine; bare: boolean }) {
  return (
    <>
      {!bare && <span className="text-ink-muted">{line.dungeon.short} · </span>}
      {line.battle.label}
      {line.battle.variant && (
        <span className="text-ink-muted"> ({line.battle.variant.label})</span>
      )}
      <Qty qty={line.qty} />
    </>
  )
}

/** One battle: its band, its note, then every drop with who carries it and where they stand. */
function Battle({
  group: { battle, lines },
  level: Heading,
  coda,
  mark,
  itemHref,
}: {
  group: BattleGroup
  /** h3 straight under the dungeon, h4 under an area's heading. */
  level: 'h3' | 'h4'
  coda: boolean
  mark: RegExp | null
  itemHref: ItemHref
}) {
  return (
    <tbody>
      <tr>
        <th
          colSpan={4}
          scope="rowgroup"
          className={`${bandClass} ${bandTintVariants({ tone: 'stone' })}`}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-y border-stone-line px-2 py-0.5 sm:px-4">
            <Heading className="font-bold text-ink">{battle.label}</Heading>
            <BattlePills battle={battle} coda={coda} />
          </div>
        </th>
      </tr>
      {battle.note && (
        <tr>
          <td
            colSpan={4}
            className="border-b border-stone-line/60 px-2 py-1 leading-snug text-pretty text-ink-muted sm:px-4"
          >
            {battle.note}
          </td>
        </tr>
      )}
      <DropRows
        lines={lines}
        mark={mark}
        tint={(line) => line.item.category}
        lead={(line) => (
          <>
            {/* The colour says what kind of thing it is; so do these words, for a screen reader. */}
            <span className="sr-only">{categoryNames[line.item.category]}: </span>
            {line.best && <BestMark />}
            <ItemName item={line.item} href={itemHref} mark={mark} />
            <Qty qty={line.qty} />
            <ItemType type={line.item.type} />
          </>
        )}
      />
    </tbody>
  )
}

/**
 * The tables as the dungeons are laid out: one table an area, with a band for each battle and
 * everything under it in plain sight. Nothing opens or closes; an item's name opens its drawer.
 *
 * Memoised, as is ItemView: the page re-renders whenever the address changes, which includes
 * opening and closing the drawer, and two thousand rows needn't come along.
 */
export const FloorView = memo(function FloorView({
  groups,
  notes,
  mark,
  itemHref,
}: {
  groups: DungeonGroup[]
  /** Whether to give each dungeon's notes: left out while a search is on. */
  notes: boolean
  mark: RegExp | null
  itemHref: ItemHref
}) {
  return groups.map(({ dungeon, areas }) => {
    const coda = codaSpan(dungeon)
    // A dungeon of one area has no area heading, so its battles sit a level higher.
    const titled = dungeon.areas.length > 1
    return (
      <section key={dungeon.id} aria-label={dungeon.name} className="space-y-2.5">
        {/* A dungeon that is all CODA says so once, here, rather than on every battle. */}
        <SectionBar as="h2" aside={coda === 'all' ? 'CODA' : undefined}>
          {dungeon.name}
        </SectionBar>
        {notes && (
          <ul className="list-disc space-y-1 px-1 pl-5 text-sm leading-snug text-pretty text-ink-muted marker:text-gold-ink">
            {dungeon.notes.map((note) => (
              <li key={note}>
                <RichText text={note} />
              </li>
            ))}
          </ul>
        )}
        {areas.map(({ area, battles }) => (
          <div key={area.id} className="space-y-1">
            {titled && (
              <h3 className="px-1 pt-1 text-xs font-bold tracking-wide text-ink-muted uppercase">
                {area.title}
              </h3>
            )}
            <DropTable what="Item">
              {battles.map((group) => (
                <Battle
                  key={group.battle.id}
                  group={group}
                  level={titled ? 'h4' : 'h3'}
                  coda={coda === 'some' && group.battle.chapter === 'coda'}
                  mark={mark}
                  itemHref={itemHref}
                />
              ))}
            </DropTable>
          </div>
        ))}
      </section>
    )
  })
})

/**
 * The same drops turned round: one table a category, a band for each item, and under it every
 * place the item drops, best rate first. An equipment band opens the item's drawer.
 */
export const ItemView = memo(function ItemView({
  groups,
  bare,
  mark,
  itemHref,
}: {
  groups: ItemGroup[]
  /** One dungeon is on show, so places needn't say which. */
  bare: boolean
  mark: RegExp | null
  itemHref: ItemHref
}) {
  return groups.map(({ category, items }) => (
    <section key={category} aria-label={categoryLabels[category]} className="space-y-2">
      <SectionBar as="h2">{categoryLabels[category]}</SectionBar>
      <DropTable what="Place">
        {items.map(({ item, lines }) => (
          <tbody key={item.id}>
            <tr>
              <th
                colSpan={4}
                scope="rowgroup"
                className={`${bandClass} ${bandTintVariants({ tone: category })}`}
              >
                <div className="flex items-baseline justify-between gap-x-3 border-y border-stone-line px-2 py-0.5 sm:px-4">
                  <h3 className="font-semibold text-ink">
                    <ItemName item={item} href={itemHref} mark={mark} />
                    {item.type && (
                      <span className="text-xs font-normal text-ink-muted"> · {item.type}</span>
                    )}
                  </h3>
                  <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                    {lines.length} {lines.length === 1 ? 'place' : 'places'}
                  </span>
                </div>
              </th>
            </tr>
            <DropRows
              lines={lines}
              mark={mark}
              lead={(line) => <PlaceLead line={line} bare={bare} />}
            />
          </tbody>
        ))}
      </DropTable>
    </section>
  ))
})
