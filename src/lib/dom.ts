/** DOM id of the element that scrolls the page on phones (see AppShell). */
export const APP_SCROLL_ID = 'app-scroll'

/** DOM id for a task row, used for "Jump to it" scrolling. */
export function taskDomId(taskId: string) {
  return `task-${taskId}`
}
