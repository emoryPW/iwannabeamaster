// TBAR-09..12: pixel bar order, Resume slot, custom length panel, upward picker.
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { createTestCore, renderWithCore, settle } from '@renderer/data/testing'
import { FrameLayoutContext, type FrameLayoutValue, SkinProvider } from '@renderer/skins'
import { TimerBar } from './TimerBar'

function mount() {
  const core = createTestCore({ demo: true })
  renderWithCore(
    <SkinProvider skin="pixel">
      <TimerBar />
    </SkinProvider>,
    { core }
  )
  return core
}

const order = (a: HTMLElement, b: HTMLElement): boolean =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('TBAR-09 DOM order', () => {
  it('Start, node, elapsed, mode, Pause, Stop', () => {
    mount()
    const ids = [
      'timer-start',
      'timer-node',
      'timer-elapsed',
      'timer-mode',
      'timer-pause',
      'timer-stop'
    ]
    const els = ids.map((id) => screen.getByTestId(id))
    for (let i = 1; i < els.length; i++) expect(order(els[i - 1], els[i])).toBe(true)
  })
})

describe('TBAR-10 Resume takes the Pause slot', () => {
  it('pause hidden while paused, resume before it', async () => {
    const core = mount()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('timer-start'))
    await settle(() => core.transport.tick())
    expect(screen.getByTestId('timer-pause')).not.toHaveAttribute('hidden')
    await user.click(screen.getByTestId('timer-pause'))
    await settle(() => core.transport.tick())
    const pause = screen.getByTestId('timer-pause')
    expect(pause).toHaveAttribute('hidden')
    expect(order(screen.getByTestId('timer-resume'), pause)).toBe(true)
    expect(screen.getByTestId('timer-elapsed')).not.toHaveAttribute('aria-live')
  })
})

describe('TBAR-11 custom length panel', () => {
  it('opens on custom, Esc closes and keeps the value, Start disabled while empty', async () => {
    mount()
    const user = userEvent.setup()
    await user.selectOptions(screen.getByTestId('timer-mode'), 'custom')
    const input = screen.getByTestId('duration-input')
    expect(screen.getByRole('group', { name: 'Countdown length' })).toContainElement(input)
    expect(input).toHaveFocus()
    await user.clear(input)
    expect(screen.getByTestId('timer-start')).toBeDisabled()
    await user.type(input, '40')
    expect(screen.getByTestId('timer-start')).toBeEnabled()
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('duration-input')).toBeNull()
    expect(screen.getByTestId('bar-mode-face')).toHaveTextContent('40 min')
    await user.click(screen.getByTestId('timer-mode'))
    expect(screen.getByTestId('duration-input')).toBeInTheDocument()
    fireEvent.mouseDown(document.body)
    expect(screen.queryByTestId('duration-input')).toBeNull()
  })
})

describe('TBAR-12 picker opens upward', () => {
  it('the listbox carries data-placement up', async () => {
    mount()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('timer-node'))
    expect(screen.getByRole('listbox')).toHaveAttribute('data-placement', 'up')
  })
})

describe('TBAR-13 bar states', () => {
  it('empty goal list shows the placeholder', () => {
    const core = createTestCore({ demo: false })
    renderWithCore(
      <SkinProvider skin="pixel">
        <TimerBar />
      </SkinProvider>,
      { core }
    )
    expect(screen.getByPlaceholderText('Add a goal to start the timer')).toBeInTheDocument()
  })
  it('value stays after an outside click; paused label and state', async () => {
    const core = mount()
    const user = userEvent.setup()
    await user.selectOptions(screen.getByTestId('timer-mode'), '45')
    fireEvent.mouseDown(document.body)
    expect(screen.getByTestId('bar-mode-face')).toHaveTextContent('45 min')
    await user.click(screen.getByTestId('timer-start'))
    await settle(() => core.transport.tick())
    await user.click(screen.getByTestId('timer-pause'))
    await settle(() => core.transport.tick())
    expect(screen.getByTestId('timer-elapsed')).toHaveAttribute('data-state', 'paused')
    expect(screen.getByTestId('timer-elapsed').closest('.pq-elapsed')).toHaveTextContent('Paused')
  })
})

function TierRig({ initial = 'compact' }: { initial?: Exclude<FrameLayoutValue['tier'], null> }) {
  const [tier, setTier] = useState<Exclude<FrameLayoutValue['tier'], null>>(initial)
  return (
    <SkinProvider skin="pixel">
      <FrameLayoutContext.Provider
        value={{
          tier,
          short: false,
          goals: <div data-testid="bar-goals">goals</div>,
          railStatusTarget: null,
          setRailStatusTarget: () => undefined
        }}
      >
        <button type="button" data-testid="set-full" onClick={() => setTier('full')}>
          full
        </button>
        <button type="button" data-testid="set-tight" onClick={() => setTier('tight')}>
          tight
        </button>
        <TimerBar />
      </FrameLayoutContext.Provider>
    </SkinProvider>
  )
}

