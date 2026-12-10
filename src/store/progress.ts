import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { recruitTasksByUnit } from '@/data'

export const STORAGE_KEY = 'to-reborn-tracker:progress'
export const STORE_VERSION = 1

export interface ProgressData {
  /** Checked task ids. A record (not a Set) so it serialises cleanly. */
  checked: Record<string, true>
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
      toggle: (taskId) =>
        set((s) => {
          const checked = { ...s.checked }
          if (checked[taskId]) delete checked[taskId]
          else checked[taskId] = true
          return { checked }
        }),
      setChecked: (taskId, value) =>
        set((s) => {
          const checked = { ...s.checked }
          if (value) checked[taskId] = true
          else delete checked[taskId]
          return { checked }
        }),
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
    },
  ),
)

export const useIsChecked = (taskId: string) => useProgress((s) => Boolean(s.checked[taskId]))

export function countChecked(checked: ProgressData['checked'], ids: readonly string[]): number {
  let n = 0
  for (const id of ids) if (checked[id]) n++
  return n
}

export function isUnitRecruited(checked: ProgressData['checked'], unitId: string): boolean {
  return (recruitTasksByUnit[unitId] ?? []).some((t) => checked[t.id])
}
