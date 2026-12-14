/** DOM id of the element that scrolls the page on phones (see AppShell). */
export const APP_SCROLL_ID = 'app-scroll'

/** Jumps the page to the top. Desktop scrolls the window; phones scroll the shell's <main>. */
export function scrollAppToTop() {
  window.scrollTo({ top: 0 })
  const scroller = document.getElementById(APP_SCROLL_ID)
  if (scroller) scroller.scrollTop = 0
}

/** How far down the page is scrolled, whichever of the window or the shell's <main> scrolls. */
export const appScrollTop = () =>
  Math.max(window.scrollY, document.getElementById(APP_SCROLL_ID)?.scrollTop ?? 0)

/**
 * Calls back on any scroll in the page, for `useSyncExternalStore`. Scroll events don't bubble,
 * so it listens on the way down instead, which catches the window and <main> alike.
 */
export function subscribeToScroll(callback: () => void) {
  document.addEventListener('scroll', callback, { capture: true, passive: true })
  return () => document.removeEventListener('scroll', callback, { capture: true })
}

/**
 * A ref callback that brings its element into view as it mounts: where a link into a page lands.
 * Keep passing this same function, as a new one each render would scroll again every time.
 */
export function scrollIntoViewOnMount(el: HTMLElement | null) {
  el?.scrollIntoView({ block: 'start' })
}

/** DOM id for a task row, used for "Jump to it" scrolling. */
export function taskDomId(taskId: string) {
  return `task-${taskId}`
}
