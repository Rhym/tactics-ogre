import { cva } from 'class-variance-authority'
import { ChevronLeftIcon } from 'lucide-react'
import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import gearIcons from '@/assets/art/gear-icons.webp?inline'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  categoryNames,
  findsById,
  GEAR_STATS,
  type GearData,
  type GearPair,
  type GearRef,
  type LootFind,
  type LootGear,
} from '@/data/loot'
import gearJson from '@/data/loot/generated/gear.json'
import { dropLines, rateText } from '@/lib/loot'
import { clickedItem } from './itemClick'
import { BestMark, DropRows, DropTable, PlaceLead, type ItemHref } from './LootTables'
import { itemLinkClass, tintVariants } from './tint'

/*
 * The item drawer, laid out like the game's own item window: one pale panel, thin rules between
 * its parts, every number in a fixed place on a two-column ledger, and the game's icons for
 * bonuses and resistances. It loads on its own, after the tables (LootPage asks for it as soon
 * as a finger or the focus reaches them), so the equipment stats don't weigh on the page.
 */

const gear = gearJson as unknown as GearData

/**
 * The icons in gear-icons.webp, left to right (scripts/assets.ts cuts them from the game's HUD
 * sheet): the names bonuses and resistances use.
 */
const GEAR_ICONS = [
  'Crush',
  'Slash',
  'Pierce',
  'Air',
  'Earth',
  'Lightning',
  'Water',
  'Fire',
  'Ice',
  'Light',
  'Dark',
  'Human',
  'Beast',
  'Reptile',
  'Dragon',
  'Divine',
  'Umbra',
  'Faerie',
  'Phantom',
  'Golem',
]
const ICON = 22

/** The strip is set once on the drawer, so each icon only says where in it to look. */
const iconStrip = { '--gear-icons': `url(${gearIcons})` } as CSSProperties

/** A number as the game writes it: plain, with a true minus. */
const figure = (n: number | string) => (typeof n === 'number' && n < 0 ? `−${-n}` : String(n))

/** The drawer's title takes the focus as each item opens, so a screen reader starts there. */
const focusTitle = (el: HTMLElement | null) => el?.focus({ preventScroll: true })

export interface ItemSheetProps {
  /** The item in the address, or null while the drawer is shut. */
  itemId: string | null
  /** The item a tap-through came from, for the way back. */
  backId?: string
  itemHref: ItemHref
  /** Open another item, from a link in the drawer. */
  onOpen: (id: string) => void
  onBack: () => void
  onClose: () => void
}

