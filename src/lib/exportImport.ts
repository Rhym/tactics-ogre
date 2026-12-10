import * as z from 'zod/mini'
import { tasksById } from '@/data'
import { STORE_VERSION } from '@/store/progress'

const APP_ID = 'to-reborn-tracker'

export const backupSchema = z.object({
  app: z.literal(APP_ID),
  version: z.number().check(z.int(), z.positive()),
  exportedAt: z.string(),
  checked: z.array(z.string()),
})

export type Backup = z.infer<typeof backupSchema>

export function createBackup(checked: Record<string, true>, now = new Date()): Backup {
  return {
    app: APP_ID,
    version: STORE_VERSION,
    exportedAt: now.toISOString(),
    checked: Object.keys(checked).sort(),
  }
}

export function downloadBackup(backup: Backup) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `tactics-ogre-progress-${backup.exportedAt.slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export interface ParsedBackup {
  checked: string[]
  /** Ids in the file that this version of the app doesn't know about. */
  unknown: string[]
}

export function parseBackup(text: string): ParsedBackup {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('That file isn’t valid JSON.')
  }
  const result = backupSchema.safeParse(json)
  if (!result.success) throw new Error('That file isn’t a Tactics Ogre tracker backup.')
  if (result.data.version > STORE_VERSION) {
    throw new Error('That backup is from a newer version of the app. Update the app first.')
  }
  const known = result.data.checked.filter((id) => id in tasksById)
  const unknown = result.data.checked.filter((id) => !(id in tasksById))
  return { checked: known, unknown }
}
