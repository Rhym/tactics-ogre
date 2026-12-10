import { requiredTaskIds, steps, stepTaskIds, taskLocations, units } from '@/data'
import { countChecked, isUnitRecruited } from '@/store/progress'

type Checked = Record<string, true>

export const coreUnits = units.filter((u) => !u.optional)

export function unitProgress(checked: Checked) {
  const recruited = coreUnits.filter((u) => isUnitRecruited(checked, u.id)).length
  return { recruited, total: coreUnits.length }
}

export function stepProgress(checked: Checked, stepId: string) {
  const ids = stepTaskIds[stepId] ?? []
  const required = ids.filter((id) => requiredTaskIds.includes(id))
  return { done: countChecked(checked, required), total: required.length }
}

/** First unchecked, non-optional task in route order. */
export function nextTask(checked: Checked) {
  const id = requiredTaskIds.find((tid) => !checked[tid])
  return id ? taskLocations[id] : undefined
}

/** The step to open by default: the one holding the next task. */
export function currentStepId(checked: Checked): string {
  return nextTask(checked)?.step.id ?? steps.at(-1)!.id
}

export function percent(done: number, total: number) {
  return total === 0 ? 100 : Math.round((done / total) * 100)
}
