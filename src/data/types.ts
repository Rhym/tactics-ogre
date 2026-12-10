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
  /** Extra caveats (e.g. "Only if Donnalto dies"). Supports the same markup as task text. */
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
 * A single checkable thing. `text` and `tip` support light markup:
 * `**bold**` for places & names, `_italic_` for asides, `[label](/side-quests#group-id)` to link
 * to a side-quest group.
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
  /** Battle sprites standing beside a part of the task, as in the guide. */
  art?: TaskArt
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
  /** Flavour art shown beside the intro: the guide's row of dragons. */
  art?: 'dragons'
  tasks: Task[]
}

/** The dragon sprites in src/assets/art, in the order the guide lines them up. */
export const dragonNames = [
  'gold',
  'green',
  'purple',
  'blue',
  'red',
  'pale',
  'white',
  'grey',
  'hydra',
] as const
export type DragonName = (typeof dragonNames)[number]

/** The people with a battle sprite in src/assets/art: the ones the guide marks with one. */
export type PersonName =
  | 'canopus'
  | 'catiua'
  | 'denam'
  | 'diego'
  | 'dievold'
  | 'gildas'
  | 'hobyrim'
  | 'jeunan'
  | 'mirdyn'
  | 'oelias'

/** A battle sprite, named after its file in src/assets/art. */
export type SpriteName = `dragon-${DragonName}` | `person-${PersonName}`

/**
 * Who stands beside which part of a task: the instructions, the prerequisites, the "must
 * survive" warning or the tip. They're there for recognition: who to bring, save or look for.
 */
export type TaskArt = Partial<Record<'text' | 'prereq' | 'survive' | 'tip', SpriteName[]>>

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
  /** The sprite of the orb's dragon (they're coloured by element). */
  dragon: DragonName
  note?: string
  /** Task id that marks this orb as unlocked. */
  taskId: string
}
