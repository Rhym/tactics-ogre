import { cva } from 'class-variance-authority'
import { CheckIcon, CircleDashedIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { RichText } from '@/components/RichText'
import { RouteBadge } from '@/components/RouteBadge'
import { SectionBar } from '@/components/SectionBar'
import { TaskItem } from '@/components/TaskItem'
import { UnitPortrait } from '@/components/UnitPortrait'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { alignmentNames, RouteEmblem, type Alignment } from '@/components/RouteEmblem'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  getUnit,
  recruitTasksByUnit,
  rosterUnits,
  taskLocations,
  type Chapter,
  type Unit,
} from '@/data'
import { unitProgress } from '@/lib/progress'
import { isUnitRecruited, useProgress } from '@/store/progress'

type StatusFilter = 'all' | 'missing' | 'recruited'
type RouteFilter = 'all' | 'law' | 'neutral' | 'chaos'

const chapterTitles: Record<string, string> = {
  1: 'Chapter 1',
  2: 'Chapter 2',
  3: 'Chapter 3',
  4: 'Chapter 4',
  coda: 'CODA',
}
const chapterOrder: Chapter[] = [1, 2, 3, 4, 'coda']

const unitCardVariants = cva(
  'stone-card flex h-full w-full items-center gap-2.5 p-2 text-left transition-colors duration-150 outline-none hover:bg-stone-card-hi focus-visible:ring-3 focus-visible:ring-ring/50',
  { variants: { done: { true: 'bg-stone-sunk/70' } } },
)

const unitStatusVariants = cva(
  'mt-1 flex items-center gap-1 text-[0.6875rem] font-bold uppercase',
  { variants: { done: { true: 'text-ink', false: 'text-ink-muted' } } },
)

export function RosterPage() {
  const checked = useProgress((s) => s.checked)
  const [status, setStatus] = useState<StatusFilter>('all')
  const [route, setRoute] = useState<RouteFilter>('all')
  const [selected, setSelected] = useState<Unit | null>(null)
  const { recruited, total } = unitProgress(checked)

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
          <FilterGroup
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              ['all', 'All'],
              ['missing', 'Missing'],
              ['recruited', 'Recruited'],
            ]}
          />
          <FilterGroup
            label="Route"
            value={route}
            onChange={setRoute}
            options={[
              ['all', 'Any route'],
              ['law', 'Law'],
              ['neutral', 'Neutral'],
              ['chaos', 'Chaos'],
            ]}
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
                    onClick={() => setSelected(u)}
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

      <UnitSheet unit={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function FilterGroup<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: [T, string][]
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      variant="outline"
      className="flex-wrap"
    >
      {options.map(([v, text]) => (
        <ToggleGroupItem
          key={v}
          value={v}
          className="h-9 px-3 text-sm data-[state=on]:border-slate data-[state=on]:bg-slate data-[state=on]:text-slate-ink"
        >
          {isAlignment(v) && <RouteEmblem route={v} className="-ml-0.5 size-4" />}
          {text}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function UnitSheet({ unit, onClose }: { unit: Unit | null; onClose: () => void }) {
  const checked = useProgress((s) => s.checked)
  return (
    <Sheet open={unit !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="gap-0 overflow-y-auto bg-stone-page data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        {unit && (
          <>
            <SheetHeader className="flex-row items-center gap-3 border-b pr-12">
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
              {recruitTasksByUnit[unit.id].map((task) => {
                const loc = taskLocations[task.id]
                return (
                  <div key={task.id} className="space-y-1.5">
                    {loc && (
                      <p className="text-xs font-bold tracking-wide text-ink-muted uppercase">
                        Step {loc.step.number} · {loc.section.title}
                      </p>
                    )}
                    <ul>
                      <TaskItem task={task} />
                    </ul>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function isAlignment(v: string): v is Alignment {
  return v in alignmentNames
}
