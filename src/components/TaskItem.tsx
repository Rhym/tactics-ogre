import {
  CircleAlertIcon,
  FlagIcon,
  GemIcon,
  GlobeIcon,
  HeartPulseIcon,
  LightbulbIcon,
  ScrollTextIcon,
  SplitIcon,
  SwordsIcon,
  TriangleAlertIcon,
  UserPlusIcon,
  type LucideIcon,
} from 'lucide-react'
import { memo, type ReactNode } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { getUnit, type Task, type TaskKind } from '@/data'
import { taskDomId } from '@/lib/dom'
import { cn } from '@/lib/utils'
import { useIsChecked, useProgress } from '@/store/progress'
import { RichText } from './RichText'
import { RouteBadge } from './RouteBadge'
import { UnitPortrait } from './UnitPortrait'

const kindMeta: Record<TaskKind, { icon: LucideIcon; label: string }> = {
  recruit: { icon: UserPlusIcon, label: 'Recruit' },
  battle: { icon: SwordsIcon, label: 'Battle' },
  report: { icon: ScrollTextIcon, label: 'Warren Report' },
  keepAlive: { icon: HeartPulseIcon, label: 'Keep alive' },
  choice: { icon: SplitIcon, label: 'Story choice' },
  world: { icon: GlobeIcon, label: 'World jump' },
  goal: { icon: FlagIcon, label: 'Milestone' },
  collect: { icon: GemIcon, label: 'Collect' },
}

/** Memoised: pages re-render on every tick, but a card only needs to when its own state changes. */
export const TaskItem = memo(function TaskItem({
  task,
  highlight = false,
}: {
  task: Task
  highlight?: boolean
}) {
  const checked = useIsChecked(task.id)
  const setChecked = useProgress((s) => s.setChecked)
  const checkboxId = `cb-${task.id}`
  const isRecruit = task.kind === 'recruit'

  const checkbox = (
    <Checkbox
      id={checkboxId}
      checked={checked}
      onCheckedChange={(v) => setChecked(task.id, v === true)}
      aria-describedby={`${checkboxId}-text`}
      className={cn(
        'size-6 rounded-md border-2 [&_svg]:size-4',
        isRecruit
          ? 'border-ink-muted/70 bg-stone-card-hi'
          : task.kind === 'world'
            ? 'border-slate-ink/70 data-checked:border-gold data-checked:bg-gold data-checked:text-slate'
            : 'border-banner-ink/80 data-checked:border-gold data-checked:bg-gold data-checked:text-slate',
      )}
    />
  )

  return (
    <li
      id={taskDomId(task.id)}
      className={cn(
        'scroll-mt-3 transition-[box-shadow] duration-200 ease-(--ease-out-quart) md:scroll-mt-32',
        highlight && 'rounded-lg ring-2 ring-gold ring-offset-2 ring-offset-transparent',
      )}
    >
      {isRecruit ? (
        <RecruitCard task={task} checked={checked} checkbox={checkbox} labelFor={checkboxId} />
      ) : (
        <NoteCard task={task} checked={checked} checkbox={checkbox} labelFor={checkboxId} />
      )}
    </li>
  )
})

interface CardProps {
  task: Task
  checked: boolean
  checkbox: ReactNode
  labelFor: string
}

function RecruitCard({ task, checked, checkbox, labelFor }: CardProps) {
  const units = (task.unitIds ?? []).map(getUnit)
  const names = joinNames(units.map((u) => u.name))
  const classes = joinNames([...new Set(units.map((u) => u.className))])

  const multi = units.length > 1

  // Phones: portraits + name form a header row and the instructions run full width below.
  // Wider screens: the guide's layout — portraits in a left column beside everything.
  return (
    <article
      className={cn(
        'stone-card grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 p-3 transition-colors duration-200 sm:gap-x-4 sm:p-4',
        checked && 'bg-stone-sunk/70',
      )}
    >
      <div className="flex shrink-0 items-end gap-1 self-start sm:row-span-2 sm:gap-1.5">
        {units.map((u) => (
          <UnitPortrait
            key={u.id}
            unit={u}
            size="lg"
            className={multi ? 'max-sm:w-12' : 'max-sm:w-14'}
          />
        ))}
      </div>

      <div className="min-w-0 self-center sm:self-start">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h4 className="text-emboss font-heading text-[0.9375rem] leading-tight text-ink uppercase sm:text-lg">
            <label htmlFor={labelFor} className="cursor-pointer">
              {names}
            </label>
          </h4>
          <RouteBadge route={task.route} />
          {task.optional && <OptionalPill />}
        </div>
        <p className="mt-0.5 font-heading text-[0.6875rem] tracking-wide text-ink-muted uppercase">
          {classes}
        </p>
      </div>

      {/* "Joined" hangs below the checkbox, out of flow, so the column never changes width. */}
      <div className="relative self-start pt-0.5">
        {checkbox}
        {checked && (
          <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 text-[0.625rem] font-bold tracking-wide text-ink-muted uppercase">
            Joined
          </span>
        )}
      </div>

      <div className="col-span-3 sm:col-span-2 sm:col-start-2">
        <hr className="my-2.5 border-stone-line" />
        <TaskBody task={task} textId={`${labelFor}-text`} tone="stone" />
      </div>
    </article>
  )
}

