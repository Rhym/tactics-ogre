import { CoffeeIcon, ExternalLinkIcon } from 'lucide-react'
import { SectionBar } from '@/components/SectionBar'

interface Source {
  name: string
  detail: string
  /** Left out where the exact page isn't recorded yet. */
  url?: string
  /** A way to support the author, shown as its own link under the detail. */
  tip?: { label: string; url: string }
  /** The licence the work is shared under, linked under the detail. */
  licence?: { label: string; url: string }
}

const groups: { title: string; sources: Source[] }[] = [
  {
    title: 'Recruitment info',
    sources: [
      {
        name: 'Mori’s Tactics Ogre Reborn Recruitment Guide',
        detail:
          'Version 1.1, January 2023. The infographic this tracker is built on: every unit, the route each one needs, and what has to happen for them to join.',
        tip: { label: 'Tip Mori on Ko-fi', url: 'https://ko-fi.com/morimotes' },
      },
    ],
  },
  {
    title: 'Loot tables',
    sources: [
      {
        name: 'Asvel’s drop tables',
        detail:
          'Every drop on the Loot page, with its enemy, tile and rate, was data mined from the game by Asvel. Changed here: names tidied, repeated rows merged, battles labelled and regrouped.',
        licence: {
          label: 'Creative Commons Attribution 4.0',
          url: 'https://creativecommons.org/licenses/by/4.0/',
        },
      },
      {
        name: 'Neoseeker’s Tactics Ogre: Reborn guide',
        detail:
          'The loot table pages by chautemoc, Wurmheart and Baravis, with Jimmy, Tibs, Katak and their commenters: Asvel’s tables in English, plus the notes on shops, special battles and reading positions. Its spell and cursed weapon pages describe most of the item drawer’s on-use effects.',
        url: 'https://www.neoseeker.com/tactics-ogre-reborn/guides/Palace_of_the_Dead',
      },
      {
        name: 'Dungeon Drop Table spreadsheet',
        detail:
          'A community spreadsheet of dungeon drops whose colour legend says which items are relics, uniques, cursed weapons, recipes and spells. The Loot page’s item categories and their colours follow it.',
        url: 'https://docs.google.com/spreadsheets/d/1bh5rwYBDPVEyt1JXOcvCaOZpSdfI-EGrE8bhI4UFSsU',
      },
      {
        name: 'Equipment spreadsheet',
        detail:
          'A community spreadsheet of every weapon and piece of armour, with stats, effects, set bonuses and recipes. The item drawer’s stats, sets and crafting lists come from it. Changed here: cut down to what drops, and the set bonuses reworded.',
        url: 'https://docs.google.com/spreadsheets/d/1QeEj1TD5eIze9i-HIl4DO6pZ9J3WClmg6n1316MlJts',
      },
      {
        name: 'gcgx.games and ds-can.com Reborn data',
        detail:
          'Japanese data sites for Reborn. What the item drawer says move types, battle abilities, skill bonuses, spell range and status effects do comes mostly from them.',
        url: 'https://gcgx.games/to_reborn/',
      },
      {
        name: 'Gamer Journalist’s status effects list',
        detail:
          'Plain descriptions of every status in Reborn, which fill in what stilled, petrified and stunned units go through in the item drawer’s effects.',
        url: 'https://gamerjournalist.com/all-status-effects-and-buffs-in-tactics-ogre-reborn/',
      },
    ],
  },
  {
    title: 'Community notes',
    sources: [
      {
        name: 'r/Tactics_Ogre',
        detail: 'Player discussion and corrections for Reborn.',
        url: 'https://www.reddit.com/r/Tactics_Ogre/',
      },
      {
        name: 'GameFAQs',
        detail: 'Player guides and message board threads.',
        url: 'https://gamefaqs.gamespot.com/',
      },
      {
        name: 'Steam Community',
        detail: 'Player guides and discussions for Reborn.',
        url: 'https://steamcommunity.com/',
      },
    ],
  },
  {
    title: 'Game art',
    sources: [
      {
        name: 'The Spriters Resource',
        detail:
          'Portraits, logo, map and icons come from the Tactics Ogre: Let Us Cling Together (PSP) sheets ripped and shared there, as do the little battle sprites of people. The dragons are from the SNES monsters sheet ripped by Bimps.',
        url: 'https://www.spriters-resource.com/',
      },
    ],
  },
  {
    title: 'Additional mentions',
    sources: [
      {
        name: 'Coffee Potato on YouTube',
        detail:
          'Tactics Ogre videos, from Reborn guides and tier lists to challenge runs and speedruns.',
        url: 'https://www.youtube.com/@CoffeePotato',
      },
      {
        name: 'One Vision by raics',
        detail:
          'A balance mod for the PSP version, Let Us Cling Together, made by u/raics on Reddit.',
        url: 'https://www.moddb.com/mods/one-vision1',
      },
    ],
  },
]

export function CreditsPage() {
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title} className="space-y-2">
          <SectionBar as="h2">{group.title}</SectionBar>
          <ul className="space-y-2">
            {group.sources.map((source) => (
              <li key={source.name} className="stone-card p-3 sm:px-4">
                <h3 className="text-emboss font-heading text-sm leading-tight text-ink uppercase">
                  {source.url ? (
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 underline decoration-ink-muted/60 underline-offset-3 hover:decoration-ink"
                    >
                      {source.name}
                      <ExternalLinkIcon className="size-3.5 shrink-0" aria-hidden />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    source.name
                  )}
                </h3>
                <p className="mt-1 text-sm text-pretty text-ink-muted">{source.detail}</p>
                {source.licence && (
                  <p className="mt-1 text-sm text-ink-muted">
                    Shared under{' '}
                    <a
                      href={source.licence.url}
                      target="_blank"
                      rel="noreferrer license"
                      className="font-semibold underline decoration-ink-muted/60 underline-offset-3 hover:decoration-ink"
                    >
                      {source.licence.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    .
                  </p>
                )}
                {source.tip && (
                  <a
                    href={source.tip.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-slate px-3 py-1.5 text-sm font-semibold text-slate-ink transition-colors duration-150 outline-none hover:bg-slate/90 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <CoffeeIcon className="size-4 shrink-0" aria-hidden />
                    {source.tip.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-center text-xs text-ink-muted tabular-nums">Version {__APP_VERSION__}</p>
    </div>
  )
}
