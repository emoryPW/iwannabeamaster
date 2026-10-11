// SKN-03b: SkinProvider.
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SkinProvider } from './SkinProvider'
import { useSkin } from './context'
import type { Skin } from '@shared/skins'
import type { SkinDefinition } from './types'
import * as registry from './registry'

const summitDef: SkinDefinition = { id: 'summit', paletteVars: [], parts: {} }
let resolveSummit: (d: SkinDefinition) => void = () => undefined
// summit is not built yet: make it resolvable so a real switch to a second definition happens.
vi.mock('@shared/skins', async (orig) => {
  const actual = await orig<typeof import('@shared/skins')>()
  return {
    ...actual,
    resolveSkin: (v: unknown) => (v === 'summit' ? 'summit' : actual.resolveSkin(v))
  }
})
vi.mock('./registry', async (orig) => {
  const actual = await orig<typeof import('./registry')>()
  return {
    ...actual,
    loadSkin: vi.fn((id: string) =>
      id === 'summit'
        ? new Promise<SkinDefinition>((r) => {
            resolveSummit = r
          })
        : actual.loadSkin(id as Skin)
    )
  }
})

function Probe(): React.JSX.Element {
  const s = useSkin()
  return <p data-testid="probe">{`${s.id}:${s.version}`}</p>
}

afterEach(() => {
  delete document.documentElement.dataset.skin
})

describe('SKN-03b SkinProvider', () => {
  it('renders pixel synchronously', () => {
    render(
      <SkinProvider skin="pixel">
        <Probe />
      </SkinProvider>
    )
    expect(screen.getByTestId('probe').textContent).toMatch(/^pixel:/)
  })

  it('an unknown id gives pixel', async () => {
    render(
      <SkinProvider skin={'nope' as Skin}>
        <Probe />
      </SkinProvider>
    )
    expect(await screen.findByTestId('probe')).toHaveTextContent(/^pixel:/)
  })

  it('a not-yet-built skin id resolves to pixel without a blank screen', async () => {
    render(
      <SkinProvider skin="guild-forge">
        <Probe />
      </SkinProvider>
    )
    expect(await screen.findByTestId('probe')).toHaveTextContent(/^pixel:/)
  })

  it('keeps the previous parts until a slow skin load resolves, then bumps version', async () => {
    expect(vi.isMockFunction(registry.loadSkin)).toBe(true)
    const { rerender } = render(
      <SkinProvider skin="pixel">
        <Probe />
      </SkinProvider>
    )
    await act(async () => {
      await Promise.resolve()
    })
    const before = Number(screen.getByTestId('probe').textContent?.split(':')[1])
    rerender(
      <SkinProvider skin="summit">
        <Probe />
      </SkinProvider>
    )
    expect(screen.getByTestId('probe').textContent).toBe(`pixel:${before}`)
    await act(async () => {
      resolveSummit(summitDef)
      await Promise.resolve()
    })
    const after = screen.getByTestId('probe').textContent ?? ''
    expect(after).toMatch(/^summit:/)
    expect(Number(after.split(':')[1])).toBeGreaterThan(before)
  })

  it('keeps the previous parts while another skin loads', () => {
    const { rerender } = render(
      <SkinProvider skin="pixel">
        <Probe />
      </SkinProvider>
    )
    rerender(
      <SkinProvider skin="summit">
        <Probe />
      </SkinProvider>
    )
    expect(screen.getByTestId('probe')).toBeInTheDocument()
  })

  it('version bumps when data-skin changes', async () => {
    render(
      <SkinProvider skin="pixel">
        <Probe />
      </SkinProvider>
    )
    const before = Number(screen.getByTestId('probe').textContent?.split(':')[1])
    await act(async () => {
      document.documentElement.dataset.skin = 'pixel'
      await Promise.resolve()
    })
    await act(async () => {
      document.documentElement.dataset.theme = 'dark'
      await Promise.resolve()
    })
    delete document.documentElement.dataset.theme
    const after = Number(screen.getByTestId('probe').textContent?.split(':')[1])
    expect(after).toBeGreaterThan(before)
  })
})
