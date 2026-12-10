import { steps } from './route'
import { sideQuestGroups } from './sideQuests'
import type { Section, Step, Task } from './types'
import { units } from './units'

export * from './types'
export { steps } from './route'
export { orbs, sideQuestGroups } from './sideQuests'
export { getUnit, units, unitsById } from './units'

/** Units the roster lists and counts: everyone except named generics. */
export const rosterUnits = units.filter((u) => !u.generic)

export interface TaskLocation {
  task: Task
  step: Step
  section: Section
}

/** Every task reachable from the route or side quests, keyed by id (shared tasks appear once). */
export const tasksById: Record<string, Task> = {}
/** Where each task first appears on the route (side-quest-only tasks are absent). */
export const taskLocations: Record<string, TaskLocation> = {}

for (const step of steps) {
  for (const section of step.sections) {
    for (const task of section.tasks) {
      tasksById[task.id] = task
      taskLocations[task.id] ??= { task, step, section }
    }
  }
}
for (const group of sideQuestGroups) {
  for (const task of group.tasks) tasksById[task.id] = task
}

/** `recruit` tasks per unit id, in route order. */
export const recruitTasksByUnit: Record<string, Task[]> = Object.fromEntries(
  units.map((u) => [u.id, [] as Task[]]),
)
for (const task of Object.values(tasksById)) {
  if (task.kind !== 'recruit') continue
  for (const id of task.unitIds ?? []) recruitTasksByUnit[id]?.push(task)
}

export const stepTaskIds: Record<string, string[]> = Object.fromEntries(
  steps.map((s) => [s.id, [...new Set(s.sections.flatMap((sec) => sec.tasks.map((t) => t.id)))]]),
)

/** Task ids that count toward route completion (optional tasks excluded). */
export const requiredTaskIds: string[] = [
  ...new Set(
    steps.flatMap((s) => s.sections.flatMap((sec) => sec.tasks.filter((t) => !t.optional))),
  ),
].map((t) => t.id)

/** The required task ids of each step, worked out once (progress bars read this on every tick). */
const required = new Set(requiredTaskIds)
export const requiredStepTaskIds: Record<string, string[]> = Object.fromEntries(
  Object.entries(stepTaskIds).map(([stepId, ids]) => [
    stepId,
    ids.filter((id) => required.has(id)),
  ]),
)
