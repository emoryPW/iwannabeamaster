import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  FrameLayoutContext,
  useFrameLayout,
  type FrameLayoutValue,
  type FrameTier
} from './index'

function Probe(): React.JSX.Element {
  const { tier, short, goals, railStatusTarget, setRailStatusTarget } = useFrameLayout()
  return (
    <div
      data-testid="probe"
      data-tier={tier ?? 'none'}
      data-short={String(short)}
      data-has-target={String(railStatusTarget !== null)}
    >
      <div data-testid="probe-goals">{goals}</div>
      <button
        type="button"
        data-testid="probe-call-setter"
        onClick={() => setRailStatusTarget(null)}
      >
        set
      </button>
    </div>
  )
}

describe('FrameLayout bridge', () => {
  it('provides safe fallback defaults without a provider', () => {
    render(<Probe />)
    const probe = screen.getByTestId('probe')
    expect(probe).toHaveAttribute('data-tier', 'none')
    expect(probe).toHaveAttribute('data-short', 'false')
    expect(probe).toHaveAttribute('data-has-target', 'false')
    expect(screen.getByTestId('probe-goals')).toBeEmptyDOMElement()
    expect(() => screen.getByTestId('probe-call-setter').click()).not.toThrow()
  })

  it('delivers provided tier, short flag, goals node, railStatusTarget and setter', () => {
    const targetEl = document.createElement('div')
    const setRailStatusTarget = vi.fn<(target: HTMLElement | null) => void>()
    const tiers: FrameTier[] = ['full', 'medium', 'compact', 'tight']

    for (const tier of tiers) {
      const value: FrameLayoutValue = {
        tier,
        short: tier === 'tight',
        goals: <span data-testid={`goals-${tier}`}>goal-node-{tier}</span>,
        railStatusTarget: targetEl,
        setRailStatusTarget
      }
      const { unmount } = render(
        <FrameLayoutContext.Provider value={value}>
          <Probe />
        </FrameLayoutContext.Provider>
      )
      const probe = screen.getByTestId('probe')
      expect(probe).toHaveAttribute('data-tier', tier)
      expect(probe).toHaveAttribute('data-short', String(tier === 'tight'))
      expect(probe).toHaveAttribute('data-has-target', 'true')
      expect(screen.getByTestId(`goals-${tier}`)).toHaveTextContent(`goal-node-${tier}`)
      screen.getByTestId('probe-call-setter').click()
      expect(setRailStatusTarget).toHaveBeenCalledWith(null)
      unmount()
    }
  })
})
