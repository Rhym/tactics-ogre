import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { recruitTasksByUnit } from '@/data'

export const STORAGE_KEY = 'to-reborn-tracker:progress'
export const STORE_VERSION = 1

export interface ProgressData {
  /** Checked task ids. A record (not a Set) so it serialises cleanly. */
  checked: Record<string, true>
}

/**
 * The stored `checked` map, or undefined where what is stored isn't one. Storage can hold
 * anything (an old build's shape, a hand edit), and a `checked` that isn't an object would
 * throw on the first render that reads it.
 */
function storedChecked(persisted: unknown): ProgressData['checked'] | undefined {
  const checked = (persisted as Partial<ProgressData> | null | undefined)?.checked
  if (typeof checked !== 'object' || checked === null || Array.isArray(checked)) return undefined
  return checked
}

let askedToKeep = false

/**
 * Asks the browser, once a visit, to keep this site's storage rather than clear it when the
 * device runs short. It is asked on a tick, since Firefox only shows its permission prompt
 * during a tap. Chrome decides by itself and shows nothing.
 */
function keepStorage() {
  if (askedToKeep) return
  askedToKeep = true
  void navigator.storage?.persist?.().catch(() => {})
}

interface ProgressState extends ProgressData {
  toggle: (taskId: string) => void
  setChecked: (taskId: string, value: boolean) => void
  replace: (checkedIds: string[]) => void
  reset: () => void
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      checked: {},
      toggle: (taskId) => {
        keepStorage()
        set((s) => {
          const checked = { ...s.checked }
          if (checked[taskId]) delete checked[taskId]
          else checked[taskId] = true
          return { checked }
        })
      },
      setChecked: (taskId, value) => {
        keepStorage()
        set((s) => {
          const checked = { ...s.checked }
          if (value) checked[taskId] = true
          else delete checked[taskId]
          return { checked }
        })
      },
      replace: (checkedIds) =>
        set({ checked: Object.fromEntries(checkedIds.map((id) => [id, true as const])) }),
      reset: () => set({ checked: {} }),
    }),
    {
      name: STORAGE_KEY,
      version: STORE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s): ProgressData => ({ checked: s.checked }),
      // Bump STORE_VERSION and map renamed task ids here when the data changes.
      migrate: (persisted) => persisted as ProgressData,
      merge: (persisted, current) => ({
        ...current,
        checked: storedChecked(persisted) ?? current.checked,
      }),
    },
  ),
)

/*
 * Another tab (or the installed app's other window) ticking a task writes to the same storage.
 * Without this, a tab that was open all along would write its own older map over those ticks
 * the next time something is ticked in it. The event only fires in the tabs that didn't write.
 */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) void useProgress.persist.rehydrate()
  })
}

export const useIsChecked = (taskId: string) => useProgress((s) => Boolean(s.checked[taskId]))

export function countChecked(checked: ProgressData['checked'], ids: readonly string[]): number {
  let n = 0
  for (const id of ids) if (checked[id]) n++
  return n
}

export function isUnitRecruited(checked: ProgressData['checked'], unitId: string): boolean {
  return (recruitTasksByUnit[unitId] ?? []).some((t) => checked[t.id])
}
