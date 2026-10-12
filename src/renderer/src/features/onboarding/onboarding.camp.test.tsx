// ONB-08 hero preview, ONB-09 camp setup phase (steps, timing, Skip focus, Reduce Motion), planted seed.
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createI18n } from '@renderer/app/i18n'
import { createRouter } from '@renderer/app/router'
import { renderWithCore } from '@renderer/data/testing'
import { SkinProvider } from '@renderer/skins'
import { CelebrationArt } from '@renderer/skins/parts'
import OnboardingPage from './index'
import { Planting, PLANTING_MS, STEPS } from './Planting'

const router = createRouter({ routes: { onboarding: OnboardingPage } })
function App(): React.JSX.Element {
  return (
    <router.Provider>
      <router.Outlet />
    </router.Provider>
  )
}

beforeEach(() => {
  window.location.hash = '#/onboarding'
})
afterEach(() => {
  window.location.hash = ''
})

describe('ONB-08 hero preview follows the form', () => {
  it('shows the typed name, Lv 0 and the first rank, then Lv 14 Apprentice at 200 h', async () => {
    renderWithCore(<App />)
    const input = await screen.findByTestId('onboarding-name')
    const hero = screen.getByTestId('onboarding-hero-preview')
    expect(hero).toHaveTextContent('Guitar')
    expect(within(hero).getByTestId('onboarding-hero-level')).toHaveTextContent('Lv 0')
    expect(within(hero).getByTestId('onboarding-hero-rank')).toHaveTextContent('Newcomer')
    fireEvent.change(input, { target: { value: 'Piano' } })
    expect(hero).toHaveTextContent('Piano')
    fireEvent.click(screen.getByTestId('onboarding-more'))
    expect(screen.queryByTestId('onboarding-start-level')).toBeNull()
    fireEvent.change(screen.getByTestId('onboarding-prior'), { target: { value: '200' } })
    expect(within(hero).getByTestId('onboarding-hero-level')).toHaveTextContent('Lv 14')
    expect(within(hero).getByTestId('onboarding-hero-rank')).toHaveTextContent('Apprentice')
    expect(screen.getByTestId('onboarding-start-level')).toHaveTextContent(
      'That starts you at Lv 14, Apprentice.'
    )
  })

  it('focuses the name field on mount in route mode', async () => {
    renderWithCore(<App />)
    expect(await screen.findByTestId('onboarding-name')).toHaveFocus()
  })
})

describe('ONB-09 camp setup', () => {
  it('runs 18 steps, ends at 1,850 ms of fake time and focuses Skip', () => {
    expect(STEPS).toBe(18)
    expect(PLANTING_MS).toBeLessThanOrEqual(2000)
    vi.useFakeTimers()
    try {
      const done = vi.fn()
      render(<Planting seed="x" reduced={false} onDone={done} />)
      expect(screen.getByTestId('onboarding-skip')).toHaveFocus()
      expect(screen.getByTestId('onboarding-scene')).toBeInTheDocument()
      act(() => {
        vi.advanceTimersByTime(900)
      })
      expect(done).not.toHaveBeenCalled()
      act(() => {
        vi.advanceTimersByTime(950)
      })
      expect(done).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('Skip ends it at once; Reduce Motion skips the phase at mount', () => {
    const done = vi.fn()
    const { unmount } = render(<Planting seed="x" reduced={false} onDone={done} />)
    fireEvent.click(screen.getByTestId('onboarding-skip'))
    expect(done).toHaveBeenCalledTimes(1)
    unmount()
    const skipped = vi.fn()
    render(<Planting seed="x" reduced onDone={skipped} />)
    expect(skipped).toHaveBeenCalled()
  })

  it('the planted art follows the seed it is given', () => {
    const draw = (seed?: number): string => {
      const { container, unmount } = render(
        <I18nextProvider i18n={createI18n('en')}>
          <SkinProvider skin="pixel">
            <CelebrationArt
              kind="planted"
              tier={1}
              label="camp"
              progress={1}
              {...(seed === undefined ? {} : { seed })}
              reduceMotion={false}
              quiet={false}
            />
          </SkinProvider>
        </I18nextProvider>
      )
      const html = container.innerHTML
      unmount()
      return html
    }
    expect(draw(1)).not.toBe(draw(2))
    expect(draw(1)).toBe(draw(1))
  })
})
