import { cva } from 'class-variance-authority'
import { CheckIcon } from 'lucide-react'
import { useLocation } from 'react-router'
import { Sprite } from '@/components/Sprite'
import { TaskItem } from '@/components/TaskItem'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { orbs, sideQuestGroups } from '@/data'
import { scrollIntoViewOnMount } from '@/lib/dom'
import { percent } from '@/lib/progress'
import { countChecked, useProgress } from '@/store/progress'

const orbCardVariants = cva(
  'stone-card flex h-full cursor-pointer items-start gap-3 p-3 transition-colors duration-150 hover:bg-stone-card-hi',
  { variants: { done: { true: 'bg-stone-sunk/70' } } },
)

/** An unlocked orb's dragon goes grey, like a recruited unit's portrait. */
const orbDragonVariants = cva('transition-[filter] duration-200', {
  variants: { done: { true: 'grayscale' } },
})

export function SideQuestsPage() {
  const checked = useProgress((s) => s.checked)
  // A link from the route names its group in the hash: that group starts open and in view.
  const linked = useLocation().hash.slice(1)

  return (
    <Accordion type="multiple" defaultValue={linked ? [linked] : undefined} className="gap-3">
      {sideQuestGroups.map((group) => {
        const ids = group.tasks.map((t) => t.id)
        const done = countChecked(checked, ids)
        return (
          <AccordionItem
            key={group.id}
            value={group.id}
            ref={group.id === linked ? scrollIntoViewOnMount : undefined}
            className="stone-card scroll-mt-3 overflow-hidden md:scroll-mt-32"
          >
            <AccordionTrigger className="items-center gap-3 rounded-none px-3 py-3 hover:no-underline **:data-[slot=accordion-trigger-icon]:text-ink-muted sm:px-4">
              <span className="min-w-0 flex-1">
                <span className="text-emboss block font-heading text-sm leading-tight text-ink uppercase sm:text-base">
                  {group.title}
                </span>
                <span className="mt-0.5 block text-sm leading-snug font-normal text-pretty text-ink-muted">
                  {group.description}
                </span>
                <span className="mt-2 flex items-center gap-2">
                  <Progress
                    value={percent(done, ids.length)}
                    aria-label={`${group.title} progress`}
                    className="h-1.5 max-w-48 bg-stone-line/60 *:data-[slot=progress-indicator]:bg-slate"
                  />
                  <span className="text-xs font-semibold text-ink-muted tabular-nums">
                    {done}/{ids.length}
                  </span>
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="px-2 pt-1 pb-4 sm:px-4">
              {group.id === 'orbs' ? (
                <OrbGrid />
              ) : (
                <ul className="space-y-2">
                  {group.tasks.map((task) => (
                    <TaskItem key={task.id} task={task} />
                  ))}
                </ul>
              )}
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}

function OrbGrid() {
  const checked = useProgress((s) => s.checked)
  const setChecked = useProgress((s) => s.setChecked)
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-2">
      {orbs.map((o) => {
        const done = Boolean(checked[o.taskId])
        const id = `cb-${o.taskId}`
        return (
          <li key={o.id}>
            <label htmlFor={id} className={orbCardVariants({ done })}>
              <Sprite name={`dragon-${o.dragon}`} className={orbDragonVariants({ done })} />
              <span className="min-w-0 flex-1">
                <span className="text-emboss block font-heading text-xs text-ink uppercase">
                  {o.orb}
                </span>
                <span className="mt-1 block text-sm text-ink">
                  {o.monsters.map((m, i) => (
                    <span key={m}>
                      {i > 0 && <span className="text-ink-muted"> or </span>}
                      <span className="font-semibold">{m}</span>
                    </span>
                  ))}
                </span>
                {o.note && <span className="mt-1 block text-xs text-ink-muted">{o.note}</span>}
                {done && (
                  <span className="mt-1 flex items-center gap-1 text-[0.6875rem] font-bold text-ink uppercase">
                    <CheckIcon className="size-3" aria-hidden /> Unlocked
                  </span>
                )}
              </span>
              <Checkbox
                id={id}
                checked={done}
                onCheckedChange={(v) => setChecked(o.taskId, v === true)}
                className="size-5 rounded-md border-2 border-ink-muted/70 bg-stone-card-hi"
              />
            </label>
          </li>
        )
      })}
    </ul>
  )
}
