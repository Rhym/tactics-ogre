import type { Orb, SideQuestGroup, Task } from './types'

/*
 * Side-quest tasks live here and are re-used by `route.ts`, so checking a task
 * in either view updates both (progress is keyed by task id).
 */

// ── Orbs for Deneb ─────────────────────────────────────────
// Auctioning one of the listed monsters in Deneb's Emporium adds that orb to her stock.
// Ids keep the old `dragon-<id>` task ids so saved progress carries over.
// Each dragon is the colour of its element (air green, earth gold, lightning purple and so on).
const orbDefs: Omit<Orb, 'taskId'>[] = [
  { id: 'cloud', orb: 'Gale Orb', monsters: ['Cloud Dragon'], dragon: 'green' },
  { id: 'earth', orb: 'Dust Orb', monsters: ['Earth Dragon'], dragon: 'gold' },
  { id: 'thunder', orb: 'Storm Orb', monsters: ['Thunder Dragon'], dragon: 'purple' },
  { id: 'flame', orb: 'Inferno Orb', monsters: ['Flame Dragon', 'Cyclops'], dragon: 'red' },
  { id: 'frost', orb: 'Black Ice Orb', monsters: ['Frost Dragon'], dragon: 'pale' },
  { id: 'flood', orb: 'Cataract Orb', monsters: ['Flood Dragon', 'Octopus'], dragon: 'blue' },
  { id: 'arc', orb: 'Radiant Orb', monsters: ['Arc Dragon'], dragon: 'white' },
  { id: 'dark', orb: 'Gloom Orb', monsters: ['Dark Dragon'], dragon: 'grey' },
  { id: 'hydra', orb: 'Void Orb', monsters: ['Hydra', 'Void Hydra'], dragon: 'hydra' },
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
    unitIds: ['deneb'],
    report: 'Mysterious Blast on Exeter',
    text: 'Read this in Chapter 4. It opens the **Palace of the Dead**, where the relic-upgrade quest that turns Deneb into a **Wicce** starts.',
    optional: true,
  },
  {
    id: 'wicce-portal',
    kind: 'battle',
    unitIds: ['deneb'],
    text: 'On **Palace of the Dead floor 3**, have a unit stand on the clear tile in the slime-covered platform (north-west corner). A secret door opens; win that fight to unlock relic upgrades at shops.',
    optional: true,
  },
  {
    id: 'wicce-relics',
    kind: 'collect',
    unitIds: ['deneb'],
    text: "Use **Upgrade Relic** in Deneb's shop **3 times**, _before_ buying the orbs. Each upgrade merges two relics with the same name, so 4 copies of one relic covers all three.",
    tip: 'On PotD floor 8, look for an **Undead Flood Dragon** near the entrance (retreat & re-enter until it appears). Kill and Exorcise it for a **Greased Ring** (about a 30% drop; floors 6 to 10 can drop them too). Repeat until you have 4 rings.',
    art: { tip: ['dragon-blue'] },
    optional: true,
  },
]

export const denebTasks: Task[] = [
  {
    id: 'deneb-emporium',
    kind: 'report',
    unitIds: ['deneb'],
    report: "Deneb's Emporium",
    text: 'Find her shop, auction a monster for each of the **9 orbs** (see Orbs for Deneb), then buy **one of every orb** from her shop (other shops don’t count).',
  },
  {
    id: 'deneb-recruit',
    kind: 'recruit',
    unitIds: ['deneb'],
    text: 'With all nine orbs bought, **leave the shop** to trigger a cutscene. Answer as below, then head to **Vasque** and win the battle. Deneb joins.',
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
    text: 'Climb to **floor 100** and win. Whoever the boss is, you get **Secrets of the Master** (the Palace Guidebook recipes).',
    tip: '**Nybeth** is the boss only if you had his story battle on **floor 5** this chapter (on Chaos, that also needs Cressida saved). He also drops **Palace Guidebook III**. Otherwise a Lich King stands in.',
  },
  {
    id: 'potd-guides',
    kind: 'collect',
    text: 'Craft the **Palace Guidebooks** from Secrets of the Master. Start a battle on floor **1**, **26** or **51** and a guidebook skips you to **26**, **51** or **76**.',
    tip: 'Each recipe needs a Shiftstone, Glass Pumpkins and one more item (Wyrm Horn, Enchanted Feather or Ancient Bone). In CODA, the floor 115 boss drops 3 of every guidebook.',
    verify:
      'The material counts come from the PSP version. Reborn reports differ on whether crafted guidebooks still work after a World jump.',
  },
]

// ── Ancient Temples (shrines) ──────────────────────────────
// Ids keep the old `fortress-<name>` / `temple-<element>` task ids so saved progress carries over.
const fortresses: { name: string; extra?: string }[] = [
  {
    name: 'Gecho',
    extra:
      'Needs the **Rhamsen Wreck Raised** report and the **Leupha Coast** and **Grimsby** battles first.',
  },
  {
    name: 'Lhazan',
    extra:
      'After the **Ocionne** battle, read **Galgastani sighted at Lhazan** and return for a second battle.',
  },
  { name: 'Qadriga' },
  { name: 'Boed' },
  { name: 'Geyld' },
  { name: 'Ndamsa' },
]

