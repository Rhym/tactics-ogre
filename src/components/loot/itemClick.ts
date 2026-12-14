import type { MouseEvent } from 'react'

/**
 * The item a click on an item link asks for, or null. Item links are plain `<a data-item>`s
 * with one handler on their container, not a router `Link` each: a `Link` re-renders on every
 * change of address, and the tables hold some two thousand. A click with a modifier key, or
 * not with the main button, is left to the browser, so it opens a new tab as usual.
 */
export function clickedItem(e: MouseEvent): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
    return null
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[data-item]')
  if (!link?.dataset.item) return null
  e.preventDefault()
  return link.dataset.item
}
