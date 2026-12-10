import { ListChecksIcon, SparklesIcon, UsersIcon, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { Progress } from '@/components/ui/progress'
import { artUrl } from '@/lib/art'
import { APP_SCROLL_ID } from '@/lib/dom'
import { coreUnits, percent, unitProgress } from '@/lib/progress'
import { cn } from '@/lib/utils'
import { useProgress } from '@/store/progress'
import { SettingsMenu } from './SettingsMenu'

const nav: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Route', icon: ListChecksIcon },
  { to: '/roster', label: 'Roster', icon: UsersIcon },
  { to: '/side-quests', label: 'Side quests', icon: SparklesIcon },
]

export function AppShell({ children }: { children: ReactNode }) {
  // Select the number, not the whole map, so the shell only re-renders when it changes.
  const recruited = useProgress((s) => unitProgress(s.checked).recruited)
  const total = coreUnits.length

  // Phones: a fixed-height column where only <main> scrolls. The document itself never
  // scrolls, so the browser's address bar doesn't collapse and the bottom nav can't move.
  // Desktop (md+): a normal scrolling page with a sticky header.
  return (
    <div className="flex h-dvh flex-col overflow-hidden md:block md:h-auto md:overflow-visible md:pb-10">
      <header className="relative z-20 shrink-0 bg-slate bg-(image:--stone-tex-dark) text-slate-ink shadow-[0_1px_0_oklch(1_0_0/0.06),0_2px_6px_oklch(0_0_0/0.25)] md:sticky md:top-0">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <h1 className="min-w-0 flex-1">
            <img
              src={artUrl('logo')}
              alt="Tactics Ogre"
              width={455}
              height={105}
              className="h-7 w-auto drop-shadow-[0_1px_1px_oklch(0_0_0/0.6)] sm:h-9"
            />
            <span className="mt-0.5 block font-heading text-[0.625rem] leading-tight tracking-wide uppercase [text-shadow:0_1px_0_oklch(0_0_0/0.55)] sm:text-[0.6875rem]">
              <span className="sr-only">: </span>
              <span className="max-sm:sr-only">Reborn · </span>Recruitment tracker
            </span>
          </h1>

          <div className="w-16 shrink-0 text-right sm:w-36" aria-live="polite">
            <p className="text-xs font-semibold tabular-nums">
              {recruited}/{total}
              <span className="max-sm:sr-only"> units</span>
            </p>
            <Progress
              value={percent(recruited, total)}
              aria-label="Units recruited"
              className="mt-1 h-1.5 bg-slate-ink/15 *:data-[slot=progress-indicator]:bg-gold"
            />
          </div>
          <SettingsMenu />
        </div>

        <nav aria-label="Main" className="mx-auto hidden max-w-3xl gap-1 px-3 pb-2 md:flex">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors duration-150',
                  isActive ? 'bg-slate-ink text-slate' : 'opacity-85 hover:bg-slate-ink/10',
                )
              }
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main id={APP_SCROLL_ID} className="min-h-0 flex-1 overflow-y-auto md:overflow-visible">
        <div className="mx-auto max-w-3xl px-3 py-5 sm:px-4">{children}</div>
      </main>

      <nav
        aria-label="Main"
        className="relative z-20 grid shrink-0 grid-cols-3 bg-slate bg-(image:--stone-tex-dark) pb-[env(safe-area-inset-bottom)] text-slate-ink shadow-[0_-2px_6px_oklch(0_0_0/0.2)] md:hidden"
      >
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              cn(
                'relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-opacity duration-150',
                isActive
                  ? 'opacity-100 after:absolute after:inset-x-6 after:top-0 after:h-0.5 after:rounded-full after:bg-gold'
                  : 'opacity-70',
              )
            }
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
