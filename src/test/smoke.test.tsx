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

it('renders the roster and side quests', () => {
  renderAt('/roster')
  expect(screen.getByRole('button', { name: /ozma/i })).toBeInTheDocument()
  renderAt('/side-quests')
  expect(screen.getByText('Orbs for Deneb')).toBeInTheDocument()
})

it('renders the credits', () => {
  renderAt('/credits')
  expect(screen.getByRole('link', { name: /spriters resource/i })).toBeInTheDocument()
})
