import { cva } from 'class-variance-authority'
import { CheckIcon, CircleDashedIcon } from 'lucide-react'
import { useMemo } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { FilterGroup } from '@/components/FilterGroup'
import { RichText } from '@/components/RichText'
import { RouteBadge } from '@/components/RouteBadge'
import { SectionBar } from '@/components/SectionBar'
import { TaskItem } from '@/components/TaskItem'
import { UnitPortrait } from '@/components/UnitPortrait'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { alignmentNames, RouteEmblem, type Alignment } from '@/components/RouteEmblem'
import { getUnit, rosterUnits, unitTaskGroups, type Chapter, type Unit } from '@/data'
import { unitProgress } from '@/lib/progress'
import { isUnitRecruited, useProgress } from '@/store/progress'

/** Each filter's values as the address writes them. The first is the default, and is left out. */
const statusFilters = ['all', 'missing', 'recruited'] as const
const routeFilters = ['all', 'law', 'neutral', 'chaos'] as const
type StatusFilter = (typeof statusFilters)[number]
type RouteFilter = (typeof routeFilters)[number]

/** A filter's value from the address, or its default for anything the page doesn't know. */
function oneOf<T extends string>(values: readonly T[], value: string | null): T {
  return values.find((v) => v === value) ?? values[0]
}

/**
 * What the page keeps with an open unit's entry in the history. `opened` says the page opened
 * the sheet, so closing it steps back to the grid; without it the sheet came from a link, and
 * there is nothing of the page's behind it to step back to. (The Loot page's drawer does the
 * same.)
 */
interface RosterState {
  opened?: boolean
}

const chapterTitles: Record<string, string> = {
  1: 'Chapter 1',
  2: 'Chapter 2',
  3: 'Chapter 3',
  4: 'Chapter 4',
  coda: 'CODA',
}
const chapterOrder: Chapter[] = [1, 2, 3, 4, 'coda']

const unitCardVariants = cva(
  'stone-card flex h-full w-full items-center gap-2.5 p-2 text-left outline-none hover:bg-stone-card-hi focus-visible:ring-3 focus-visible:ring-ring/50',
  { variants: { done: { true: 'bg-stone-sunk/70' } } },
)

const unitStatusVariants = cva(
  'mt-1 flex items-center gap-1 text-[0.6875rem] font-bold uppercase',
  { variants: { done: { true: 'text-ink', false: 'text-ink-muted' } } },
)

