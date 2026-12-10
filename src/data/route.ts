import {
  denebTasks,
  fortressTasks,
  lordMarksTask,
  potdTasks,
  rudlumTask,
  templeOpenTasks,
  templeReportTask,
  templeRewardTask,
  templeTasks,
  wicceTasks,
} from './sideQuests'
import type { Step } from './types'

/*
 * Ryan's 7-step "recruit everyone" route.
 * Task ids are persisted — never rename an existing id (add a migration instead).
 */
export const steps: Step[] = [
  // ════════════════════════════════════════════════════════
  {
    id: 'law',
    number: 1,
    title: 'Law route + CODA I',
    summary:
      'Play Law start to finish with the Princess ending, then start CODA Episode I to set the World anchor.',
    sections: [
      {
        id: 'law-ch1',
        title: 'Chapter 1',
        route: 'any',
        tasks: [
          {
            id: 'canopus',
            kind: 'recruit',
            unitIds: ['canopus'],
            text: 'Joins automatically at **Tynemouth Hill**.',
          },
          {
            id: 'donnalto',
            kind: 'recruit',
            unitIds: ['donnalto'],
            text: 'Joins during the **Krysaro** battle.',
            mustSurvive: true,
          },
          {
            id: 'voltare-sara',
            kind: 'recruit',
            unitIds: ['voltare', 'sara'],
            text: 'Join automatically after the **Krysaro** battle.',
          },
          {
            id: 'law-ch1-cistina-alive',
            kind: 'keepAlive',
            unitIds: ['cistina'],
            text: 'Keep **Cistina** alive during the **Arkhaiopolis of Rhime** battle.',
          },
          {
            id: 'law-ch1-choice',
            kind: 'choice',
            text: 'At the end of the chapter, take the **Law** path (go along with the Balmamusa plan).',
          },
        ],
      },
      {
        id: 'law-ch2',
        title: 'Chapter 2 · Law',
        route: 'law',
        tasks: [
          {
            id: 'law-ch2-ravness-balmamusa',
            kind: 'keepAlive',
            unitIds: ['ravness'],
            text: 'Keep **Ravness** alive during the **Balmamusa** battle.',
          },
          {
            id: 'law-ch2-ravness-report',
            kind: 'report',
            unitIds: ['ravness'],
            report: 'Ravness Loxaerion captured',
            text: 'After the battle in **Rhea Boum Aqueduct**, read this to open an optional battle at **Reisan Way**.',
            missable: true,
          },
          {
            id: 'law-ch2-reisan-way',
            kind: 'keepAlive',
            unitIds: ['ravness'],
            text: 'Keep **Ravness** alive during **Reisan Way**, then choose:',
            say: ['I cannot leave you here.'],
          },
          {
            id: 'xapan-ch2',
            kind: 'recruit',
            unitIds: ['xapan'],
            text: 'Save him during the **Qadriga Fortress** battle. When prompted, respond:',
            say: ['Why Not?'],
            mustSurvive: true,
            tip: 'If you deny him, he gets one more (final) chance in Chapter 4 Law. He’s an enemy on the Chaos route.',
            verify:
              'Exact wording unconfirmed for Reborn: accepting is the first option. One guide places his offer at Almorica Castle after the battle.',
          },
          {
            id: 'law-ch2-arycelle-alive',
            kind: 'keepAlive',
            unitIds: ['arycelle'],
            text: 'Keep **Arycelle** alive during **The Arkhaiopolis of Rhime** battle.',
          },
        ],
      },
      {
        id: 'law-ch3',
        title: 'Chapter 3 · Law',
        route: 'law',
        intro:
          'Good time to start taming monsters for Deneb’s 9 orbs: a dragon or a substitute for each (see Side quests). They turn up through the story and in Phorampa Wildwood.',
        art: 'dragons',
        tasks: [
          {
            id: 'jeunan',
            kind: 'recruit',
            unitIds: ['jeunan'],
            text: 'After the **Brigantys** battle, choose the line below. He joins automatically.',
            say: ['How could they be?'],
            tip: 'Jeunan is required to recruit **Ravness** and **Ocionne**.',
          },
          {
            id: 'law-ch3-coritanae',
            kind: 'report',
            unitIds: ['ravness'],
            report: 'Lord of Coritanae Missing',
            prereq: 'Jeunan must be in the party.',
            text: 'After recruiting Jeunan, read this for a battle at **Bahanna**. Get **Roberval** to ⅔ HP but do **not** kill him. Wait for Jeunan to say the line below, then finish the battle.',
            art: { prereq: ['person-jeunan'] },
            say: ['I am sure by now that his father joins him.'],
          },
          {
            id: 'ravness',
            kind: 'recruit',
            unitIds: ['ravness'],
            text: 'After **Coritanae** falls, return to **Bahanna Highlands**. Win and Ravness joins.',
            mustSurvive: true,
          },
          {
            id: 'law-vyce-arycelle',
            kind: 'recruit',
            unitIds: ['vyce', 'arycelle'],
            text: 'Join automatically after **Almorica Castle**.',
            tip: 'Arycelle only joins if she survived **The Arkhaiopolis of Rhime**.',
          },
          {
            id: 'law-mirdyn-gildas',
            kind: 'recruit',
            unitIds: ['mirdyn', 'gildas'],
            text: 'Join automatically after **Almorica Castle**.',
          },
          {
            id: 'law-hobyrim',
            kind: 'recruit',
            unitIds: ['hobyrim'],
            text: 'Save him during **The Arkhaiopolis of Rhime** battle.',
            mustSurvive: true,
            tip: 'Hobyrim is required for **Ozma**, so start building his Loyalty toward 50 now.',
          },
        ],
      },
      {
        id: 'law-ch4',
        title: 'Chapter 4 · Law',
        route: 'law',
        tasks: [
          {
            id: 'law-ch4-rift',
            kind: 'report',
            unitIds: ['ozma'],
            report: 'A Rift in the Dark Knights',
            route: 'law',
            text: 'Read this as soon as the chapter begins (sets up Ozma).',
            missable: true,
          },
          {
            id: 'law-ch4-omish-report',
            kind: 'report',
            unitIds: ['azelstan'],
            report: 'Port Omish, Den of Thieves',
            text: 'Read this as soon as the chapter begins (starts Azelstan’s chain).',
            missable: true,
          },
          {
            id: 'law-ch4-omish-1',
            kind: 'battle',
            unitIds: ['azelstan'],
            text: 'Go to **Port Omish** and win the battle _before_ continuing the story at **Mount Hedon**. **Diego** (Azelstan in disguise) is a guest.',
            mustSurvive: 'Diego must survive. If he dies, Azelstan is lost.',
            art: { survive: ['person-diego'] },
            missable: true,
            tip: 'This is a very hard fight. Go in at max level.',
          },
          {
            id: 'olivya',
            kind: 'recruit',
            unitIds: ['olivya'],
            text: 'Joins automatically after **Brigantys Castle**.',
            tip: 'Choose the **South Curtain Wall** and go in with _only_ Denam, unequipped, to skip the battles altogether.',
            art: { tip: ['person-denam'] },
          },
          {
            id: 'xapan-ch4',
            kind: 'recruit',
            unitIds: ['xapan'],
            route: 'law',
            optional: true,
            text: 'Only if you rejected him in Chapter 2: after **Brigantys Castle**, head to **Golyat**. Reduce his HP to Critical (~10%) without killing him, then answer:',
            say: ['Have you no shame?'],
          },
          {
            id: 'sherri',
            kind: 'recruit',
            unitIds: ['sherri'],
            text: 'During **Hagia Banhamuba**, reduce her HP to Critical (~10%) without killing her and she Shiftstones away. After the events at **Phidoch Castle**, enter **Balmamusa** while it’s raining.',
            tip: 'Enter a Training battle and use **Horns of the Savage**. Once it’s raining heavily, leave and enter Balmamusa.',
          },
          {
            id: 'ozma',
            kind: 'recruit',
            unitIds: ['ozma'],
            route: 'law',
            prereq: 'Hobyrim must have at least 50 Loyalty.',
            art: { prereq: ['person-hobyrim'] },
            text: 'After **Hagia Banhamuba**, head to **Krysaro** with **Hobyrim in your party**. Answer the first line, get Ozma to Critical (~10%) and defeat **Volaq** until he Shiftstones. In the following cutscene, answer the second line.',
            say: ['Yes… I am Hobyrim', 'As I owe you for my father.'],
          },
          {
            id: 'law-ch4-graveyard',
            kind: 'report',
            unitIds: ['azelstan'],
            report: "The Pirate's Graveyard",
            text: 'Before heading to **Barnicia Castle**, read this. Enter the dungeon; you can leave immediately.',
            missable: true,
          },
          {
            id: 'law-ch4-dread-pirate',
            kind: 'report',
            unitIds: ['azelstan'],
            report: 'The Dread Pirate',
            text: 'Go to **Port Omish** for a cutscene, then **Qadriga Fortress** for another.',
            missable: true,
          },
          {
            id: 'law-ch4-barnicia',
            kind: 'goal',
            unitIds: ['catiua'],
            text: 'Win at **Barnicia Castle** with **Catiua alive**. This sets up the Princess ending.',
          },
          {
            id: 'law-catiua',
            kind: 'recruit',
            unitIds: ['catiua'],
            text: 'After Barnicia, Denam talks to Catiua. Your answers depend on whether she fought alongside you against **Lancelot**. She joins at **Phidoch Castle**.',
            say: [
              'Present: “I did only what I had to do.” & “You are my sister, and I love you.”',
              'Not present: “I never abandoned you.” & “I took no joy in our parting.”',
            ],
          },
          {
            id: 'law-azelstan',
            kind: 'recruit',
            unitIds: ['azelstan'],
            text: 'Return to **Port Omish** for another battle (keep him alive). Win, enter **The Pirate’s Graveyard** and push to the **Crystal Halls**. When prompted, respond:',
            say: ['More than enough.'],
            mustSurvive: 'Must survive all battles prior.',
            tip: 'A **Hydra** shows up in this Port Omish battle. Tame it if you still need one for Deneb.',
            art: { tip: ['dragon-hydra'] },
          },
          {
            id: 'lindl',
            kind: 'recruit',
            unitIds: ['lindl'],
            report: 'Rhamsen Wreck Raised',
            text: 'After the events at **Phidoch Castle**, read the report and head to **Grimsby**. Lindl joins after the battle.',
            mustSurvive: true,
          },
          {
            id: 'ganpp',
            kind: 'recruit',
            unitIds: ['ganpp', 'obda', 'berda'],
            report: 'Bandits of Neimrahava',
            text: 'After **Grimsby**, read the report and head to **Neimrahava Wood**. Reduce **Ganpp** to Critical (~10%) without killing **Obda** or **Berda**, and he surrenders and asks to join.',
          },
          {
            id: 'ocionne',
            kind: 'recruit',
            unitIds: ['ocionne', 'agrikora'],
            route: 'law',
            prereq: 'Jeunan must be in the party.',
            text: 'After **Phidoch Castle**, head to **Vasque**, then **Lhazan Fortress**. Denam, Jeunan and Ocionne chat mid-battle. Once Denam says the line below, finish the fight.',
            art: { prereq: ['person-jeunan'] },
            say: ['But his remorse is sincere'],
            mustSurvive: true,
          },
          rudlumTask,
          ...wicceTasks,
          ...denebTasks,
          {
            id: 'law-final-battle',
            kind: 'goal',
            text: 'Beat the final story battle with **Catiua alive** (Princess ending).',
          },
        ],
      },
      {
        id: 'law-coda1',
        title: 'CODA · Episode I',
        route: 'any',
        tasks: [
          {
            id: 'law-coda-anchor',
            kind: 'goal',
            text: 'Enter **CODA** on this Princess-ending timeline. This is the **World anchor** you’ll come back to.',
          },
          {
            id: 'iuria-report',
            kind: 'report',
            report: 'The Songstress of Omish',
            unitIds: ['iuria'],
            prereq: 'Canopus & Gildas must be recruited.',
            art: { prereq: ['person-canopus', 'person-gildas'] },
            text: 'Head to **Port Omish** and retreat from the battle. Through Canopus, Gildas and Denam’s dialogue, **always choose the fleeing options**.',
          },
          {
            id: 'iuria-secret',
            kind: 'report',
            unitIds: ['iuria'],
            report: "Iuria's Requiem",
            text: 'Read it, close the report, open it again and read **“Iuria’s Secret”**.',
          },
          {
            id: 'iuria',
            kind: 'recruit',
            unitIds: ['iuria'],
            text: 'Enter the **Pirate’s Graveyard** and make your way to the floor **Into the Darkness**. Complete the fight and she joins.',
          },
        ],
      },
    ],
  },

  // ════════════════════════════════════════════════════════
  {
    id: 'lord',
    number: 2,
    title: 'World back for Lord marks',
    summary:
      'Hop back to Barnicia, let Catiua die to earn Lord classmarks, then jump straight back to the CODA anchor.',
    sections: [
      {
        id: 'lord-hop',
        title: 'World jump',
        route: 'any',
        intro:
          'Units you recruit after a World jump are copies; your roster carries over between timelines.',
        tasks: [
          {
            id: 'lord-world-out',
            kind: 'world',
            text: 'Use the **World** tarot to jump back to Chapter 4, before **Barnicia Castle**.',
          },
          {
            id: 'lord-catiua-falls',
            kind: 'choice',
            text: 'Play through **Barnicia Castle** so that **Catiua dies**: she can fall in battle, or answer her afterwards so she takes her own life.',
          },
          lordMarksTask,
          {
            id: 'lord-world-back',
            kind: 'world',
            text: 'Use **World** again to jump straight to your **CODA anchor**. Each anchor keeps its own story state, so Catiua is still alive there and she stays in your army.',
            tip: 'Don’t play forward through later anchors on the Catiua-dead timeline: that rewrites them and can cost you the Princess ending.',
          },
        ],
      },
    ],
  },

  // ════════════════════════════════════════════════════════
  {
    id: 'neutral',
    number: 3,
    title: 'Neutral route',
    summary:
      'World back to the end of Chapter 1, go Chaos in Chapter 2, then take Neutral through Chapter 4.',
    sections: [
      {
        id: 'neutral-hop',
        title: 'World jump',
        route: 'any',
        tasks: [
          {
            id: 'neutral-felicia',
            kind: 'recruit',
            unitIds: ['felicia'],
            optional: true,
            text: 'Optional: jump to the Chapter 1 anchor **Duke Ronwey’s Liberation** instead (the earliest one, before Tynemouth Hill) and let **Donnalto** die at **Krysaro**. Felicia, a named Cleric, joins in his place. Then play on to the end of Chapter 1.',
            verify:
              'Replayed battles field your own copy of a guest, so the Donnalto who dies may be yours, and a unit killed in battle leaves your army. No source confirms you can keep both.',
          },
          {
            id: 'neutral-world',
            kind: 'world',
            text: 'Use **World** to jump to the end of **Chapter 1** and take the **Chaos** path (refuse the Balmamusa plan).',
          },
        ],
      },
      {
        id: 'neutral-ch2',
        title: 'Chapter 2 · Chaos',
        route: 'chaos',
        tasks: [
          {
            id: 'chaos-arycelle',
            kind: 'recruit',
            unitIds: ['arycelle'],
            text: 'Save her during **Xeod Moors** and the battles after. She joins after **Tynemouth Hill**.',
            mustSurvive: 'Must survive each battle.',
          },
          {
            id: 'folcurt',
            kind: 'recruit',
            unitIds: ['folcurt'],
            text: 'After **Krysaro**, **agree** to help. Battle through to **Boed Fortress** alongside Bayin; he joins when you ask Cistina to join.',
            mustSurvive: 'Must survive each battle.',
          },
          {
            id: 'bayin',
            kind: 'recruit',
            unitIds: ['bayin'],
            text: 'Keep him alive at **Qadriga Fortress** and **agree** to help. Battle at **Boed Fortress** alongside Folcurt; he joins when you ask Cistina to join.',
            mustSurvive: 'Must survive each battle.',
          },
          {
            id: 'cistina',
            kind: 'recruit',
            unitIds: ['cistina'],
            text: 'After the **Boed Fortress** battle, choose:',
            say: ['Come with us'],
            mustSurvive: true,
          },
          {
            id: 'neutral-ch2-choice',
            kind: 'choice',
            text: 'At the end of Chapter 2, take the **Neutral** branch. _You’ll World back here for Chaos in Step 4._',
          },
        ],
      },
      {
        id: 'neutral-ch3',
        title: 'Chapter 3 · Neutral',
        route: 'neutral',
        tasks: [
          {
            id: 'neutral-mirdyn',
            kind: 'recruit',
            unitIds: ['mirdyn'],
            text: 'Joins automatically after **Almorica Castle**.',
          },
          {
            id: 'neutral-cerya-alive',
            kind: 'keepAlive',
            unitIds: ['cerya'],
            text: 'Keep **Cerya** alive during the **Boed Fortress** battle.',
          },
          {
            id: 'phaesta',
            kind: 'recruit',
            unitIds: ['phaesta', 'chamos', 'tamuz'],
            text: 'Head to **Krysaro** after fighting **Ganpp**, then **Qadriga Fortress**. All three join after the battle.',
            mustSurvive: 'Each one must survive the battle.',
          },
          {
            id: 'neutral-hobyrim',
            kind: 'recruit',
            unitIds: ['hobyrim'],
            text: 'After the **Qadriga Fortress** battle, he appears and asks to join.',
            mustSurvive: true,
          },
          {
            id: 'oelias-dievold',
            kind: 'recruit',
            unitIds: ['oelias', 'dievold'],
            text: 'Save them during the **Port Asyton** battle.',
            mustSurvive: true,
          },
        ],
      },
      {
        id: 'neutral-ch4',
        title: 'Chapter 4 · Neutral',
        route: 'neutral',
        tasks: [
          {
            id: 'cerya-ehlrig',
            kind: 'recruit',
            unitIds: ['cerya', 'ehlrig'],
            route: 'neutral',
            report: 'Pirates of Qadriga Fortress',
            text: 'After **Hagia Banhamuba**, read the report and head to **Qadriga Fortress**. When the battle begins and you’re prompted, respond as below. Both join after you win.',
            say: ['Will you aid us?'],
            tip: 'That’s the last Neutral-only recruit. There’s no need to finish the chapter: jump to Step 4 from here.',
          },
        ],
      },
    ],
  },

  // ════════════════════════════════════════════════════════
  {
    id: 'chaos',
    number: 4,
    title: 'Chaos route',
    summary:
      'World back to the Chapter 2 branch, take Chaos through Chapter 4 for Cressida, and keep Catiua alive.',
    sections: [
      {
        id: 'chaos-hop',
        title: 'World jump',
        route: 'any',
        tasks: [
          {
            id: 'chaos-world',
            kind: 'world',
            text: 'Use **World** to jump to the end of **Chapter 2 (Chaos)** and take the **Chaos** branch this time.',
          },
        ],
      },
      {
        id: 'chaos-ch3',
        title: 'Chapter 3 · Chaos',
        route: 'chaos',
        tasks: [
          {
            id: 'chaos-hobyrim',
            kind: 'recruit',
            unitIds: ['hobyrim'],
            text: 'Save him during the **Bahanna Highlands** battle. When prompted, accept and he joins.',
            mustSurvive: true,
          },
          {
            id: 'chaos-mirdyn-gildas',
            kind: 'recruit',
            unitIds: ['mirdyn', 'gildas'],
            text: 'Join automatically after returning to **Almorica Castle**.',
          },
          {
            id: 'chaos-cerya',
            kind: 'recruit',
            unitIds: ['cerya'],
            text: 'Joins automatically after the **Boed Fortress** battle.',
          },
        ],
      },
      {
        id: 'chaos-ch4',
        title: 'Chapter 4 · Chaos',
        route: 'chaos',
        tasks: [
          {
            id: 'chaos-balmamusa-dead',
            kind: 'report',
            unitIds: ['cressida'],
            report: 'The Balmamusa Dead',
            route: 'chaos',
            text: 'After **Brigantys Castle**, read this. Go to **Balmamusa** and **revive Oelias**. Once she’s up, she Shiftstones out. Win the battle.',
            art: { text: ['person-oelias'] },
          },
          {
            id: 'chaos-dievold',
            kind: 'battle',
            unitIds: ['cressida'],
            route: 'chaos',
            text: 'Then head to **Qadriga Fortress**, defeat **Dievold** and win the battle.',
            art: { text: ['person-dievold'] },
          },
          {
            id: 'chaos-frame',
            kind: 'goal',
            unitIds: ['cressida'],
            route: 'chaos',
            text: 'Check your **Galgastani Chaos Frame** in the **Warren Report**. Cressida needs **50+** when you win at **Golyat**.',
            tip: 'Under 50? Run the [Death March](/side-quests#death-march) side quest until it gets there.',
          },
          {
            id: 'cressida',
            kind: 'recruit',
            unitIds: ['cressida'],
            route: 'chaos',
            prereq: 'At least 50 Galgastani Chaos Frame.',
            text: 'Head to **Golyat**. Once the battle begins, **revive Cressida**. After winning, when prompted, answer:',
            say: ['You will not be judged by me'],
            mustSurvive: true,
          },
          {
            id: 'chaos-barnicia',
            kind: 'goal',
            text: 'Win at **Barnicia Castle** with **Catiua alive** (Princess ending again).',
          },
        ],
      },
    ],
  },

  // ════════════════════════════════════════════════════════
  {
    id: 'shrines',
    number: 5,
    title: 'Shrines & Palace of the Dead',
    summary:
      'While still in Chapter 4, clear the six Ancient Temples and Palace of the Dead to craft the floor-skip Palace Guidebooks.',
    sections: [
      {
        id: 'shrines-fortresses',
        title: 'Liberate the fortresses',
        route: 'any',
        tasks: [templeReportTask, ...fortressTasks],
      },
      {
        id: 'shrines-temples',
        title: 'Ancient Temples',
        route: 'any',
        tasks: [...templeOpenTasks, ...templeTasks, templeRewardTask],
      },
      {
        id: 'shrines-potd',
        title: 'Palace of the Dead',
        route: 'any',
        tasks: potdTasks,
      },
    ],
  },

  // ════════════════════════════════════════════════════════
  {
    id: 'finale',
    number: 6,
    title: 'Beat the final boss',
    summary:
      'Finish the story on this timeline with the Princess ending to open the CODA episodes.',
    sections: [
      {
        id: 'finale-boss',
        title: 'Finale',
        route: 'any',
        tasks: [
          {
            id: 'finale-boss',
            kind: 'goal',
            text: 'Beat the final story battle with **Catiua alive** (Princess ending).',
          },
        ],
      },
    ],
  },

  // ════════════════════════════════════════════════════════
  {
    id: 'codas',
    number: 7,
    title: 'All the CODAs',
    summary:
      'Episode I was done in Step 1. Episodes II and III need the Princess ending. Use your Palace Guidebooks to skip floors.',
    sections: [
      {
        id: 'coda-2',
        title: 'CODA · Episode II',
        route: 'any',
        tasks: [
          {
            id: 'warren-report',
            kind: 'report',
            report: 'The King of Brigantys',
            unitIds: ['warren'],
            prereq: 'Princess ending · Canopus, Gildas & Mirdyn must be recruited.',
            art: { prereq: ['person-canopus', 'person-gildas', 'person-mirdyn'] },
            text: 'Head to **Heim** and watch the cutscene.',
          },
          {
            id: 'warren',
            kind: 'recruit',
            unitIds: ['warren'],
            text: 'Head to the **Palace of the Dead**, make your way to **floor 115** and win the fight. Warren joins.',
            mustSurvive: true,
          },
        ],
      },
      {
        id: 'coda-3',
        title: 'CODA · Episode III',
        route: 'any',
        tasks: [
          {
            id: 'lancelot-report',
            kind: 'report',
            report: 'Rising From the Ashes',
            unitIds: ['lancelot'],
            prereq: 'Princess ending · Catiua must be recruited.',
            art: { prereq: ['person-catiua'] },
            text: 'Read it and head to **Heim**.',
          },
          {
            id: 'lancelot',
            kind: 'recruit',
            unitIds: ['lancelot'],
            text: 'Keep **Lancelot** alive in the following battles and he joins.',
            mustSurvive: true,
          },
        ],
      },
      {
        id: 'coda-4',
        title: 'CODA · Episode IV',
        route: 'any',
        tasks: [
          {
            id: 'coda-4',
            kind: 'goal',
            report: 'A Monument to Peace',
            optional: true,
            prereq: 'Episodes I to III finished · Catiua & Vyce in your army.',
            text: 'Nobody new joins here, so this one is for completion. Read the report and head to **Golyat** for the Dark Knight battles.',
            verify:
              'Taken from forum summaries, not checked in game: the report title, the Golyat start and whether Vyce has to be alive in the Warren Report or only in your army.',
          },
        ],
      },
    ],
  },
]
