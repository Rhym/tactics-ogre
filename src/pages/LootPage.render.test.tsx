import { fireEvent, render, screen } from '@testing-library/react'
import { memo, type ComponentProps } from 'react'
import { MemoryRouter } from 'react-router'
import App from '@/App'

/**
 * The tables are some two thousand rows, and the page re-renders whenever the address changes,
 * which opening and closing the item drawer does. This counts how often the tables render, with
 * the same memo semantics as the real ones, so a prop that stops being stable shows up here.
 */
const renders = vi.hoisted(() => ({ floor: 0 }))
vi.mock('@/components/loot/LootTables', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/components/loot/LootTables')>()
  const FloorView = memo(function CountedFloorView(props: ComponentProps<typeof real.FloorView>) {
    renders.floor++
    return <real.FloorView {...props} />
  })
  return { ...real, FloorView }
})

it('opens and closes an item’s drawer without rendering the tables again', async () => {
  render(
    <MemoryRouter initialEntries={['/loot']}>
      <App />
    </MemoryRouter>,
  )
  const link = (await screen.findAllByRole('link', { name: 'Boreas' }))[0]
  const settled = renders.floor
  expect(settled).toBeGreaterThan(0)

  fireEvent.pointerDown(link)
  fireEvent.click(link)
  await screen.findByRole('dialog', { name: 'Boreas' })
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  await screen.findByText('254 battles')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  expect(renders.floor).toBe(settled)
})
