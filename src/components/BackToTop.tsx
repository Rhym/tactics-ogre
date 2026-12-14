import { ArrowUpIcon } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { floatButtonVariants } from '@/components/floatButton'
import { appScrollTop, prefersReducedMotion, scrollAppToTop, subscribeToScroll } from '@/lib/dom'

/** How far down the page has to be before the button shows: about a phone screen. */
const SHOW_AFTER = 600

/**
 * A button back to the top of a long page, bottom right. It fades and rises in once the page is
 * scrolled, and stays in place, untabbable and unclickable, while it's hidden, so nothing shifts.
 */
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
      className={floatButtonVariants({ anchor: 'page', shown })}
    >
      <ArrowUpIcon className="size-5" aria-hidden />
    </button>
  )
}
