/** DOM id of the element that scrolls the page on phones (see AppShell). */
export const APP_SCROLL_ID = 'app-scroll'

/** Scrolls the page to the top. Desktop scrolls the window; phones scroll the shell's <main>. */
export function scrollAppToTop() {
  window.scrollTo({ top: 0 })
  const scroller = document.getElementById(APP_SCROLL_ID)
  if (scroller) scroller.scrollTop = 0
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
