import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import {
  MemoryRouter,
  useLocation,
  useNavigate,
  type Location,
  type NavigateFunction,
} from 'react-router'
import App from '@/App'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { APP_SCROLL_ID } from '@/lib/dom'
import { useProgress } from '@/store/progress'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => useProgress.getState().reset())

it('renders the route with the first step open', () => {
  renderAt('/')
  expect(
    screen.getByRole('heading', { level: 1, name: /tactics ogre.*recruitment tracker/i }),
  ).toBeInTheDocument()
  expect(screen.getByText('Law route + CODA I')).toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: /canopus/i })).toBeInTheDocument()
})

it('titles the tab after the current page', () => {
  renderAt('/roster')
  expect(document.title).toMatch(/^Roster · /)
})

const unitCounter = (n: number) =>
  screen.getByText(
    (_, el) => el?.tagName === 'P' && new RegExp(`^${n}/\\d+ units$`).test(el.textContent ?? ''),
  )

it('checking a recruit task updates the unit counter', () => {
  renderAt('/')
  expect(unitCounter(0)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('checkbox', { name: /canopus/i }))
  expect(unitCounter(1)).toBeInTheDocument()
})

it('strikes out a recruited unit and greys their portrait', () => {
  renderAt('/')
  const checkbox = screen.getByRole('checkbox', { name: /canopus/i })
  const card = checkbox.closest('article')!
  const name = card.querySelector('h4')!
  const portrait = card.querySelector('img')!.parentElement!
  expect(name).not.toHaveClass('line-through')
  expect(portrait).not.toHaveClass('grayscale')
  fireEvent.click(checkbox)
  expect(name).toHaveClass('line-through')
  expect(portrait).toHaveClass('grayscale')
})

it('lines up the nine dragons in the Chapter 3 Law intro', () => {
  renderAt('/')
  const section = screen.getByRole('region', { name: 'Chapter 3 · Law' })
  expect(section.querySelectorAll('img[src*="dragon-"]')).toHaveLength(9)
})

it('puts a sprite on the Hydra tip', () => {
  renderAt('/')
  const tip = screen.getByText(/shows up in this Port Omish battle/).closest('div')!
  expect(tip.querySelector('img[src*="dragon-hydra"]')).toBeInTheDocument()
})

it('stands Hobyrim beside the prerequisite that names him', () => {
  renderAt('/')
  const prereq = screen.getByText('Hobyrim must have at least 50 Loyalty.', { exact: false })
  expect(prereq.closest('p')!.querySelector('img[src*="person-hobyrim"]')).toBeInTheDocument()
})

it('shows each orb with its dragon', () => {
  renderAt('/side-quests')
  fireEvent.click(screen.getByRole('button', { name: /orbs for deneb/i }))
  const card = screen.getByText('Inferno Orb').closest('label')!
  expect(card.querySelector('img[src*="dragon-red"]')).toBeInTheDocument()
})

it('links the Chaos Frame note to the Death March side quest', () => {
  renderAt('/')
  fireEvent.click(screen.getByRole('button', { name: /step 4/i }))
  const link = screen.getByRole('link', { name: 'Death March' })
  expect(link).toHaveAttribute('href', '/side-quests#death-march')
  fireEvent.click(link)
  // Only the linked group is open: its tasks are on screen, the orb grid is not.
  expect(screen.getByText('remove all their equipment')).toBeInTheDocument()
  expect(screen.queryByText('Inferno Orb')).not.toBeInTheDocument()
})

it.each(['/', '/roster', '/side-quests', '/loot', '/credits'])(
  'lets no image on %s be dragged',
  (path) => {
    renderAt(path)
    const images = [...document.querySelectorAll('img')]
    expect(images.length).toBeGreaterThan(0)
    for (const img of images) expect(img).toHaveAttribute('draggable', 'false')
  },
)

it('renders the roster and side quests', () => {
  renderAt('/roster')
  expect(screen.getByRole('button', { name: /ozma/i })).toBeInTheDocument()
  renderAt('/side-quests')
  expect(screen.getByText('Orbs for Deneb')).toBeInTheDocument()
})