export function RosterPage() {
  const checked = useProgress((s) => s.checked)
  // The filters and the open unit live in the address (`/roster?status=missing&unit=ozma`), so
  // a refresh or a link brings them back, and Back closes the sheet instead of leaving the page.
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const history = (useLocation().state ?? {}) as RosterState
  const status = oneOf(statusFilters, params.get('status'))
  const route = oneOf(routeFilters, params.get('route'))
  const unitId = params.get('unit')
  const selected = rosterUnits.find((u) => u.id === unitId) ?? null
  const { recruited, total } = unitProgress(checked)

  function setFilter(key: 'status' | 'route', value: string) {
    const next = new URLSearchParams(params)
    if (value === 'all') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  function openUnit(id: string) {
    const next = new URLSearchParams(params)
    next.set('unit', id)
    navigate({ search: `?${next}` }, { state: { opened: true } satisfies RosterState })
  }

  function closeUnit() {
    if (history.opened) {
      navigate(-1)
      return
    }
    const next = new URLSearchParams(params)
    next.delete('unit')
    setParams(next, { replace: true })
  }

  const groups = useMemo(() => {
    const visible = rosterUnits.filter((u) => {
      const done = isUnitRecruited(checked, u.id)
      if (status === 'missing' && done) return false
      if (status === 'recruited' && !done) return false
      if (route !== 'all' && !u.routes.includes(route) && !u.routes.includes('any')) return false
      return true
    })
    return chapterOrder
      .map((c) => ({ chapter: c, units: visible.filter((u) => u.chapter === c) }))
      .filter((g) => g.units.length > 0)
  }, [checked, status, route])

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <p className="text-sm text-ink-muted">
          <span className="text-emboss text-2xl font-bold text-ink tabular-nums">{recruited}</span>{' '}
          of {total} units recruited
        </p>
        <div className="flex flex-wrap gap-2">
          <FilterGroup<StatusFilter>
            label="Status"
            value={status}
            onChange={(v) => setFilter('status', v)}
            options={[
              ['all', 'All'],
              ['missing', 'Missing'],
              ['recruited', 'Recruited'],
            ]}
          />
          <FilterGroup<RouteFilter>
            label="Route"
            value={route}
            onChange={(v) => setFilter('route', v)}
            options={[
              ['all', 'Any route'],
              ['law', 'Law'],
              ['neutral', 'Neutral'],
              ['chaos', 'Chaos'],
            ]}
            icon={(v) => isAlignment(v) && <RouteEmblem route={v} className="-ml-0.5 size-4" />}
          />
        </div>
      </div>

      {groups.length === 0 && (
        <p className="banner-card p-4 text-sm">
          {status === 'missing'
            ? 'Nobody missing here. Every unit matching this filter has joined.'
            : 'No units match these filters yet. Tick recruit tasks on the Route tab and they’ll show up here.'}
        </p>
      )}

      {groups.map((g) => (
        <section key={g.chapter} aria-label={chapterTitles[g.chapter]} className="space-y-2">
          <SectionBar as="h2">{chapterTitles[g.chapter]}</SectionBar>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
            {g.units.map((u) => {
              const done = isUnitRecruited(checked, u.id)
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => openUnit(u.id)}
                    className={unitCardVariants({ done })}
                  >
                    <UnitPortrait unit={u} size="md" muted={!done} />
                    <span className="min-w-0 flex-1">
                      <span className="text-emboss block font-heading text-[0.6875rem] leading-tight [overflow-wrap:anywhere] text-ink uppercase">
                        {u.name}
                      </span>
                      <span className="block truncate text-xs text-ink-muted">{u.className}</span>
                      <span className={unitStatusVariants({ done })}>
                        {done ? (
                          <CheckIcon className="size-3.5" aria-hidden />
                        ) : (
                          <CircleDashedIcon className="size-3.5" aria-hidden />
                        )}
                        {done ? 'Joined' : 'Not yet'}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      <UnitSheet unit={selected} onClose={closeUnit} />
    </div>
  )
}

function UnitSheet({ unit, onClose }: { unit: Unit | null; onClose: () => void }) {
  const checked = useProgress((s) => s.checked)
  return (
    <Sheet open={unit !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="gap-0 overflow-hidden bg-stone-page data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        {unit && (
          <SheetBody>
            <SheetHeader className="flex-row items-center gap-3 border-b">
              <UnitPortrait unit={unit} size="lg" muted={!isUnitRecruited(checked, unit.id)} />
              <div className="min-w-0">
                <SheetTitle className="text-emboss font-heading text-lg text-ink uppercase">
                  {unit.name}
                </SheetTitle>
                <SheetDescription className="font-heading text-[0.6875rem] tracking-wide text-ink-muted uppercase">
                  {unit.className}
                </SheetDescription>
                <div className="mt-1 flex flex-wrap gap-1">
                  {unit.routes.map((r) => (
                    <RouteBadge key={r} route={r} />
                  ))}
                </div>
              </div>
            </SheetHeader>
            <div className="space-y-4 p-4">
              <p className="text-pretty">{unit.summary}</p>
              {unit.note && (
                <p className="text-sm text-ink-muted">
                  <RichText text={unit.note} />
                </p>
              )}
              {unit.requires && (
                <p className="text-sm">
                  <span className="font-heading text-[0.6875rem] tracking-wide uppercase">
                    Requires:
                  </span>{' '}
                  {unit.requires.map((id) => getUnit(id).name).join(', ')}
                </p>
              )}
              {unitTaskGroups(unit.id).map(({ location, tasks }) => (
                <div key={tasks[0].id} className="space-y-1.5">
                  {location && (
                    <p className="text-xs font-bold tracking-wide text-ink-muted uppercase">
                      Step {location.step.number} · {location.section.title}
                    </p>
                  )}
                  <ul className="space-y-2">
                    {tasks.map((task) => (
                      <TaskItem key={task.id} task={task} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </SheetBody>
        )}
      </SheetContent>
    </Sheet>
  )
}

function isAlignment(v: string): v is Alignment {
  return v in alignmentNames
}
