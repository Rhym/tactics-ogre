import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '@/App'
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

it.each(['/', '/roster', '/side-quests', '/credits'])('lets no image on %s be dragged', (path) => {
  renderAt(path)
  const images = [...document.querySelectorAll('img')]
  expect(images.length).toBeGreaterThan(0)
  for (const img of images) expect(img).toHaveAttribute('draggable', 'false')
})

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

it('renders the credits', () => {
  renderAt('/credits')
  expect(screen.getByRole('link', { name: /spriters resource/i })).toBeInTheDocument()
})