function NoteCard({ task, checked, checkbox, labelFor }: CardProps) {
  const { icon: Icon, label } = kindMeta[task.kind]
  const isWorld = task.kind === 'world'

  return (
    <article
      className={cn(
        'relative flex gap-3 p-3 transition-colors duration-200 sm:px-4',
        isWorld
          ? 'rounded-lg bg-slate text-slate-ink shadow-[inset_0_1px_0_oklch(1_0_0/0.08)]'
          : 'banner-card',
        checked && (isWorld ? 'bg-[oklch(0.29_0.008_48)]' : 'bg-[oklch(0.45_0.014_55)]'),
      )}
    >
      <span
        aria-hidden
        className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gold text-slate shadow-[inset_0_-1px_0_oklch(0_0_0/0.25),0_0_0_1px_oklch(0.3_0.05_70/0.6)]"
      >
        <Icon className="size-3.5" strokeWidth={2.5} />
      </span>
      <div className="min-w-0 flex-1">
        <label htmlFor={labelFor} className="block cursor-pointer">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[0.6875rem] font-bold tracking-wide uppercase">{label}</span>
            <RouteBadge route={task.route} />
            {task.optional && <OptionalPill dark />}
            {task.missable && (
              <span className="rounded-sm bg-gold px-1.5 py-0.5 text-[0.625rem] leading-none font-bold tracking-wide text-slate uppercase">
                Time-sensitive
              </span>
            )}
          </span>
          {task.report && (
            <span className="mt-0.5 block font-semibold italic">“{task.report}”</span>
          )}
        </label>
        <TaskBody task={task} textId={`${labelFor}-text`} tone={isWorld ? 'slate' : 'banner'} />
      </div>
      <div className="pt-0.5">{checkbox}</div>
    </article>
  )
}

function TaskBody({
  task,
  textId,
  tone,
}: {
  task: Task
  textId: string
  tone: 'stone' | 'banner' | 'slate'
}) {
  const onStone = tone === 'stone'
  return (
    <div className="space-y-2 text-[0.9375rem] leading-snug">
      {task.prereq && (
        <p
          className={cn(
            'flex items-start gap-1.5 text-sm',
            onStone ? 'text-ink' : 'text-banner-ink',
          )}
        >
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <span className="font-heading text-[0.6875rem] tracking-wide uppercase">
              Prerequisites:
            </span>{' '}
            {task.prereq}
          </span>
        </p>
      )}

      {task.report && onStone && (
        <p className="text-sm text-ink">
          <ScrollTextIcon className="mr-1 inline size-4 align-[-3px]" aria-hidden />
          Warren Report <span className="font-semibold italic">“{task.report}”</span>
        </p>
      )}

      <p id={textId} className="text-pretty">
        <RichText text={task.text} />
      </p>

      {task.say && task.say.length > 0 && (
        <ul className="flex flex-col gap-1.5" aria-label="Answer with">
          {task.say.map((line) => (
            <li
              key={line}
              className={cn(
                'w-fit max-w-full rounded-md px-2.5 py-1 text-sm italic',
                onStone
                  ? 'bg-slate text-slate-ink'
                  : 'bg-[oklch(0.2_0.01_50/0.35)] text-current shadow-[inset_0_0_0_1px_oklch(1_0_0/0.12)]',
              )}
            >
              {line.includes('“') ? line : `“${line}”`}
            </li>
          ))}
        </ul>
      )}

      {task.mustSurvive && (
        <p
          className={cn(
            'flex items-center gap-1.5 text-sm font-bold',
            onStone ? 'text-blood' : 'text-banner-ink',
          )}
        >
          <TriangleAlertIcon
            className={cn('size-4 shrink-0', !onStone && 'text-[oklch(0.82_0.13_35)]')}
            aria-hidden
          />
          {task.mustSurvive === true ? 'Must survive battle.' : task.mustSurvive}
        </p>
      )}

      {task.tip && (
        <div
          className={cn(
            'flex gap-2 rounded-md p-2.5 text-sm',
            onStone
              ? 'bg-banner text-banner-ink'
              : 'bg-[oklch(0.2_0.01_50/0.3)] shadow-[inset_0_0_0_1px_oklch(1_0_0/0.1)]',
          )}
        >
          <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
          <p>
            <span className="mr-1 font-heading text-[0.6875rem] tracking-wide uppercase">Tip!</span>
            <RichText text={task.tip} />
          </p>
        </div>
      )}

      {task.verify && (
        <p className={cn('flex items-start gap-1.5 text-xs', onStone && 'text-ink-muted')}>
          <CircleAlertIcon className="mt-px size-3.5 shrink-0" aria-hidden />
          <span>
            <span className="font-semibold">Unconfirmed:</span> {task.verify}
          </span>
        </p>
      )}
    </div>
  )
}

function OptionalPill({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={cn(
        'rounded-sm px-1.5 py-0.5 text-[0.625rem] leading-none font-bold tracking-wide uppercase',
        dark
          ? 'shadow-[inset_0_0_0_1px_oklch(1_0_0/0.45)]'
          : 'text-ink-muted shadow-[inset_0_0_0_1px_var(--ink-muted)]',
      )}
    >
      Optional
    </span>
  )
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  if (names.length === 2) return `${names[0]} & ${names[1]}`
  return `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`
}