const shrines = [
  { element: 'Earth', shrine: 'Vaasa', fortress: 'Gecho', guardian: 'Golem' },
  { element: 'Ice', shrine: 'Lyuneram', fortress: 'Lhazan', guardian: 'Cockatrice' },
  { element: 'Lightning', shrine: 'Nestharot', fortress: 'Qadriga', guardian: 'Hydra' },
  { element: 'Fire', shrine: 'Xoshonell', fortress: 'Boed', guardian: 'Cyclops' },
  { element: 'Water', shrine: 'Greuza', fortress: 'Geyld', guardian: 'Octopus' },
  { element: 'Air', shrine: 'Hahnela', fortress: 'Ndamsa', guardian: 'Gryphon' },
] as const

export const templeReportTask: Task = {
  id: 'temples-report',
  kind: 'report',
  report: 'The Ancient Temples',
  text: 'After **Barnicia Castle** and the cutscene at **Phidoch Castle**, read this. The six fortresses open for battle.',
}

export const fortressTasks: Task[] = fortresses.map((f) => ({
  id: `fortress-${f.name.toLowerCase()}`,
  kind: 'battle',
  text: `Win the battle at **${f.name} Fortress** (defeat the leader).`,
  tip: f.extra,
}))

export const templeOpenTasks: Task[] = [
  {
    id: 'temples-coritanae',
    kind: 'choice',
    text: 'With all six fortresses won, go to **Coritanae Keep**. When Mreuva asks, answer:',
    say: ['I know I will'],
  },
  {
    id: 'temples-open',
    kind: 'report',
    report: 'The Apocrypha',
    text: 'Read **Dorgalua’s Great War** and **The Apocrypha**, then return to any fortress with a Phorena sister (**Cerya**, **Cistina**, **Olivya** or **Sherri**) in your army. She opens the temples.',
  },
]

export const templeTasks: Task[] = shrines.map((t) => ({
  id: `temple-${t.element.toLowerCase()}`,
  kind: 'battle',
  text: `Clear **${t.shrine}**, the ${t.element} temple at **${t.fortress}** (boss: ${t.guardian}). First clear gives a ${t.element} Apocrypha spell.`,
}))

export const templeRewardTask: Task = {
  id: 'temple-oracle-marks',
  kind: 'goal',
  text: 'Clearing the sixth temple gives **3 Oracle’s Marks** (the Shaman classmark, for Cerya, Cistina, Deneb, Iuria, Olivya and Sherri). Repeat runs can drop more.',
}

// ── Death March ────────────────────────────────────────────
// The fan-named grind for Cressida's Chaos Frame. The route's `chaos-frame` milestone links here.
export const deathMarchTasks: Task[] = [
  {
    id: 'death-march-squad',
    kind: 'collect',
    text: 'Hire **11 Galgastani** recruits at a shop, all **Clerics**, and **remove all their equipment**.',
  },
  {
    id: 'death-march-setup',
    kind: 'battle',
    text: 'Start a **Training** battle at **Almorica Castle**, which fits 12 units: the 11 clerics plus **one high-level unit**. Set the clerics’ AI to **Fierce Attacker** and keep the strong unit on manual.',
  },
  {
    id: 'death-march-run',
    kind: 'battle',
    text: 'Turn on **double speed**. Pass your manual unit’s turn whenever it comes up, then **escape** once every cleric is down. Repeat until the number reads **50+**.',
    tip: 'Each knockout is worth about 0.1 to 0.2, so a full run is 1 to 2 points.',
  },
]

// ── Class marks ────────────────────────────────────────────
export const lordMarksTask: Task = {
  id: 'lord-marks',
  kind: 'goal',
  text: 'Return to **Phidoch Castle**. The cutscene gives Denam a handful of **Lord classmarks**.',
  tip: 'Classmarks are used up on each class change. Changing Denam out of Lord and back costs another, so keep a spare.',
}

export const sideQuestGroups: SideQuestGroup[] = [
  {
    id: 'orbs',
    title: 'Orbs for Deneb',
    description:
      'Auction one of the listed monsters in Deneb’s Emporium to add each orb to her stock, then buy all nine. Dragons turn up through the story and in Phorampa Wildwood.',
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
      'After Barnicia Castle, win all six fortress battles, settle things at Coritanae Keep, then a Phorena sister opens the six elemental temples. They stay open after the story ends.',
    tasks: [
      templeReportTask,
      ...fortressTasks,
      ...templeOpenTasks,
      ...templeTasks,
      templeRewardTask,
    ],
  },
  {
    id: 'potd',
    title: 'Palace of the Dead',
    description:
      'Chapter 4 runs to floor 100; CODA Episode II opens floors 101 to 115 (Warren waits on 115).',
    tasks: [rudlumTask, ...potdTasks],
  },
  {
    id: 'death-march',
    title: 'Death March',
    description:
      'Raises Galgastani Chaos Frame for Cressida: every knockout of one of your own Galgastani nudges it up. Run it on Chaos in Chapter 4 after Qadriga Fortress, right before Golyat, because killing Galgastani pulls it back down.',
    tasks: deathMarchTasks,
  },
  {
    id: 'marks',
    title: 'Class marks',
    description: 'Unique class unlocks gathered along the route.',
    tasks: [lordMarksTask],
  },
]
