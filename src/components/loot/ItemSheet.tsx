import { ChevronLeftIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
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
  GEAR_ATTRS,
  type GearData,
  type GearPair,
  type GearRef,
  type LootFind,
  type LootGear,
} from '@/data/loot'
import gearJson from '@/data/loot/generated/gear.json'
import { dropLines, rateText } from '@/lib/loot'
import { clickedItem } from './itemClick'
import { DropRows, DropTable, PlaceLead, type ItemHref } from './LootTables'
import { bandTintVariants, itemLinkClass } from './tint'

/*
 * The item drawer. It loads on its own, after the tables (LootPage asks for it as soon as a
 * finger or the focus reaches them), so the equipment stats don't weigh on the page.
 */

const gear = gearJson as unknown as GearData

/** A number as the game's status screen gives a bonus: +15, −5 with a true minus, or 0. */
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')

/** Labels, then values, with a middle dot between: "Range 1 · WT 11 · RT 46". */
const pairsText = (pairs: GearPair[]) => pairs.map(([l, v]) => `${l} ${v}`).join(' · ')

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
  const back = backId ? findsById[backId] : undefined

  return (
    <Sheet open={itemId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        // The title takes the focus instead (see focusTitle), not the first link.
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="gap-0 overflow-hidden bg-stone-page data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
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
          {item ? (
            <ItemDetails item={item} back={back} itemHref={itemHref} onBack={onBack} />
          ) : (
            <Unknown onClose={onClose} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** What the drawer says for an address whose item isn't in the tables. */
function Unknown({ onClose }: { onClose: () => void }) {
  return (
    <>
      <SheetHeader className="border-b border-stone-line pr-12">
        <SheetTitle
          ref={focusTitle}
          tabIndex={-1}
          className="text-emboss font-heading text-lg text-ink uppercase outline-none"
        >
          Item not found
        </SheetTitle>
        <SheetDescription className="sr-only">
          The link names no item in the tables.
        </SheetDescription>
      </SheetHeader>
      <div className="p-4">
        <div className="banner-card space-y-2 p-4 text-sm">
          <p>That item link is out of date.</p>
          <button
            type="button"
            onClick={onClose}
            className="font-semibold underline underline-offset-3"
          >
            Show all loot
          </button>
        </div>
      </div>
    </>
  )
}

function ItemDetails({
  item,
  back,
  itemHref,
  onBack,
}: {
  item: LootFind
  back?: LootFind
  itemHref: ItemHref
  onBack: () => void
}) {
  const g: LootGear | undefined = gear.items[item.id]
  const set = g?.set ? gear.sets[g.set] : undefined
  const usedIn = gear.usedIn[item.id]
  const lines = dropLines(item.rows)
  const best = item.rows[0]
  const ref = (r: GearRef) => <Ref key={r.name} gearRef={r} current={item.id} href={itemHref} />

  const description = [categoryNames[item.category], g?.type, set && `${set.name} set`].filter(
    Boolean,
  )

  return (
    <>
      <SheetHeader
        className={`border-b border-stone-line pr-12 ${bandTintVariants({ tone: item.category })}`}
      >
        {back && (
          <button
            type="button"
            onClick={onBack}
            className="mb-1 -ml-1 inline-flex items-center gap-0.5 self-start rounded-xs text-sm text-ink underline decoration-ink/40 underline-offset-3 outline-none hover:decoration-ink focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ChevronLeftIcon className="size-4" aria-hidden />
            {back.name}
          </button>
        )}
        <SheetTitle
          ref={focusTitle}
          tabIndex={-1}
          className="text-emboss font-heading text-lg leading-snug text-ink uppercase outline-none"
        >
          {item.name}
        </SheetTitle>
        <SheetDescription className="text-sm text-ink-muted">
          {description.join(' · ')}
        </SheetDescription>
        {best && (
          <p className="mt-1 text-sm text-ink">
            <span className="font-semibold">Best: {rateText(best.drop.rate)}</span>
            <span className="text-ink-muted">
              {' · '}
              {best.dungeon.short} {best.battle.label} · {best.enemy.name}
            </span>
          </p>
        )}
      </SheetHeader>

      <div className="space-y-5 p-4 pb-8">
        {g && <Stats gear={g} />}

        {g && (g.effects.length > 0 || g.classes) && (
          <Section title="Effects">
            <Facts
              rows={[
                ...g.effects.map(([label, value]): [string, ReactNode] => [label, value]),
                ...(g.classes
                  ? [
                      ['Usable by', `${g.classes} ${g.classes === 1 ? 'class' : 'classes'}`] as [
                        string,
                        ReactNode,
                      ],
                    ]
                  : []),
              ]}
            />
          </Section>
        )}

        <Section
          title={`Where it drops (${lines.length} ${lines.length === 1 ? 'place' : 'places'})`}
        >
          <DropTable what="Place" compact>
            <tbody>
              <DropRows
                lines={lines}
                mark={null}
                lead={(line) => <PlaceLead line={line} bare={false} />}
              />
            </tbody>
          </DropTable>
        </Section>

        {set && (
          <Section title={`${set.name} set`}>
            <div className="space-y-2 text-sm">
              <Facts
                rows={[
                  ['Bonus', set.bonus],
                  ['Effect', set.effect],
                  ['Needs', set.requirement],
                ]}
              />
              <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                {set.pieces.map((piece) => (
                  <li
                    key={piece.name}
                    aria-current={piece.id === item.id || undefined}
                    className="text-ink aria-[current=true]:font-semibold"
                  >
                    {ref(piece)}
                    <span className="block text-xs leading-4 font-normal text-ink-muted">
                      {piece.type}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Section>
        )}

        {usedIn && (
          <Section title="Used to make">
            <p className="text-sm text-ink">
              {usedIn.map((x, i) => (
                <span key={x.name}>
                  {i > 0 && ', '}
                  {ref(x)}
                </span>
              ))}
            </p>
          </Section>
        )}
      </div>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h3 className="text-xs font-bold tracking-wide text-ink-muted uppercase">{title}</h3>
      {children}
    </section>
  )
}

/** Labelled lines: the label in a narrow column, the value wrapping beside it. */
function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="space-y-0.5 text-sm">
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
 * The numbers: the headline (ATK or DEF) large, the costs beside it, then every attribute in a
 * fixed grid, so each sits in the same place from item to item; then bonuses and resistances.
 */
function Stats({ gear: g }: { gear: LootGear }) {
  const resist: [string, ReactNode][] = []
  if (g.resist?.physical) resist.push(['Physical', pairsText(g.resist.physical)])
  if (g.resist?.elemental) resist.push(['Elemental', pairsText(g.resist.elemental)])
  if (g.resist?.racial) resist.push(['Racial', pairsText(g.resist.racial)])
  const hasAttrs = g.attrs.some((a) => a !== null)

  return (
    <Section title="Stats">
      <div className="space-y-2.5">
        {(g.lead || g.meta.length > 0) && (
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            {g.lead && (
              <span className="text-ink">
                <span className="text-sm font-semibold text-ink-muted">{g.lead[0]} </span>
                <span className="text-2xl leading-none font-bold tabular-nums">{g.lead[1]}</span>
              </span>
            )}
            {g.meta.length > 0 && (
              <span className="text-sm text-ink-muted tabular-nums">{pairsText(g.meta)}</span>
            )}
          </p>
        )}

        {hasAttrs && (
          <dl className="grid grid-cols-6 gap-px overflow-clip rounded-lg border border-stone-line bg-stone-line/70 [&>div:last-child]:col-span-2">
            {GEAR_ATTRS.map((label, i) => {
              const value = g.attrs[i]
              return (
                <div key={label} className="bg-stone-card px-1 py-1 text-center">
                  <dt className="text-[0.6875rem] leading-4 font-semibold text-ink-muted">
                    {label}
                  </dt>
                  <dd className="text-[0.9375rem] leading-5 font-semibold text-ink tabular-nums">
                    {value === null ? (
                      <>
                        <span aria-hidden className="text-ink-muted">
                          {'–'}
                        </span>
                        <span className="sr-only">none</span>
                      </>
                    ) : (
                      signed(value)
                    )}
                  </dd>
                </div>
              )
            })}
          </dl>
        )}

        {(g.bonus.length > 0 || resist.length > 0) && (
          <Facts
            rows={[
              ...(g.bonus.length > 0
                ? [['Bonus', g.bonus.join(' · ')] as [string, ReactNode]]
                : []),
              ...resist,
            ]}
          />
        )}
      </div>
    </Section>
  )
}

/**
 * Something the equipment data names: a link to its drawer where it drops in the tables, plain
 * text where it doesn't, and plain for the item already open.
 */
function Ref({ gearRef: r, current, href }: { gearRef: GearRef; current: string; href: ItemHref }) {
  const qty = r.qty && <span className="text-ink-muted"> ×{r.qty}</span>
  if (!r.id || r.id === current)
    return (
      <>
        {r.name}
        {qty}
      </>
    )
  return (
    <>
      <a href={href(r.id)} data-item={r.id} className={`relative ${itemLinkClass}`}>
        {r.name}
      </a>
      {qty}
    </>
  )
}