it('lists a unit’s lead-up steps in their roster sheet, grouped by section', () => {
  renderAt('/roster')
  fireEvent.click(screen.getByRole('button', { name: /ravness/i }))
  const sheet = screen.getByRole('dialog')
  // Three Chapter 2 steps and the Coritanae report come before the recruit task itself.
  expect(sheet.querySelectorAll('article')).toHaveLength(5)
  expect(sheet).toHaveTextContent('Step 1 · Chapter 2 · Law')
  expect(sheet).toHaveTextContent('Step 1 · Chapter 3 · Law')
  expect(sheet).toHaveTextContent('Ravness Loxaerion captured')
  expect(sheet).toHaveTextContent('Lord of Coritanae Missing')

  // Ticking a lead-up step doesn't recruit her; ticking the recruit task does.
  const boxes = [...sheet.querySelectorAll<HTMLElement>('[role="checkbox"]')]
  fireEvent.click(boxes[0])
  expect(useProgress.getState().checked).toEqual({ 'law-ch2-ravness-balmamusa': true })
  expect(sheet).not.toHaveTextContent('Joined')
  fireEvent.click(boxes.at(-1)!)
  expect(sheet).toHaveTextContent('Joined')
})

describe('the roster’s address', () => {
  /** Stands in for the browser's Back button and address bar. */
  let navigate: NavigateFunction
  let location: Location
  function Probe() {
    navigate = useNavigate()
    location = useLocation()
    return null
  }
  const renderRoster = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Probe />
        <App />
      </MemoryRouter>,
    )

  it('keeps the filters, leaving the defaults out', () => {
    renderRoster('/roster')
    fireEvent.click(screen.getByRole('radio', { name: 'Missing' }))
    expect(location.search).toBe('?status=missing')
    fireEvent.click(screen.getByRole('radio', { name: 'Chaos' }))
    expect(location.search).toBe('?status=missing&route=chaos')
    // Cressida is Chaos only; Ozma is Law only.
    expect(screen.getByRole('button', { name: /cressida/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /ozma/i })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'All' }))
    expect(location.search).toBe('?route=chaos')
  })

  it('starts from the filters in a link', () => {
    renderRoster('/roster?status=recruited&route=law')
    expect(screen.getByRole('radio', { name: 'Recruited' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Law' })).toBeChecked()
    expect(screen.getByText(/no units match these filters yet/i)).toBeInTheDocument()
  })

  it('opens a unit from the grid, and Back closes the sheet without leaving the page', () => {
    renderRoster('/roster?status=missing')
    fireEvent.click(screen.getByRole('button', { name: /ozma/i }))
    expect(screen.getByRole('dialog', { name: 'Ozma' })).toBeInTheDocument()
    expect(location.search).toBe('?status=missing&unit=ozma')
    act(() => void navigate(-1))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(location.pathname + location.search).toBe('/roster?status=missing')
  })

  it('closes a sheet it opened by stepping back, so Back never opens it again', () => {
    renderRoster('/roster')
    fireEvent.click(screen.getByRole('button', { name: /ozma/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(location.search).toBe('')
    // The sheet's entry is ahead of this one now, not behind it.
    act(() => void navigate(1))
    expect(screen.getByRole('dialog', { name: 'Ozma' })).toBeInTheDocument()
  })

  it('opens a linked unit, and closes onto the grid', () => {
    renderRoster('/roster?unit=ravness')
    const sheet = screen.getByRole('dialog', { name: 'Ravness' })
    fireEvent.keyDown(sheet, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(location.pathname + location.search).toBe('/roster')
    expect(screen.getByRole('button', { name: /ravness/i })).toBeInTheDocument()
  })

  it('ignores a unit or a filter it doesn’t know', () => {
    renderRoster('/roster?unit=nobody&status=sideways')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
    expect(screen.getByRole('button', { name: /ozma/i })).toBeInTheDocument()
  })
})

describe('when a page throws', () => {
  function Boom(): never {
    throw new Error('boom')
  }
  const renderBroken = () =>
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    )

  beforeEach(() => {
    // React reports the error it caught; the test means it to happen.
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('says so and offers a reload, in place of a blank page', () => {
    renderBroken()
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    // Nothing is ticked, so there is nothing to back up.
    expect(screen.queryByRole('button', { name: 'Save a backup' })).not.toBeInTheDocument()
  })

  it('saves a backup of what is in storage', async () => {
    useProgress.getState().setChecked('canopus', true)
    useProgress.getState().setChecked('jeunan', true)
    // jsdom has no blob URLs, and a click on a download link goes nowhere.
    const blobs: Blob[] = []
    URL.createObjectURL = (blob: Blob) => (blobs.push(blob), 'blob:backup')
    URL.revokeObjectURL = () => {}
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    renderBroken()
    expect(screen.getByRole('alert')).toHaveTextContent('2 tasks ticked')
    fireEvent.click(screen.getByRole('button', { name: 'Save a backup' }))
    expect(await screen.findByText('Backup saved.')).toBeInTheDocument()
    expect(click).toHaveBeenCalledOnce()
    expect(JSON.parse(await blobs[0].text()).checked).toEqual(['canopus', 'jeunan'])
  })
})

it('renders the credits', () => {
  renderAt('/credits')
  expect(screen.getByRole('link', { name: /spriters resource/i })).toBeInTheDocument()
})

describe('the loot page', () => {
  /** The tables load with the page, so everything on it is awaited. */
  const search = () => screen.findByRole('searchbox', { name: /search the loot tables/i })

  it('opens from the nav, by floor, with every dungeon listed', async () => {
    renderAt('/')
    fireEvent.click(screen.getAllByRole('link', { name: 'Loot' })[0])
    expect(await search()).toBeInTheDocument()
    expect(document.title).toMatch(/^Loot · /)
    for (const name of ['Palace of the Dead', 'San Bronsa', 'Shrines', 'Pirate’s Graveyard'])
      expect(screen.getByRole('region', { name })).toBeInTheDocument()
    expect(screen.getByText('254 battles')).toBeInTheDocument()
    // A battle is a block of table rows: each drop, who carries it, their tile,
    // then the rate, with nothing to open or press but the item's name, and no ore or pumpkins.
    const b64 = screen.getByRole('heading', { name: 'B64' }).closest('tbody')!
    expect(b64).toHaveTextContent(/grab Boreas here/)
    expect(b64).toHaveTextContent(
      'Relic: BoreasIncubus18,735%Gryphon18,12Cockatrice14,14Cyclops13,0',
    )
    expect(b64).not.toHaveTextContent('Krystallos Ore')
    expect(b64.querySelectorAll('button')).toHaveLength(0)
    const [item, rate] = [...b64.querySelectorAll('[rowspan="4"]')]
    expect([item.textContent, rate.textContent]).toEqual(['Relic: Boreas', '35%'])
    // The name is a real link to the item's drawer, so it opens in a new tab too.
    expect(within(item as HTMLElement).getByRole('link', { name: 'Boreas' })).toHaveAttribute(
      'href',
      '/loot?item=boreas',
    )
    // The item heads the rows it spans, and no more.
    expect(item).toHaveAttribute('scope', 'row')
    // Battles sit under their area's heading, or straight under the dungeon's where it has one.
    expect(screen.getByRole('heading', { name: 'B64', level: 4 })).toBeInTheDocument()
    const graveyard = screen.getByRole('region', { name: 'Pirate’s Graveyard' })
    expect(within(graveyard).getAllByRole('heading', { level: 3 })[0]).toHaveTextContent(
      'Cape of Spite',
    )
    expect(within(graveyard).queryAllByRole('heading', { level: 4 })).toHaveLength(0)
    // Only equipment opens a drawer: a classmark's name is plain text.
    expect(within(graveyard).getAllByText('Footsoldier’s Mark')[0].closest('a')).toBeNull()
    // The cell is coloured for what the item is, and the chips above are the key.
    expect(item).toHaveClass('bg-loot-relic')
    expect(
      screen.getByRole('button', { name: 'Relics' }).querySelector('.bg-loot-relic'),
    ).not.toBeNull()
    expect(
      screen
        .getAllByRole('columnheader')
        .slice(0, 4)
        .map((th) => th.textContent),
    ).toEqual(['Item', 'Enemy', 'Tile', 'Rate'])
  })

  it('narrows to the battles a search matches', async () => {
    renderAt('/loot')
    fireEvent.change(await search(), { target: { value: 'boreas' } })
    expect(await screen.findByText('4 drops in 1 battle')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'San Bronsa' })).not.toBeInTheDocument()
    const palace = screen.getByRole('region', { name: 'Palace of the Dead' })
    // The item once, beside the four enemies that carry it.
    expect(palace).toHaveTextContent('Relic: BoreasIncubus18,735%Gryphon18,12')
    expect(palace.querySelectorAll('mark')).toHaveLength(1)
    expect(palace).not.toHaveTextContent('Glass Pumpkin')
  })

  it('filters by dungeon and by kind of item', async () => {
    renderAt('/loot')
    await search()
    fireEvent.click(screen.getByRole('radio', { name: 'Shrines' }))
    expect(await screen.findByText('55 battles')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Palace of the Dead' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Recipes' }))
    const shrines = await screen.findByRole('region', { name: 'Shrines' })
    expect(shrines).toHaveTextContent('Fusil Enchiridion')
    expect(shrines).not.toHaveTextContent('Oracle’s Mark')
  })

  it('turns the tables round by item, best rate first', async () => {
    renderAt('/loot?q=holy+crown&view=item')
    const gear = await screen.findByRole('region', { name: 'Relics' })
    expect(gear).toHaveTextContent('Holy Crown')
    // Every place it drops has its rate in the last column, said once per place.
    const rates = [...gear.querySelectorAll('tbody td[rowspan]')].map((td) =>
      Number(/^(\d+)%$/.exec(td.textContent ?? '')?.[1]),
    )
    expect(rates.length).toBeGreaterThan(1)
    expect(rates).toEqual(rates.toSorted((a, b) => b - a))
  })

  it('offers a way back to the top once scrolled', async () => {
    renderAt('/loot')
    await search()
    const button = screen.getByRole('button', { name: 'Back to top' })
    expect(button).toHaveAttribute('inert')
    const main = document.getElementById(APP_SCROLL_ID)!
    act(() => {
      main.scrollTop = 3000
      fireEvent.scroll(main)
    })
    expect(button).not.toHaveAttribute('inert')
    fireEvent.click(button)
    expect(main.scrollTop).toBe(0)
  })

  it('opens an item’s drawer from its name, and Escape closes it', async () => {
    renderAt('/loot?q=boreas')
    fireEvent.click(await screen.findByRole('link', { name: 'Boreas' }))
    const drawer = await screen.findByRole('dialog', { name: 'Boreas' })
    // The title takes the focus, so a screen reader starts with the item's name.
    expect(screen.getByRole('heading', { name: 'Boreas' })).toHaveFocus()
    expect(drawer).toHaveTextContent('Relic · 1H Axe')
    // Where to farm it comes first, before any scrolling.
    expect(drawer).toHaveTextContent('Best rate: 35% · PoTD B64 · Incubus')
    expect(drawer).toHaveTextContent('ATK')
    expect(within(drawer).getByRole('heading', { name: /where it drops/i })).toBeInTheDocument()
    fireEvent.keyDown(drawer, { key: 'Escape' })
    expect(await screen.findByText('4 drops in 1 battle')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    // The search survives the trip.
    expect(await search()).toHaveValue('boreas')
  })

  it('taps through the pieces of a set in place, and closes in one step', async () => {
    renderAt('/loot?q=ogre+blade')
    fireEvent.click((await screen.findAllByRole('link', { name: 'Ogre Blade' }))[0])
    const drawer = await screen.findByRole('dialog', { name: 'Ogre Blade' })
    expect(drawer).toHaveTextContent('Unique · 2H Sword · Ogre set')
    // The open piece isn't a link; the others that drop are.
    expect(within(drawer).queryByRole('link', { name: 'Ogre Blade' })).not.toBeInTheDocument()
    // Every number in its fixed place, as the game's item window has them, "none" where the
    // item has nothing.
    const stats = within(within(drawer).getByRole('region', { name: 'Stats' }))
    const stat = (name: string) => stats.getByText(name).nextElementSibling?.textContent?.trim()
    expect([stat('ATK'), stat('DEF'), stat('AVD'), stat('WEIGHT')]).toEqual([
      '127',
      'none',
      '−5',
      '11',
    ])
    fireEvent.click(within(drawer).getByRole('link', { name: 'Ogre Shield' }))
    expect(await screen.findByRole('dialog', { name: 'Ogre Shield' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ogre Shield' })).toHaveFocus()
    // The new item takes the last one's place: there is no stepping back through them.
    expect(screen.queryByRole('button', { name: 'Ogre Blade' })).not.toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Ogre Helm' }))
    await screen.findByRole('dialog', { name: 'Ogre Helm' })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(await screen.findByText(/drops? in \d+ battles?/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens a linked item, and closes onto the tables', async () => {
    renderAt('/loot?item=aegis')
    const drawer = await screen.findByRole('dialog', { name: 'Aegis' })
    expect(within(drawer).getByRole('heading', { name: 'Bonus' })).toBeInTheDocument()
    expect(within(drawer).getByRole('heading', { name: 'Resistance' })).toBeInTheDocument()
    expect(within(drawer).getByText('Golem').nextElementSibling).toHaveTextContent('15')
    // It drops only in the Palace, so the column says so once and the rows give the floor.
    expect(within(drawer).getByRole('columnheader', { name: 'PoTD' })).toBeInTheDocument()
    // The best place carries the tables' star.
    expect(
      within(drawer).getByRole('rowheader', { name: /^Best rate anywhere:\s+B112$/ }),
    ).toBeInTheDocument()
    expect(drawer).toHaveTextContent('Best rate: 40% · PoTD B112 · Basilisk · 1 of 6 places')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(await screen.findByText('254 battles')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('says what each effect does, and how many uses a battle', async () => {
    renderAt('/loot?item=sparkguard-boots')
    const boots = await screen.findByRole('dialog', { name: 'Sparkguard Boots' })
    const effects = within(within(boots).getByRole('region', { name: 'Effects' }))
    expect(effects.getByText('Lavawalk')).toHaveTextContent(
      'Lets the wearer walk on and stop on lava.',
    )
    expect(effects.getByText('Swiftfoot I')).toHaveTextContent('+1 Move.')
    cleanup()
    renderAt('/loot?item=yama')
    const yama = await screen.findByRole('dialog', { name: 'Yama' })
    expect(yama).toHaveTextContent('Firestorm II (3 uses a battle)')
  })

  it('says when an item link is out of date', async () => {
    // Only equipment has a drawer, and a material's link says so.
    renderAt('/loot?item=orichalcum')
    const material = await screen.findByRole('dialog', { name: 'Orichalcum' })
    expect(material).toHaveTextContent('Orichalcum isn’t equipment, so it has no item window.')
    cleanup()
    renderAt('/loot?item=no-such-thing')
    expect(await screen.findByText('That item link is out of date.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show all loot' }))
    expect(await screen.findByText('254 battles')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('says when nothing matches, and clears', async () => {
    renderAt('/loot?q=zzzz')
    expect(await screen.findByText(/nothing in the tables matches/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /clear search and filters/i }))
    expect(await screen.findByText('254 battles')).toBeInTheDocument()
    expect(await search()).toHaveValue('')
  })
})
