import { CheckIcon } from 'lucide-react'
import { SectionBar } from '@/components/SectionBar'
import { TaskItem } from '@/components/TaskItem'
import { Checkbox } from '@/components/ui/checkbox'
import { orbs, sideQuestGroups } from '@/data'
import { cn } from '@/lib/utils'
import { countChecked, useProgress } from '@/store/progress'

export function SideQuestsPage() {
  const checked = useProgress((s) => s.checked)

  return (
    <div className="space-y-6">
      {sideQuestGroups.map((group) => {
        const ids = group.tasks.map((t) => t.id)
        return (
          <section key={group.id} aria-label={group.title} className="space-y-2">
            <SectionBar as="h2" aside={`${countChecked(checked, ids)}/${ids.length}`}>
              {group.title}
            </SectionBar>
            <p className="px-1 text-sm text-pretty text-ink-muted">{group.description}</p>
            {group.id === 'orbs' ? (
              <OrbGrid />
            ) : (
              <ul className="space-y-2">
                {group.tasks.map((task) => (
                  <TaskItem key={task.id} task={task} />
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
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
            <label
              htmlFor={id}
              className={cn(
                'stone-card flex h-full cursor-pointer items-start gap-3 p-3 transition-colors duration-150 hover:bg-stone-card-hi',
                done && 'bg-stone-sunk/70',
              )}
            >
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
