import { CoffeeIcon, ExternalLinkIcon } from 'lucide-react'
import { SectionBar } from '@/components/SectionBar'

interface Source {
  name: string
  detail: string
  /** Left out where the exact page isn't recorded yet. */
  url?: string
  /** A way to support the author, shown as its own link under the detail. */
  tip?: { label: string; url: string }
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
