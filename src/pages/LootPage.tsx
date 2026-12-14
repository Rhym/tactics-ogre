import { SearchIcon, StarIcon, XIcon } from 'lucide-react'
import { lazy, Suspense, useDeferredValue, useMemo, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { BackToTop } from '@/components/BackToTop'
import { FilterGroup, filterChipClass } from '@/components/FilterGroup'
import { clickedItem } from '@/components/loot/itemClick'
import { FloorView, ItemView } from '@/components/loot/LootTables'
import { tintVariants } from '@/components/loot/tint'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { categoryLabels, categoryOrder, dungeons, type LootCategory } from '@/data/loot'
import {
  emptyQuery,
  findRows,
  groupByFloor,
  groupByItem,
  isFiltered,
  isSearching,
  markPattern,
  parseQuery,
  queryParams,
  type LootQuery,
  type LootView,
} from '@/lib/loot'

/** Marks this page's own writes to the address, to tell them from someone arriving. */
const OWN = { loot: true }

/**
 * What the page keeps with an open item's entry in the history. `depth` counts the drawer's own
 * entries, so closing can step back past all of them; `deep` says the drawer was opened by a
 * link from elsewhere, so there is nothing of the page's behind it to step back to; `from` is
 * the item a tap-through came from.
 */
interface LootState {
  loot: true
  depth?: number
  deep?: boolean
  from?: string
}

/** The item drawer and its stats load on their own, once a finger or the focus nears an item. */
const ItemSheet = lazy(() => import('@/components/loot/ItemSheet'))

/**
 * The page keeps what it's showing in the address (`/loot?q=boreas&view=item`), so a refresh or
 * a link brings it back. Its own state leads and the address follows; arriving by a link or the
 * nav starts it again from the address, which is what the key is for.
 */
export function LootPage() {
  const location = useLocation()
  const [arrival, setArrival] = useState(location.key)
  const own = (location.state as typeof OWN | null)?.loot === true
  if (!own && location.key !== arrival) setArrival(location.key)
  return <Loot key={arrival} />
}

function Loot() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const history = (useLocation().state ?? {}) as Partial<LootState>
  const [query, setQuery] = useState(() => parseQuery(params))
  // Typing stays quick: the tables catch up a moment behind the search box.
  const shown = useDeferredValue(query)

  const rows = useMemo(() => findRows(shown), [shown])
  const floors = useMemo(
    () => (shown.view === 'floor' ? groupByFloor(rows, shown) : []),
    [rows, shown],
  )
  const items = useMemo(() => (shown.view === 'item' ? groupByItem(rows) : []), [rows, shown])
  const mark = useMemo(() => markPattern(shown.q), [shown.q])

  // The open item lives in the address (`?item=balmung`), so Back closes the drawer and a link
  // can open it. The tables never read it: they are memoised, and the drawer re-renders alone.
  const itemId = params.get('item')
  const [sheetWanted, setSheetWanted] = useState(itemId !== null)
  const wantSheet = () => setSheetWanted(true)
  const itemHref = useMemo(() => {
    const base = queryParams(shown).toString()
    return (id: string) => `/loot?${base ? `${base}&` : ''}item=${encodeURIComponent(id)}`
  }, [shown])

  function openItem(id: string) {
    const next = new URLSearchParams(params)
    next.set('item', id)
    const state: LootState =
      itemId === null
        ? { loot: true, depth: 1 }
        : {
            loot: true,
            depth: (history.depth ?? 0) + 1,
            // Opened by a link from elsewhere when the item before had no depth of its own.
            deep: history.deep ?? !history.depth,
            from: itemId,
          }
    navigate({ search: `?${next}` }, { state })
  }

  function closeItem() {
    if (history.depth && !history.deep) {
      navigate(-history.depth)
      return
    }
    const next = new URLSearchParams(params)
    next.delete('item')
    setParams(next, { replace: true, state: OWN })
  }

  function update(patch: Partial<LootQuery>) {
    const next = { ...query, ...patch }
    setQuery(next)
    setParams(queryParams(next), { replace: true, state: OWN })
  }

  const filtered = isFiltered(shown)
  const battleCount = floors.reduce((n, g) => n + g.battleCount, 0)
  const itemCount = items.reduce((n, g) => n + g.items.length, 0)
  const summary =
    shown.view === 'item'
      ? `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`
      : filtered
        ? `${rows.length} ${rows.length === 1 ? 'drop' : 'drops'} in ${battleCount} ${battleCount === 1 ? 'battle' : 'battles'}`
        : `${battleCount} battles`
  const nothing = shown.view === 'item' ? itemCount === 0 : battleCount === 0

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div className="relative">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
            aria-hidden
          />
          <Input
            type="search"
            value={query.q}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Item, enemy or floor"
            aria-label="Search the loot tables"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 bg-stone-card-hi pr-11 pl-9 text-base md:text-base [&::-webkit-search-cancel-button]:hidden"
          />
          {query.q && (
            <button
              type="button"
              onClick={() => update({ q: '' })}
              aria-label="Clear search"
              className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-md text-ink-muted outline-none hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <XIcon className="size-4" aria-hidden />
            </button>
          )}
        </div>

        <FilterGroup<LootView>
          label="Arrange by"
          value={query.view}
          onChange={(view) => update({ view })}
          options={[
            ['floor', 'By floor'],
            ['item', 'By item'],
          ]}
        />
        {/* Not shown, but read out as a search or filter changes what's listed. */}
        <p className="sr-only" aria-live="polite">
          {summary}
        </p>

        <ChipRow>
          <FilterGroup
            label="Dungeon"
            value={query.dungeon || 'all'}
            onChange={(d) => update({ dungeon: d === 'all' ? '' : d })}
            options={[
              ['all', 'All dungeons'],
              ...dungeons.map((d): [string, string] => [d.id, d.short]),
            ]}
            className="flex-nowrap sm:flex-wrap"
          />
        </ChipRow>

        <ChipRow>
          <ToggleGroup
            type="multiple"
            value={query.categories}
            onValueChange={(v) =>
              update({ categories: categoryOrder.filter((c) => v.includes(c)) })
            }
            aria-label="Kind of item"
            variant="outline"
            className="flex-nowrap sm:flex-wrap"
          >
            {categoryOrder.map((c: LootCategory) => (
              <ToggleGroupItem key={c} value={c} className={filterChipClass}>
                {/* The chips are the key to the colours in the tables. */}
                <span
                  aria-hidden
                  className={`size-2.5 shrink-0 rounded-xs border border-ink/35 ${tintVariants({ category: c })}`}
                />
                {categoryLabels[c]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </ChipRow>

        {shown.view === 'floor' && (
          <p className="flex items-center justify-end gap-1.5 text-xs text-ink-muted">
            <StarIcon className="size-3 fill-gold text-gold-ink" aria-hidden />
            Best rate anywhere for that item
          </p>
        )}
      </div>

      {/* One click handler for every item link in the tables; see clickedItem. */}
      <div
        className="space-y-4"
        onClick={(e) => {
          const id = clickedItem(e)
          if (id) openItem(id)
        }}
        onPointerDown={wantSheet}
        onFocus={wantSheet}
      >
        {nothing ? (
          <div className="banner-card space-y-3 p-4 text-sm">
            <p>Nothing in the tables matches that.</p>
            <Button
              variant="outline"
              className="border-banner-ink/50 bg-transparent text-banner-ink hover:bg-banner-ink/10 hover:text-banner-ink"
              onClick={() => update({ ...emptyQuery, view: query.view })}
            >
              Clear search and filters
            </Button>
          </div>
        ) : shown.view === 'item' ? (
          <ItemView groups={items} bare={shown.dungeon !== ''} mark={mark} itemHref={itemHref} />
        ) : (
          <FloorView groups={floors} notes={!isSearching(shown)} mark={mark} itemHref={itemHref} />
        )}
      </div>

      {(sheetWanted || itemId !== null) && (
        <Suspense fallback={null}>
          <ItemSheet
            itemId={itemId}
            backId={itemId === null ? undefined : history.from}
            itemHref={itemHref}
            onOpen={openItem}
            onBack={() => navigate(-1)}
            onClose={closeItem}
          />
        </Suspense>
      )}

      <p className="text-xs text-pretty text-ink-muted">
        The best rate isn’t always the easiest farm: a lower rate on an enemy near where you start
        can beat 40% on one at the back of the map. Tables data mined by Asvel and translated by the
        Neoseeker guide’s authors; see{' '}
        <Link to="/credits" className="font-semibold underline underline-offset-3">
          Credits
        </Link>
        .
      </p>

      {/* The tables run long, so there's a way back up to the search and filters. */}
      <BackToTop />
    </div>
  )
}

/** Chips in one line that scrolls sideways on a phone, and wraps where there's room. */
function ChipRow({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-3 [scrollbar-width:none] overflow-x-auto px-3 sm:mx-0 sm:overflow-visible sm:px-0">
      {children}
    </div>
  )
}
