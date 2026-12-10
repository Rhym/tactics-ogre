import {
  orbs,
  recruitTasksByUnit,
  sideQuestGroups,
  steps,
  tasksById,
  units,
  unitsById,
  unitTaskGroups,
  type Task,
} from '@/data'
import { artUrl } from '@/lib/art'

function allTaskRefs(): Task[] {
  return [
    ...steps.flatMap((s) => s.sections.flatMap((sec) => sec.tasks)),
    ...sideQuestGroups.flatMap((g) => g.tasks),
  ]
}

describe('units', () => {
  it('have unique ids', () => {
    const ids = units.map((u) => u.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('only require units that exist', () => {
    for (const u of units) {
      for (const req of u.requires ?? [])
        expect(unitsById, `${u.id} requires ${req}`).toHaveProperty(req)
    }
  })

  it('each have at least one recruit task', () => {
    const missing = units.filter((u) => recruitTasksByUnit[u.id].length === 0).map((u) => u.id)
    expect(missing).toEqual([])
  })

  it('list their lead-up steps before the recruit task they lead to', () => {
    // The steps the guide draws beside a unit: each must show in that unit's roster sheet.
    const leadUps: Record<string, string[]> = {
      cistina: ['law-ch1-cistina-alive'],
      ravness: [
        'law-ch2-ravness-balmamusa',
        'law-ch2-ravness-report',
        'law-ch2-reisan-way',
        'law-ch3-coritanae',
      ],
      arycelle: ['law-ch2-arycelle-alive'],
      cerya: ['neutral-cerya-alive'],
      ozma: ['law-ch4-rift'],
      azelstan: [
        'law-ch4-omish-report',
        'law-ch4-omish-1',
        'law-ch4-graveyard',
        'law-ch4-dread-pirate',
      ],
      cressida: ['chaos-balmamusa-dead', 'chaos-dievold', 'chaos-frame'],
      deneb: ['wicce-report', 'wicce-portal', 'wicce-relics', 'deneb-emporium'],
      iuria: ['iuria-report', 'iuria-secret'],
      warren: ['warren-report'],
      lancelot: ['lancelot-report'],
    }
    for (const [unitId, expected] of Object.entries(leadUps)) {
      const ids = unitTaskGroups(unitId).flatMap((g) => g.tasks.map((t) => t.id))
      expect(ids, unitId).toEqual(expect.arrayContaining(expected))
      const lastRecruit = ids.findLastIndex((id) => tasksById[id].kind === 'recruit')
      for (const id of expected) expect(ids.indexOf(id), id).toBeLessThan(lastRecruit)
    }
  })

  it('group their tasks by section without repeating a task', () => {
    for (const u of units) {
      const groups = unitTaskGroups(u.id)
      const ids = groups.flatMap((g) => g.tasks.map((t) => t.id))
      expect(new Set(ids).size, u.id).toBe(ids.length)
      for (const g of groups) expect(g.tasks.length, u.id).toBeGreaterThan(0)
    }
  })
})

describe('tasks', () => {
  it('reuse an id only for the very same task object', () => {
    const seen = new Map<string, Task>()
    for (const task of allTaskRefs()) {
      const prev = seen.get(task.id)
      if (prev) expect(prev, `duplicate task id "${task.id}"`).toBe(task)
      seen.set(task.id, task)
    }
  })

  it('reference only known units', () => {
    for (const task of allTaskRefs()) {
      for (const id of task.unitIds ?? [])
        expect(unitsById, `${task.id} → ${id}`).toHaveProperty(id)
    }
  })

  it('give every recruit task at least one unit', () => {
    for (const task of allTaskRefs().filter((t) => t.kind === 'recruit')) {
      expect(task.unitIds?.length, task.id).toBeGreaterThan(0)
    }
  })

  it('give every report task a report title', () => {
    for (const task of allTaskRefs().filter((t) => t.kind === 'report')) {
      expect(task.report, task.id).toBeTruthy()
    }
  })

  it('have balanced **bold** markup', () => {
    for (const task of allTaskRefs()) {
      expect((task.text.match(/\*\*/g) ?? []).length % 2, `${task.id} bold`).toBe(0)
    }
  })
})

describe('route', () => {
  it('has the 7 steps in order with unique section ids', () => {
    expect(steps.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7])
    const sectionIds = steps.flatMap((s) => s.sections.map((sec) => sec.id))
    expect(new Set(sectionIds).size).toBe(sectionIds.length)
  })

  it('links only to side-quest groups that exist', () => {
    const groupIds = new Set(sideQuestGroups.map((g) => g.id))
    const prose = [
      ...allTaskRefs().flatMap((t) => [t.text, t.tip ?? '']),
      ...units.map((u) => u.note ?? ''),
    ]
    const targets = prose.flatMap((p) => [...p.matchAll(/\]\(([^)]*)\)/g)].map((m) => m[1]))
    expect(targets).toContain('/side-quests#death-march')
    for (const target of targets) {
      expect(target.startsWith('/side-quests#'), target).toBe(true)
      expect(groupIds.has(target.slice('/side-quests#'.length)), target).toBe(true)
    }
  })

  it('has every side-quest task resolvable by id', () => {
    for (const g of sideQuestGroups) for (const t of g.tasks) expect(tasksById[t.id]).toBe(t)
  })

  it('tracks all 9 orbs', () => {
    expect(orbs).toHaveLength(9)
    for (const o of orbs) expect(tasksById).toHaveProperty(o.taskId)
  })
})

describe('portraits', () => {
  it('exist for every unit', () => {
    const files = Object.keys(import.meta.glob('/src/assets/portraits/*.avif'))
    const missing = units.filter((u) => !files.includes(`/src/assets/portraits/${u.id}.avif`))
    expect(missing.map((u) => u.id)).toEqual([])
  })
})

describe('sprites', () => {
  it('all have a file in src/assets/art', () => {
    const named = [
      ...allTaskRefs().flatMap((t) => Object.values(t.art ?? {}).flat()),
      ...orbs.map((o) => `dragon-${o.dragon}` as const),
    ]
    expect(named.length).toBeGreaterThan(0)
    for (const name of named) expect(artUrl(name), name).toBeTruthy()
  })
})
