// Character section: free choices persist, accessories unlock from saved practice days, honest save states.
import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { err } from '@shared/result'
import { ACCESSORY_IDS } from '@shared/cosmetics'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle,
  TEST_NOW
} from '@renderer/data/testing'
import { useCore, usePrefs, type Core } from '@renderer/data'
import { useEffect } from 'react'
import { CharacterSection } from './newCharacter'

const creditsOf = (): number =>
  Number(/\d+/.exec(screen.getByTestId('character-credits').textContent ?? '')?.[0])
const probed: { core: Core | null } = { core: null }
function CoreProbe(): null {
  const core = useCore()
  useEffect(() => {
    probed.core = core
  })
  return null
}
const storedOf = (): Record<string, unknown> =>
  JSON.parse(screen.getByTestId('stored').textContent ?? '{}') as Record<string, unknown>
function Probe(): React.JSX.Element {
  const [prefs] = usePrefs()
  return <p data-testid="stored">{JSON.stringify(prefs)}</p>
}

describe('Character section', () => {
  it('shows six faces, four hairs, three skins and every accessory with its state', () => {
    renderWithCore(<CharacterSection />)
    expect(screen.getAllByTestId(/^character-face-/)).toHaveLength(6)
    expect(within(screen.getByTestId('character-hair')).getAllByRole('option')).toHaveLength(4)
    expect(within(screen.getByTestId('character-skin')).getAllByRole('option')).toHaveLength(3)
    for (const id of ACCESSORY_IDS) expect(screen.getByTestId(`character-acc-${id}`)).toBeTruthy()
    expect(creditsOf()).toBe(0)
    expect(screen.getByTestId('character-acc-none').getAttribute('data-state')).toBe('equipped')
    expect(screen.getByTestId('character-acc-leaf-pin').getAttribute('data-state')).toBe('locked')
    expect(screen.getByTestId('character-equip-leaf-pin')).toHaveProperty('disabled', true)
    expect(screen.getByTestId('character-equip-cloth-knot')).toHaveProperty('disabled', false)
  })

  it('a face, hair and skin choice persists and shows Saved only after the change', async () => {
    const core = createTestCore()
    renderWithCore(
      <>
        <Probe />
        <CharacterSection />
      </>,
      { core }
    )
    expect(screen.queryByTestId('character-saved')).toBeNull()
    await settle(() => screen.getByTestId('character-face-masked').click())
    await userEvent.selectOptions(screen.getByTestId('character-hair'), 'curly')
    await userEvent.selectOptions(screen.getByTestId('character-skin'), 'deep')
    await settle()
    expect(storedOf()).toMatchObject({
      avatarFace: 'masked',
      avatarHair: 'curly',
      avatarSkin: 'deep'
    })
    expect(screen.getByTestId('character-saved')).toBeTruthy()
  })

  it('previewing a locked accessory never equips it; equipping a free one does', async () => {
    const core = createTestCore()
    renderWithCore(<CharacterSection />, { core })
    await settle(() => screen.getByTestId('character-try-crystal-star').click())
    expect(screen.getByTestId('character-preview-label').textContent).toContain('Crystal star')
    expect(screen.queryByTestId('character-saved')).toBeNull()
    await settle(() => screen.getByTestId('character-equip-cloth-knot').click())
    expect(screen.getByTestId('character-acc-cloth-knot').getAttribute('data-state')).toBe(
      'equipped'
    )
    expect(screen.getByTestId('character-acc-crystal-star').getAttribute('data-state')).toBe(
      'locked'
    )
  })

  it('a stored locked accessory is kept but not worn, with a note', () => {
    renderWithCore(<CharacterSection />, { prefs: { avatarAccessory: 'amethyst-orbit' } })
    expect(screen.getByTestId('character-acc-none').getAttribute('data-state')).toBe('equipped')
    expect(screen.getByTestId('character-locked-kept')).toBeTruthy()
  })

  it('None can clear a stored locked accessory', async () => {
    const core = createTestCore({ prefs: { avatarAccessory: 'amethyst-orbit' } })
    renderWithCore(
      <>
        <Probe />
        <CharacterSection />
      </>,
      { core }
    )
    expect(screen.getByTestId('character-equip-none')).toHaveProperty('disabled', false)
    await settle(() => screen.getByTestId('character-equip-none').click())
    expect(storedOf()).toMatchObject({
      avatarAccessory: 'none'
    })
    expect(screen.queryByTestId('character-locked-kept')).toBeNull()
    expect(screen.getByTestId('character-equip-none')).toHaveProperty('disabled', true)
  })

  it('several short saved sessions on one practice day add up to one credit', async () => {
    const core = createTestCore()
    renderWithCore(<CharacterSection />, { core })
    await settle(() => core.dispatch({ t: 'mastery.create', title: 'Piano', lang: 'en' }))
    const nodeId = [...core.store.state().nodes.keys()][0]
    await settle(async () => {
      for (let i = 0; i < 3; i++) {
        await core.dispatch({
          t: 'session.addManual',
          nodeId,
          startedAt: TEST_NOW - (i + 1) * 3_600_000,
          durationSec: 360
        })
      }
    })
    expect(creditsOf()).toBe(1)
  })

  it('credits follow the saved records: deleting a practice day lowers them, restoring brings it back', async () => {
    const core = createTestCore({ demo: true })
    renderWithCore(<CharacterSection />, { core })
    const before = creditsOf()
    expect(before).toBeGreaterThan(60)
    expect(screen.getByTestId('character-all')).toBeTruthy()
    const all = [...core.store.state().sessions.values()]
    const dayOf = (t: number): number => Math.floor(t / 86_400_000)
    const last = dayOf(Math.max(...all.map((s) => s.startedAt)))
    const ids = all.filter((s) => dayOf(s.startedAt) === last).map((s) => s.id)
    await settle(async () => {
      for (const id of ids) await core.dispatch({ t: 'session.delete', id })
    })
    expect(creditsOf()).toBe(before - 1)
    await settle(async () => {
      for (const id of ids) await core.dispatch({ t: 'session.restore', id })
    })
    expect(creditsOf()).toBe(before)
  })

  it('a failed save shows an alert and never Saved', async () => {
    const core = createTestCore()
    renderWithCore(<CharacterSection />, { core })
    vi.spyOn(core.transport, 'invoke').mockResolvedValue(err('INTERNAL'))
    await settle(() => screen.getByTestId('character-face-calm').click())
    expect(screen.getByTestId('character-failed').getAttribute('role')).toBe('alert')
    expect(screen.queryByTestId('character-saved')).toBeNull()
  })

  it('headwear is a free toggle: stored as none, and the other choices stay', async () => {
    const core = createTestCore()
    renderWithCore(
      <>
        <Probe />
        <CharacterSection />
      </>,
      { core }
    )
    const sel = screen.getByTestId<HTMLSelectElement>('character-headwear')
    expect(
      within(sel)
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual(['Outfit headwear', 'No headwear'])
    expect(sel.value).toBe('rank')
    const before = storedOf()
    await userEvent.selectOptions(sel, 'none')
    await settle()
    const after = storedOf()
    expect(after).toEqual({ ...before, avatarHeadwear: 'none' })
    expect(screen.getByTestId('character-saved')).toBeTruthy()
    expect(creditsOf()).toBe(0) // costs and credits are untouched
    await userEvent.selectOptions(sel, 'rank')
    await settle()
    expect(storedOf().avatarHeadwear).toBe('rank')
  })

  it('Remove all takes off headwear and a locked stored accessory only', async () => {
    const core = createTestCore({
      prefs: {
        avatarFace: 'masked',
        avatarHair: 'curly',
        avatarSkin: 'deep',
        avatarAccessory: 'amethyst-orbit'
      }
    })
    renderWithCore(
      <>
        <Probe />
        <CharacterSection />
      </>,
      { core }
    )
    const before = storedOf()
    const btn = screen.getByTestId('character-remove-all')
    expect(btn).toHaveProperty('disabled', false)
    await settle(() => btn.click())
    expect(storedOf()).toEqual({
      ...before,
      avatarHeadwear: 'none',
      avatarAccessory: 'none'
    })
    expect(screen.getByTestId<HTMLSelectElement>('character-headwear').value).toBe('none')
    expect(screen.queryByTestId('character-locked-kept')).toBeNull()
    expect(screen.getByTestId('character-remove-all')).toHaveProperty('disabled', true)
    expect(creditsOf()).toBe(0)
  })

  it('a stored none headwear shows as none and persists across a remount', () => {
    const core = createTestCore({ prefs: { avatarHeadwear: 'none' } })
    const first = renderWithCore(<CharacterSection />, { core })
    expect(screen.getByTestId<HTMLSelectElement>('character-headwear').value).toBe('none')
    first.unmount()
    renderWithCore(<CharacterSection />, { core })
    expect(screen.getByTestId<HTMLSelectElement>('character-headwear').value).toBe('none')
  })

  it('an unrelated preference patch leaves headwear as it was', async () => {
    const core = createTestCore({ prefs: { avatarHeadwear: 'none' } })
    renderWithCore(
      <>
        <Probe />
        <CharacterSection />
      </>,
      { core }
    )
    await settle(() => screen.getByTestId('character-face-calm').click())
    expect(storedOf()).toMatchObject({
      avatarFace: 'calm',
      avatarHeadwear: 'none'
    })
  })

  it('a failed headwear save is honest, and the controls lock when read-only', async () => {
    const core = createTestCore()
    renderWithCore(
      <>
        <CoreProbe />
        <CharacterSection />
      </>,
      { core }
    )
    vi.spyOn(core.transport, 'invoke').mockResolvedValue(err('INTERNAL'))
    await userEvent.selectOptions(screen.getByTestId('character-headwear'), 'none')
    await settle()
    expect(screen.getByTestId('character-failed').getAttribute('role')).toBe('alert')
    expect(screen.queryByTestId('character-saved')).toBeNull()
    await settle(() => probed.core?.mirror.setState({ readonly: true }))
    expect(screen.getByTestId('character-headwear')).toHaveProperty('disabled', true)
    expect(screen.getByTestId('character-remove-all')).toHaveProperty('disabled', true)
    expect(screen.getByTestId('character-readonly')).toBeTruthy()
  })

  it('has Chinese copy and no axe violations', async () => {
    const { container } = renderWithCore(<CharacterSection />, { lang: 'zh-CN', demo: true })
    expect(screen.getByRole('heading', { name: '角色' })).toBeTruthy()
    expect(screen.getByTestId('character-face-masked').textContent).toContain('蒙面')
    expect(screen.getByTestId('character-rule').textContent).toContain('15 分钟')
    expect(screen.getByTestId('character-remove-all').textContent).toBe('全部卸下')
    expect(
      within(screen.getByTestId('character-headwear'))
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual(['装束头饰', '不佩戴头饰'])
    await expectNoAxeViolations(container)
  })
})