describe('TBAR-14 Compact and Tight Practice options panel & transport', () => {
  it('opens via keyboard, closes inner popovers on Esc first, then closes panel and restores focus', async () => {
    const core = createTestCore({ demo: true })
    renderWithCore(<TierRig initial="compact" />, { core })
    const user = userEvent.setup()

    const optBtn = screen.getByTestId('bar-options')
    expect(optBtn).toHaveAttribute('aria-label', 'Practice options')
    expect(optBtn).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByTestId('bar-options-panel')).toBeNull()

    optBtn.focus()
    await user.keyboard('{Enter}')
    expect(optBtn).toHaveAttribute('aria-expanded', 'true')
    const panel = screen.getByTestId('bar-options-panel')
    expect(within(panel).getByTestId('timer-node')).toBeInTheDocument()
    expect(within(panel).getByTestId('timer-mode')).toBeInTheDocument()
    expect(within(panel).getByTestId('bar-goals')).toBeInTheDocument()

    // Inner picker listbox Esc does not close the options panel
    await user.click(within(panel).getByTestId('timer-node'))
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.getByTestId('bar-options-panel')).toBeInTheDocument()

    // Inner custom length popover Esc closes custom popover first, then second Esc closes options panel
    await user.selectOptions(within(panel).getByTestId('timer-mode'), 'custom')
    const durInput = screen.getByTestId('duration-input')
    await user.clear(durInput)
    await user.type(durInput, '35')
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('duration-input')).toBeNull()
    expect(screen.getByTestId('bar-options-panel')).toBeInTheDocument()
    expect(within(panel).getByTestId('bar-mode-face')).toHaveTextContent('35 min')

    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('bar-options-panel')).toBeNull()
    expect(optBtn).toHaveFocus()
  })

  it('keeps custom mode across panel close/tier change and keeps transport visible at Tight while running/paused', async () => {
    const core = createTestCore({ demo: true })
    renderWithCore(<TierRig initial="tight" />, { core })
    const user = userEvent.setup()

    await user.click(screen.getByTestId('bar-options'))
    await user.selectOptions(screen.getByTestId('timer-mode'), '45')
    fireEvent.mouseDown(document.body)
    expect(screen.queryByTestId('bar-options-panel')).toBeNull()

    // Tight main bar keeps Start, elapsed, Pause/Resume, Stop, and bar-options
    await user.click(screen.getByTestId('timer-start'))
    await settle(() => core.transport.tick())
    expect(screen.getByTestId('timer-elapsed')).toHaveTextContent('45:00')
    expect(screen.getByTestId('timer-pause')).not.toHaveAttribute('hidden')
    expect(screen.getByTestId('timer-pause')).toBeEnabled()
    expect(screen.getByTestId('timer-stop')).toBeEnabled()

    await user.click(screen.getByTestId('timer-pause'))
    await settle(() => core.transport.tick())
    expect(screen.getByTestId('timer-resume')).toBeInTheDocument()
    expect(screen.getByTestId('timer-stop')).toBeEnabled()

    // Switching to Full tier preserves mode selection
    await user.click(screen.getByTestId('set-full'))
    expect(screen.getByTestId('bar-mode-face')).toHaveTextContent('45 min')
    await user.click(screen.getByTestId('timer-resume'))
    await settle(() => core.transport.tick())
    await user.click(screen.getByTestId('timer-stop'))
    await settle(() => core.transport.tick())
    expect(screen.getByTestId('timer-elapsed')).toHaveAttribute('data-state', 'idle')
  })
})

describe('TBAR-14 transport names do not depend on the label span', () => {
  const hideSpans = (): void => {
    for (const id of ['timer-pause', 'timer-resume', 'timer-stop']) {
      screen
        .queryByTestId(id)
        ?.querySelectorAll('span')
        .forEach((s) => (s.style.display = 'none'))
    }
  }
  const names = (): Record<string, string | null> =>
    Object.fromEntries(
      ['timer-pause', 'timer-resume', 'timer-stop'].map((id) => {
        const el = screen.queryByTestId(id)
        return [id, el ? (el.getAttribute('aria-label') ?? el.textContent) : null]
      })
    )

  it.each([
    ['en', 'Pause', 'Resume', 'Stop'],
    ['zh-CN', '暂停', '继续', '停止']
  ] as const)(
    '%s: explicit aria-label and title across idle, running and paused',
    async (lang, pause, resume, stop) => {
      const core = createTestCore({ demo: true, lang })
      renderWithCore(
        <SkinProvider skin="pixel">
          <TimerBar />
        </SkinProvider>,
        { core }
      )
      const user = userEvent.setup()
      hideSpans()
      expect(screen.getByRole('button', { name: pause, hidden: true })).toHaveAttribute(
        'title',
        pause
      )
      expect(screen.getByRole('button', { name: stop, hidden: true })).toHaveAttribute(
        'title',
        stop
      )

      await user.click(screen.getByTestId('timer-start'))
      await settle(() => core.transport.tick())
      hideSpans()
      expect(screen.getByRole('button', { name: pause })).toBe(screen.getByTestId('timer-pause'))
      expect(screen.getByRole('button', { name: stop })).toBe(screen.getByTestId('timer-stop'))

      await user.click(screen.getByTestId('timer-pause'))
      await settle(() => core.transport.tick())
      hideSpans()
      const r = screen.getByRole('button', { name: resume })
      expect(r).toBe(screen.getByTestId('timer-resume'))
      expect(r).toHaveAttribute('title', resume)
      expect(names()['timer-stop']).toBe(stop)
    }
  )
})
