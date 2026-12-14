import { cva } from 'class-variance-authority'
import { ArrowUpIcon } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { appScrollTop, prefersReducedMotion, scrollAppToTop, subscribeToScroll } from '@/lib/dom'

/** How far down the page has to be before the button shows: about a phone screen. */
const SHOW_AFTER = 600

/**
 * Bottom right, clear of the phone's nav bar. It fades and rises in once the page is scrolled,
 * and stays in place, untabbable and unclickable, while it's hidden, so nothing shifts.
 */
const backToTopVariants = cva(
  'fixed right-3 bottom-[calc(4rem+0.75rem)] z-20 grid size-11 place-items-center rounded-full border border-slate-ink/15 bg-slate bg-(image:--stone-tex-dark) text-slate-ink shadow-[0_2px_8px_oklch(0_0_0/0.35)] transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] outline-none hover:brightness-110 focus-visible:ring-3 focus-visible:ring-ring/50 active:brightness-95 md:right-6 md:bottom-6',
  {
    variants: {
      shown: {
        true: 'translate-y-0 opacity-100',
        false: 'pointer-events-none translate-y-2 opacity-0',
      },
    },
  },
)

/** A button back to the top of a long page, shown once the page has been scrolled. */
export function BackToTop() {
  const shown = useSyncExternalStore(
    subscribeToScroll,
    () => appScrollTop() > SHOW_AFTER,
    () => false,
  )
  return (
    <button
      type="button"
      aria-label="Back to top"
      title="Back to top"
      inert={!shown}
      onClick={() => scrollAppToTop(prefersReducedMotion() ? 'auto' : 'smooth')}
      className={backToTopVariants({ shown })}
    >
      <ArrowUpIcon className="size-5" aria-hidden />
    </button>
  )
}
