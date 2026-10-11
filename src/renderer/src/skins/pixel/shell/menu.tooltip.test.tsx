// Standalone Menu tooltip: no stale coords/placement across Compact->Tight->Full->Compact.
import { act, fireEvent, screen } from '@testing-library/react'
import { useEffect, useState } from 'react'
import { describe, expect, it } from 'vitest'
import { renderWithCore } from '@renderer/data/testing'
import { FrameLayoutContext } from '../../FrameLayout'
import type { FrameTier } from '../../FrameLayout'
import { Menu } from './Menu'

function Harness({
  onReady
}: {
  onReady: (set: (t: FrameTier) => void) => void
}): React.JSX.Element {
  const [tier, set] = useState<FrameTier>('compact')
  useEffect(() => {
    onReady(set)
  }, [onReady])
  return (
    <FrameLayoutContext.Provider
      value={{
        tier,
        short: false,
        goals: null,
        railStatusTarget: null,
        setRailStatusTarget: () => {}
      }}
    >
      <Menu
        nav={
          <a href="#/x" data-label="Extra">
            Extra
          </a>
        }
      />
    </FrameLayoutContext.Provider>
  )
}

describe('standalone Menu tooltip across tiers', () => {
  it('clears on tier changes and only reopens on real hover/focus', () => {
    let setTier: (t: FrameTier) => void = () => {}
    renderWithCore(
      <Harness
        onReady={(set) => {
          setTier = set
        }}
      />
    )
    const get = (): HTMLElement => screen.getByRole('link')
    act(() => {
      fireEvent.mouseOver(get())
    })
    expect(screen.getByTestId('nav-tooltip')).toHaveAttribute('data-placement', 'right')

    act(() => {
      setTier('tight')
    })
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
    expect(get()).not.toHaveAttribute('aria-describedby')
    act(() => {
      fireEvent.focus(get())
    })
    expect(screen.getByTestId('nav-tooltip')).toHaveAttribute('data-placement', 'down')

    act(() => {
      setTier('full')
    })
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
    act(() => {
      setTier('compact')
    })
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
    expect(get()).not.toHaveAttribute('aria-describedby')

    act(() => {
      fireEvent.mouseOver(get())
    })
    expect(screen.getByTestId('nav-tooltip')).toHaveAttribute('data-placement', 'right')
    act(() => {
      fireEvent.keyDown(get(), { key: 'Escape' })
    })
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
  })
})
