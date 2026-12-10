/** Story route a unit or task belongs to. `any` = available on every route. */
export type Route = 'law' | 'chaos' | 'neutral' | 'any'

export type Chapter = 1 | 2 | 3 | 4 | 'coda'

export interface Unit {
  id: string
  name: string
  className: string
  chapter: Chapter
  /** Routes on which this unit can be recruited. */
  routes: Route[]
  /** Unit ids that must already be recruited. */
  requires?: string[]
  /** Short one-liner for roster cards. */
  summary: string
  /** Extra caveats (e.g. "Only if Donnalto dies"). */
  note?: string
  /** A named generic: shown on route tasks, but left off the roster and the unit count. */
  generic?: boolean
}

export type TaskKind =
  | 'recruit' // a unit joins
  | 'battle' // fight / visit a location
  | 'report' // read a Warren Report entry
  | 'keepAlive' // protect someone during a battle
  | 'choice' // story/dialogue decision
  | 'world' // World tarot jump
  | 'goal' // a milestone (anchor, marks, ending)
  | 'collect' // items / side-quest objectives

/**
 * A single checkable thing. `text` supports light markup:
 * `**bold**` for places & names, `_italic_` for asides.
 */
export interface Task {
  id: string
  kind: TaskKind
  text: string
  /** Units this task is about. For `recruit` tasks, checking it marks them recruited. */
  unitIds?: string[]
  /** Warren Report title for `report` tasks. */
  report?: string
  /** Exact dialogue answers to pick, in order. */
  say?: string[]
  /** Red "Must survive" warning text. `true` = default wording. */
  mustSurvive?: boolean | string
  /** Route-only badge shown on the task. */
  route?: Exclude<Route, 'any'>
  /** Prerequisite text shown as a callout (e.g. "Hobyrim Loyalty ≥ 50"). */
  prereq?: string
  /** Gold "Tip!" callout. */
  tip?: string
  /** Not required for 100%: alternates, nice-to-haves. */
  optional?: boolean
  /** Community-sourced or unconfirmed for Reborn — double-check in game. */
  verify?: string
  /** Time-sensitive / easy to miss. */
  missable?: boolean
}

export interface Section {
  id: string
  title: string
  route?: Route
  intro?: string
  tasks: Task[]
}

export interface Step {
  id: string
  number: number
  title: string
  summary: string
  sections: Section[]
}

export interface SideQuestGroup {
  id: string
  title: string
  description: string
  tasks: Task[]
}

export interface Orb {
  id: string
  orb: string
  /** Auctioning any one of these in Deneb's Emporium unlocks the orb. */
  monsters: string[]
  note?: string
  /** Task id that marks this orb as unlocked. */
  taskId: string
}
