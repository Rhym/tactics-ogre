import type { Orb, SideQuestGroup, Task } from './types'

/*
 * Side-quest tasks live here and are re-used by `route.ts`, so checking a task
 * in either view updates both (progress is keyed by task id).
 */

// ── Orbs for Deneb ─────────────────────────────────────────
// Auctioning one of the listed monsters in Deneb's Emporium adds that orb to her stock.
// Ids keep the old `dragon-<id>` task ids so saved progress carries over.
const orbDefs: Omit<Orb, 'taskId'>[] = [
  { id: 'cloud', orb: 'Gale Orb', monsters: ['Cloud Dragon', 'Gryphon'] },
  { id: 'earth', orb: 'Dust Orb', monsters: ['Earth Dragon', 'Clay Golem'] },
  { id: 'thunder', orb: 'Storm Orb', monsters: ['Thunder Dragon', 'Stone Golem'] },
  { id: 'flame', orb: 'Inferno Orb', monsters: ['Flame Dragon', 'Cyclops'] },
  { id: 'frost', orb: 'Black Ice Orb', monsters: ['Frost Dragon', 'Iron Golem'] },
  { id: 'flood', orb: 'Cataract Orb', monsters: ['Flood Dragon', 'Octopus'] },
  {
    id: 'arc',
    orb: 'Radiant Orb',
    monsters: ['Arc Dragon', 'Baldr Golem'],
    note: 'Baldr Golems turn up at Ripples of Grief in the Pirate’s Graveyard.',
  },
  { id: 'dark', orb: 'Gloom Orb', monsters: ['Dark Dragon', 'Cockatrice'] },
  { id: 'hydra', orb: 'Void Orb', monsters: ['Hydra'] },
]

export const orbs: Orb[] = orbDefs.map((o) => ({ ...o, taskId: `dragon-${o.id}` }))

export const orbTasks: Task[] = orbs.map((o) => ({
  id: o.taskId,
  kind: 'collect',
  text: `Auction ${o.monsters.map((m) => `a **${m}**`).join(' or ')} for the **${o.orb}**`,
}))

// ── Deneb & the Wicce relic ────────────────────────────────
export const wicceTasks: Task[] = [
  {
    id: 'wicce-report',
    kind: 'report',
    report: 'Mysterious Blast on Exeter',
    text: 'Read this in Chapter 4 to start the relic-upgrade quest that turns Deneb into a **Wicce**.',
    optional: true,
  },
  {
    id: 'wicce-portal',
    kind: 'battle',
    text: 'On **Palace of the Dead floor 3**, have a unit stand on the clear tile in the slime-covered platform (north-west corner). A door opens; win that fight to unlock relic upgrades.',
    optional: true,
  },
  {
    id: 'wicce-relics',
    kind: 'collect',
    text: "Upgrade a relic **3 times** in Deneb's shop (you need 4 of a single relic type). Do this _before_ buying the orbs.",
    tip: 'On PotD level 8, look for an **Undead Flood Dragon** near the entrance (retreat & re-enter until it appears). Kill and Exorcise it for a **Greased Ring**. Repeat until you have 4 rings.',
    optional: true,
  },
]

export const denebTasks: Task[] = [
  {
    id: 'deneb-emporium',
    kind: 'report',
    report: "Deneb's Emporium",
    text: 'Find her shop, auction a monster for each of the **9 orbs** (see Orbs for Deneb) and buy **every orb**.',
  },
  {
    id: 'deneb-recruit',
    kind: 'recruit',
    unitIds: ['deneb'],
    text: 'Buying the last orb triggers a cutscene. Answer as below, then head to **Vasque** and win the battle. Deneb joins.',
    say: ["No, let's have it"],
  },
]

// ── Palace of the Dead ─────────────────────────────────────
export const rudlumTask: Task = {
  id: 'rudlum',
  kind: 'recruit',
  unitIds: ['rudlum'],
  text: 'Enter the **Palace of the Dead**. Rudlum is on **floor 2**. Finish the fight and he joins.',
  mustSurvive: true,
}

export const potdTasks: Task[] = [
  {
    id: 'potd-nybeth',
    kind: 'battle',
    text: 'Climb to **floor 100** and defeat **Nybeth**. Guaranteed drop: **Secrets of the Master** (Palace Guide recipes).',
    verify:
      'Reports say Nybeth must have been beaten in an earlier story encounter to appear on floor 100.',
  },
  {
    id: 'potd-guides',
    kind: 'collect',
    text: 'Craft the **Palace Guides** from Secrets of the Master. These let you skip floors in CODA.',
    verify:
      'Materials vary per guide; check the recipe in game. Killing Nybeth then World-jumping to a timeline where he lived may block the guides.',
  },
]

// ── Ancient Temples (shrines) ──────────────────────────────
const fortresses = ['Gecho', 'Lhazan', 'Qadriga', 'Boed', 'Geyld', 'Ndamsa'] as const
const temples = ['Air', 'Earth', 'Fire', 'Ice', 'Lightning', 'Water'] as const

export const fortressTasks: Task[] = fortresses.map((f) => ({
  id: `fortress-${f.toLowerCase()}`,
  kind: 'battle',
  text: `Liberate **${f} Fortress** (defeat the leader or all enemies) to open a temple.`,
}))

export const templeTasks: Task[] = temples.map((t) => ({
  id: `temple-${t.toLowerCase()}`,
  kind: 'battle',
  text: `Clear the **Temple of ${t}**.`,
}))

export const templeRewardTask: Task = {
  id: 'temple-oracle-marks',
  kind: 'goal',
  text: 'All six temples cleared: collect the guaranteed **Oracle Marks** (×3).',
}

// ── Class marks ────────────────────────────────────────────
export const lordMarksTask: Task = {
  id: 'lord-marks',
  kind: 'goal',
  text: 'Collect your **Lord marks**.',
}

export const sideQuestGroups: SideQuestGroup[] = [
  {
    id: 'orbs',
    title: 'Orbs for Deneb',
    description:
      'Auction one of the listed monsters in Deneb’s Emporium to add each orb to her stock, then buy all nine.',
    tasks: orbTasks,
  },
  {
    id: 'deneb',
    title: 'Deneb & the Wicce relic',
    description:
      'The relic upgrades are optional. Skip them and Deneb joins as a Witch instead of a Wicce.',
    tasks: [...wicceTasks, ...denebTasks],
  },
  {
    id: 'temples',
    title: 'Ancient Temples',
    description:
      'After the story battle at Barnicia Castle, six fortresses appear on the map. Liberate each to unlock its elemental temple.',
    tasks: [...fortressTasks, ...templeTasks, templeRewardTask],
  },
  {
    id: 'potd',
    title: 'Palace of the Dead',
    description: 'Chapter 4 runs to floor 100; CODA adds more floors (Warren waits on 115).',
    tasks: [rudlumTask, ...potdTasks],
  },
  {
    id: 'marks',
    title: 'Class marks',
    description: 'Unique class unlocks gathered along the route.',
    tasks: [lordMarksTask],
  },
]
