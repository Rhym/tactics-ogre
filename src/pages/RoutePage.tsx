import { ArrowDownIcon, CheckCircle2Icon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { alignmentNames, RouteEmblem, type Alignment } from '@/components/RouteEmblem'
import { SectionBar } from '@/components/SectionBar'
import { TaskItem } from '@/components/TaskItem'
import { taskDomId } from '@/lib/dom'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { steps, type Step } from '@/data'
import { artUrl } from '@/lib/art'
import { currentStepId, nextTask, percent, stepProgress } from '@/lib/progress'
import { cn } from '@/lib/utils'
import { countChecked, useProgress } from '@/store/progress'

export function RoutePage() {
  const checked = useProgress((s) => s.checked)
  const [open, setOpen] = useState<string[]>(() => [currentStepId(useProgress.getState().checked)])
  const [highlight, setHighlight] = useState<string | null>(null)
  const highlightTimer = useRef<number | undefined>(undefined)
  const next = nextTask(checked)

  useEffect(() => () => window.clearTimeout(highlightTimer.current), [])

  function jumpToNext() {
    if (!next) return
    setOpen((o) => (o.includes(next.step.id) ? o : [...o, next.step.id]))
    // Wait for the accordion to open before scrolling.
    window.setTimeout(() => {
      document.getElementById(taskDomId(next.task.id))?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      })
      setHighlight(next.task.id)
      window.clearTimeout(highlightTimer.current)
      highlightTimer.current = window.setTimeout(() => setHighlight(null), 2200)
    }, 60)
  }

  return (
    <div className="space-y-5">
      <NextUp
        title={next ? `Step ${next.step.number} · ${next.section.title}` : null}
        onJump={jumpToNext}
      />

      <Accordion type="multiple" value={open} onValueChange={setOpen} className="gap-3">
        {steps.map((step) => {
          const { done, total } = stepProgress(checked, step.id)
          const complete = done === total
          return (
            <AccordionItem key={step.id} value={step.id} className="stone-card overflow-hidden">
              <AccordionTrigger className="items-center gap-3 rounded-none px-3 py-3 hover:no-underline **:data-[slot=accordion-trigger-icon]:text-ink-muted sm:px-4">
                <span
                  aria-hidden
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-md font-heading text-base',
                    complete
                      ? 'bg-gold text-slate'
                      : 'bg-slate text-slate-ink shadow-[inset_0_1px_0_oklch(1_0_0/0.08)]',
                  )}
                >
                  {complete ? <CheckCircle2Icon className="size-5" /> : step.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="sr-only">Step {step.number}: </span>
                  <span className="flex items-start gap-2">
                    <span className="text-emboss font-heading text-sm leading-tight text-ink uppercase sm:text-base">
                      {step.title}
                    </span>
                    <StepEmblems step={step} />
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug font-normal text-ink-muted">
                    {step.summary}
                  </span>
                  <span className="mt-2 flex items-center gap-2">
                    <Progress
                      value={percent(done, total)}
                      aria-label={`Step ${step.number} progress`}
                      className="h-1.5 max-w-48 bg-stone-line/60 *:data-[slot=progress-indicator]:bg-slate"
                    />
                    <span className="text-xs font-semibold text-ink-muted tabular-nums">
                      {done}/{total}
                    </span>
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="space-y-5 px-2 pt-1 pb-4 sm:px-4">
                {step.sections.map((section) => {
                  const ids = section.tasks.map((t) => t.id)
                  return (
                    <section key={section.id} aria-label={section.title} className="space-y-2">
                      <SectionBar
                        route={section.route}
                        aside={`${countChecked(checked, ids)}/${ids.length}`}
                      >
                        {section.title}
                      </SectionBar>
                      {section.intro && (
                        <p className="px-1 text-sm text-pretty text-ink-muted">{section.intro}</p>
                      )}
                      <ul className="space-y-2">
                        {section.tasks.map((task) => (
                          <TaskItem key={task.id} task={task} highlight={highlight === task.id} />
                        ))}
                      </ul>
                    </section>
                  )
                })}
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>

      <p className="px-1 pt-2 text-xs text-ink-muted">
        Recruitment info adapted from Mori’s <em>Tactics Ogre Reborn Recruitment Guide</em> (v1.1)
        plus community notes. Items marked “Unconfirmed” are worth double-checking in game.
      </p>
    </div>
  )
}

/** The alignments a step plays through, as the game's L / N / C emblems. */
function StepEmblems({ step }: { step: Step }) {
  const routes = [
    ...new Set(step.sections.map((s) => s.route).filter((r): r is Alignment => !!r && r !== 'any')),
  ]
  if (!routes.length) return null
  return (
    <span className="ml-auto flex shrink-0 gap-1 pt-px">
      {routes.map((r) => (
        <RouteEmblem
          key={r}
          route={r}
          label={`${alignmentNames[r]} route`}
          className="ring-slate/40"
        />
      ))}
    </span>
  )
}

function NextUp({ title, onJump }: { title: string | null; onJump: () => void }) {
  return (
    <div className="banner-card relative isolate overflow-hidden">
      <MapBackdrop />
      {title ? (
        <div className="flex items-center gap-3 p-3 sm:p-4 sm:py-5">
          <div className="min-w-0 flex-1">
            <p className="text-[0.6875rem] font-bold tracking-wide uppercase">Next up</p>
            <p className="truncate font-semibold [text-shadow:0_1px_2px_oklch(0.2_0.01_50/0.6)]">
              {title}
            </p>
          </div>
          <Button
            onClick={onJump}
            className="h-10 shrink-0 bg-gold font-semibold text-slate shadow-md hover:bg-gold/90"
          >
            <ArrowDownIcon aria-hidden />
            Jump to it
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 sm:py-5">
          <CheckCircle2Icon className="size-6 shrink-0 text-gold" aria-hidden />
          <p className="font-semibold">Every step is done. The whole roster is yours.</p>
        </div>
      )}
    </div>
  )
}

/** The Valerian Isles map, sunk into the banner (multiply only darkens, so text keeps its contrast). */
function MapBackdrop() {
  return (
    <img
      src={artUrl('world-map')}
      alt=""
      aria-hidden
      width={1200}
      height={672}
      decoding="async"
      className="pointer-events-none absolute inset-0 -z-10 size-full [mask-image:linear-gradient(to_right,oklch(0_0_0/0.35),black_55%)] object-cover object-[50%_42%] opacity-55 mix-blend-multiply"
    />
  )
}
