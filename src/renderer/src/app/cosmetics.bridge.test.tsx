// Cosmetics bridge: prefs + credits -> effective look -> SkinProvider context.
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { CosmeticsSelection } from '@shared/cosmetics'
import { SkinProvider, useSkin } from '@renderer/skins'
import { usePrefs } from '@renderer/data'
import { renderWithCore, settle } from '@renderer/data/testing'
import { useEffectiveCosmetics } from './useCosmetics'

const lookOf = (id: string): CosmeticsSelection =>
  JSON.parse(screen.getByTestId(id).textContent ?? '') as CosmeticsSelection

function Probe(): React.JSX.Element {
  const look = useEffectiveCosmetics()
  const [prefs, update] = usePrefs()
  return (
    <div>
      <p data-testid="look">{JSON.stringify(look)}</p>
      <p data-testid="stored">{prefs.avatarAccessory}</p>
      <button onClick={() => void update({ avatarFace: 'masked' })}>face</button>
    </div>
  )
}

function Ctx(): React.JSX.Element {
  const s = useSkin()
  return <p data-testid="ctx">{JSON.stringify(s.cosmetics ?? null)}</p>
}

describe('cosmetics bridge', () => {
  it('locked accessory resolves to none; the stored choice stays; prefs changes flow', async () => {
    const { core } = renderWithCore(<Probe />, {
      prefs: { avatarAccessory: 'amethyst-orbit' }
    })
    expect(lookOf('look').accessory).toBe('none')
    expect(screen.getByTestId('stored').textContent).toBe('amethyst-orbit')
    await settle(() => screen.getByText('face').click())
    expect(lookOf('look').face).toBe('masked')
    expect(core.transport).toBeDefined()
  })
  it('free accessory is kept', () => {
    renderWithCore(<Probe />, { prefs: { avatarAccessory: 'cloth-knot' } })
    expect(lookOf('look').accessory).toBe('cloth-knot')
  })
  it('SkinProvider carries the look in context; no prop means legacy null', () => {
    const look = { face: 'calm', hair: 'tied', skin: 'deep', accessory: 'none' } as const
    const { rerender } = renderWithCore(
      <SkinProvider skin="pixel" cosmetics={look}>
        <Ctx />
      </SkinProvider>
    )
    expect(lookOf('ctx')).toEqual(look)
    rerender(
      <SkinProvider skin="pixel">
        <Ctx />
      </SkinProvider>
    )
    expect(screen.getByTestId('ctx').textContent).toBe('null')
  })
})
