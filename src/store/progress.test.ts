import { createBackup, parseBackup } from '@/lib/exportImport'
import { isUnitRecruited, STORAGE_KEY, useProgress } from '@/store/progress'

beforeEach(() => {
  localStorage.clear()
  useProgress.getState().reset()
})

describe('progress store', () => {
  it('toggles tasks on and off', () => {
    useProgress.getState().toggle('canopus')
    expect(useProgress.getState().checked).toEqual({ canopus: true })
    useProgress.getState().toggle('canopus')
    expect(useProgress.getState().checked).toEqual({})
  })

  it('persists to localStorage with a version', () => {
    useProgress.getState().setChecked('jeunan', true)
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(raw.version).toBe(1)
    expect(raw.state.checked).toEqual({ jeunan: true })
  })

  it('derives recruited units from any of their recruit tasks', () => {
    const { setChecked } = useProgress.getState()
    expect(isUnitRecruited(useProgress.getState().checked, 'hobyrim')).toBe(false)
    setChecked('chaos-hobyrim', true) // Hobyrim has Law, Neutral and Chaos recruit tasks
    expect(isUnitRecruited(useProgress.getState().checked, 'hobyrim')).toBe(true)
  })

  it('marks every unit on a shared recruit task', () => {
    useProgress.getState().setChecked('ganpp', true)
    const { checked } = useProgress.getState()
    for (const id of ['ganpp', 'obda', 'berda']) expect(isUnitRecruited(checked, id)).toBe(true)
  })
})

describe('what is in storage', () => {
  const store = (state: unknown) =>
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, version: 1 }))

  it('picks up another tab’s ticks, so this one can’t write over them', () => {
    useProgress.getState().setChecked('canopus', true)
    // The other tab ticks Jeunan too. The event reaches only the tabs that didn't write.
    store({ checked: { canopus: true, jeunan: true } })
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
    expect(useProgress.getState().checked).toEqual({ canopus: true, jeunan: true })

    useProgress.getState().setChecked('donnalto', true)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).state.checked).toEqual({
      canopus: true,
      jeunan: true,
      donnalto: true,
    })
  })

  it('leaves the page alone when some other key changes', () => {
    useProgress.getState().setChecked('canopus', true)
    store({ checked: {} })
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }))
    expect(useProgress.getState().checked).toEqual({ canopus: true })
  })

  it.each([null, 'canopus', ['canopus'], 7])('keeps going when `checked` is %j', async (bad) => {
    useProgress.getState().setChecked('canopus', true)
    store({ checked: bad })
    await useProgress.persist.rehydrate()
    expect(useProgress.getState().checked).toEqual({ canopus: true })
    expect(isUnitRecruited(useProgress.getState().checked, 'canopus')).toBe(true)
  })

  it('keeps going when nothing readable is stored', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1 }))
    await useProgress.persist.rehydrate()
    expect(useProgress.getState().checked).toEqual({})
  })
})

describe('backup round-trip', () => {
  it('export → reset → import restores progress exactly', () => {
    const { setChecked, reset, replace } = useProgress.getState()
    ;['canopus', 'xapan-ch2', 'dragon-hydra', 'temple-fire'].forEach((id) => setChecked(id, true))
    const before = useProgress.getState().checked
    const text = JSON.stringify(createBackup(before))

    reset()
    expect(useProgress.getState().checked).toEqual({})

    replace(parseBackup(text).checked)
    expect(useProgress.getState().checked).toEqual(before)
  })

  it('keeps known ids and reports unknown ones', () => {
    const text = JSON.stringify({
      ...createBackup({ canopus: true }),
      checked: ['canopus', 'nope'],
    })
    expect(parseBackup(text)).toEqual({ checked: ['canopus'], unknown: ['nope'] })
  })

  it('rejects junk and foreign files', () => {
    expect(() => parseBackup('not json')).toThrow(/valid JSON/)
    expect(() => parseBackup('{"hello":1}')).toThrow(/backup/)
  })
})