export default function ItemSheet({
  itemId,
  backId,
  itemHref,
  onOpen,
  onBack,
  onClose,
}: ItemSheetProps) {
  // The last item stays on show while the drawer slides shut.
  const [last, setLast] = useState(itemId)
  if (itemId !== null && itemId !== last) setLast(itemId)
  const id = itemId ?? last
  const item = id ? findsById[id] : undefined
  const itemGear = item && gear.items[item.id]
  const back = backId ? findsById[backId] : undefined

  return (
    <Sheet open={itemId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        // The title takes the focus instead (see focusTitle), not the first link.
        onOpenAutoFocus={(e) => e.preventDefault()}
        style={iconStrip}
        className="gap-0 overflow-hidden bg-stone-card-hi [background-image:var(--stone-tex-light)] data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
      >
        {/* Keyed by item, so a tap-through starts at the top and focuses its own title. */}
        <div
          key={id}
          className="flex-1 overflow-y-auto overscroll-contain"
          onClick={(e) => {
            const next = clickedItem(e)
            if (next) onOpen(next)
          }}
        >
          {item && itemGear ? (
            <ItemDetails
              item={item}
              gear={itemGear}
              back={back}
              itemHref={itemHref}
              onBack={onBack}
            />
          ) : (
            <Unknown item={item} onClose={onClose} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

const titleClass = 'font-sans text-2xl leading-tight font-semibold text-ink outline-none'

/**
 * What the drawer says for an address it has no window for: an item that drops but isn't
 * equipment (a spell, a material), or a name the tables don't have at all.
 */
function Unknown({ item, onClose }: { item?: LootFind; onClose: () => void }) {
  return (
    <>
      <SheetHeader className="px-4 pt-5 pr-14 pb-4">
        <SheetTitle ref={focusTitle} tabIndex={-1} className={titleClass}>
          {item ? item.name : 'Item not found'}
        </SheetTitle>
        <SheetDescription className="text-sm text-ink">
          {item
            ? `${item.name} isn’t equipment, so it has no item window. Where it drops is in the tables.`
            : 'That item link is out of date.'}
        </SheetDescription>
      </SheetHeader>
      <Part>
        <button
          type="button"
          onClick={onClose}
          className="-ml-1 inline-flex min-h-11 items-center rounded-xs px-1 text-sm font-semibold text-ink underline decoration-ink/40 underline-offset-3 outline-none hover:decoration-ink focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Show all loot
        </button>
      </Part>
    </>
  )
}

function ItemDetails({
  item,
  gear: g,
  back,
  itemHref,
  onBack,
}: {
  item: LootFind
  gear: LootGear
  back?: LootFind
  itemHref: ItemHref
  onBack: () => void
}) {
  const set = g.set ? gear.sets[g.set] : undefined
  const lines = dropLines(item.rows)
  const best = item.rows[0]
  // Where every place is in one dungeon, its name heads the column once instead of every row.
  const oneDungeon = lines.every((line) => line.dungeon === lines[0].dungeon)
  const description = [categoryNames[item.category], g.type, set && `${set.name} set`].filter(
    Boolean,
  )
  const resist = [g.resist?.physical, g.resist?.elemental, g.resist?.racial].filter(
    (group) => group !== undefined,
  )

  return (
    <>
      <SheetHeader className="gap-1 px-4 pt-5 pr-14 pb-4">
        {back && (
          <button
            type="button"
            onClick={onBack}
            // 44px to tap, though it takes a line of text's room.
            className="-mt-3 -mb-2 -ml-1 inline-flex min-h-11 items-center gap-0.5 self-start rounded-xs text-sm text-ink underline decoration-ink/40 underline-offset-3 outline-none hover:decoration-ink focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ChevronLeftIcon className="size-4" aria-hidden />
            {back.name}
          </button>
        )}
        <SheetDescription className="flex items-center gap-1.5 text-sm text-ink-muted">
          {/* The category's colour, as the filter chips show it. */}
          <span
            aria-hidden
            className={`size-2.5 shrink-0 rounded-xs border border-ink/35 ${tintVariants({ category: item.category })}`}
          />
          {description.join(' · ')}
        </SheetDescription>
        <SheetTitle ref={focusTitle} tabIndex={-1} className={titleClass}>
          {item.name}
        </SheetTitle>
        {best && (
          // Where to farm it, before any scrolling, and a word that there is more below.
          <p className="mt-0.5 text-sm text-ink">
            <span className="font-semibold">
              {best.drop.rate > 0 ? `Best rate: ${rateText(best.drop.rate)}` : 'Rate not known'}
            </span>
            {' · '}
            {best.dungeon.short} {best.battle.label} · {best.enemy.name}
            {lines.length > 1 && (
              <span className="text-ink-muted"> · 1 of {lines.length} places</span>
            )}
          </p>
        )}
      </SheetHeader>

      <Part title="Stats" caption={false}>
        <Ledger stats={g.stats} />
      </Part>

      {g.bonus.length > 0 && (
        <Part title="Bonus">
          <IconLedger groups={[g.bonus]} />
        </Part>
      )}

      {resist.length > 0 && (
        <Part title="Resistance">
          <IconLedger groups={resist} />
        </Part>
      )}

      {g.effects.length > 0 && (
        <Part title="Effects">
          <Facts rows={g.effects} />
        </Part>
      )}

      <Part
        title={`Where it drops (${lines.length} ${lines.length === 1 ? 'place' : 'places'})`}
        flush
      >
        <DropTable what={oneDungeon ? lines[0].dungeon.short : 'Place'} compact>
          <tbody>
            <DropRows
              lines={lines}
              mark={null}
              fold
              lead={(line) => (
                <>
                  {line.best && <BestMark />}
                  <PlaceLead line={line} bare={oneDungeon} />
                </>
              )}
            />
          </tbody>
        </DropTable>
      </Part>

      {set && (
        <Part title={`${set.name} set`}>
          <div className="space-y-3">
            <Facts
              rows={[
                ['Effect', set.effect],
                ['Needs', set.requirement],
              ]}
            />
            <ul className="grid grid-cols-2 gap-x-4 text-sm">
              {set.pieces.map((piece) => (
                <li
                  key={piece.name}
                  aria-current={piece.id === item.id || undefined}
                  // Positioned, so a piece's link covers its type line too.
                  className="relative py-1 text-ink aria-[current=true]:font-semibold"
                >
                  <Ref gearRef={piece} current={item.id} href={itemHref} />
                  <span className="block text-xs leading-4 font-normal text-ink-muted">
                    {piece.type}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Part>
      )}
    </>
  )
}

const partVariants = cva('space-y-2 border-t border-stone-line px-4 pt-4', {
  variants: {
    flush: { false: 'pb-4 last:pb-8', true: 'last:border-b' },
  },
})

const captionVariants = cva('', {
  variants: {
    shown: { true: 'text-xs font-bold tracking-wide text-ink-muted uppercase', false: 'sr-only' },
  },
})

/**
 * One part of the window: a thin rule above, and a small caption. The first part (the numbers)
 * shows none, as in the game, but keeps it for a screen reader's list of headings.
 */
function Part({
  title,
  caption = true,
  flush = false,
  children,
}: {
  title?: string
  caption?: boolean
  /** Ends on something with edges of its own (the drop table): the next rule closes it. */
  flush?: boolean
  children: ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={title && id} className={partVariants({ flush })}>
      {title && (
        <h3 id={id} className={captionVariants({ shown: caption })}>
          {title}
        </h3>
      )}
      {children}
    </section>
  )
}

/** Labelled lines: the label in a narrow column, the value wrapping beside it. */
function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="space-y-1 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[6.5rem_1fr] gap-x-2">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Every number the item can have, in the game's two columns: the same place for every item,
 * and a drawn line where it has none.
 */
function Ledger({ stats }: { stats: (number | null)[] }) {
  return (
    <dl className="grid grid-flow-col grid-cols-2 grid-rows-8 gap-x-6 sm:gap-x-10">
      {GEAR_STATS.map((label, i) => (
        <div key={label} className="flex h-6 items-baseline justify-between gap-2">
          <dt className="stat-label">{label}</dt>
          <dd>
            <Figure value={stats[i]} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** A penalty is a warning, so it takes the blood colour; the minus sign says it too. */
const figureVariants = cva('stat-figure', {
  variants: { negative: { true: 'text-blood', false: '' } },
})

function Figure({ value }: { value: number | null }) {
  if (value !== null)
    return <span className={figureVariants({ negative: value < 0 })}>{figure(value)}</span>
  return (
    <>
      {/* A space holds the figure's baseline; the line is drawn across its middle. */}
      <span
        aria-hidden
        className="stat-figure relative inline-block w-8 before:absolute before:inset-x-0 before:top-[45%] before:h-px before:bg-ink/60"
      >
        {'\u00a0'}
      </span>
      <span className="sr-only">none</span>
    </>
  )
}

/**
 * Bonuses or resistances as the game shows them: its icon, the name, the number. Two columns,
 * like the numbers above, once a phone is 360px wide; "Lightning 25" needs that much.
 */
function IconLedger({ groups }: { groups: GearPair[][] }) {
  return (
    <div className="space-y-2">
      {groups.map((pairs) => (
        <dl key={pairs[0][0]} className="grid gap-x-3 min-[22.5rem]:grid-cols-2 sm:gap-x-10">
          {pairs.map(([label, value]) => (
            <div key={label} className="flex h-7 items-center gap-1 sm:gap-1.5">
              <GearIcon name={label} />
              <dt className="stat-label">{label}</dt>
              <dd className="ml-auto pl-1 sm:pl-1.5">
                <Figure value={typeof value === 'number' ? value : null} />
              </dd>
            </div>
          ))}
        </dl>
      ))}
    </div>
  )
}

/** One of the game's icons, from the strip the drawer carries. Decorative: the name says it. */
function GearIcon({ name }: { name: string }) {
  const i = GEAR_ICONS.indexOf(name)
  if (i < 0) return <span aria-hidden className="size-[22px] shrink-0" />
  return (
    <span
      aria-hidden
      className="size-[22px] shrink-0 bg-(image:--gear-icons) bg-[length:440px_22px] [image-rendering:pixelated]"
      style={{ backgroundPosition: `${-i * ICON}px 0` }}
    />
  )
}

/**
 * A set piece: a link to its drawer where it drops in the tables, plain text where it doesn't,
 * and plain for the item already open.
 */
function Ref({ gearRef: r, current, href }: { gearRef: GearRef; current: string; href: ItemHref }) {
  if (!r.id || r.id === current) return r.name
  return (
    <a href={href(r.id)} data-item={r.id} className={itemLinkClass}>
      {r.name}
    </a>
  )
}
