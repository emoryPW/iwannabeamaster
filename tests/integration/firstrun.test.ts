// @vitest-environment jsdom
// INT-01: the real (non-demo) first run through the whole app: onboarding, AI template, running timer, Results.
import '../setup-renderer'
import { createElement } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { App } from '@renderer/App'
import { CoreProvider } from '@renderer/app/providers'
import { createTestCore } from '@renderer/data/testing'

afterEach(() => {
  window.location.hash = ''
})

// Lazy routes load slowly under a full parallel run, so the waits for a new page get a 10 s ceiling.
const PAGE = { timeout: 10_000 }

describe('INT-01 first run on an empty profile', () => {
  it('shows onboarding, plants the AI template, runs the timer and lands on Results after stop', async () => {
    window.location.hash = '#/home'
    const core = createTestCore()
    const user = userEvent.setup()
    render(createElement(CoreProvider, { transport: core.transport }, createElement(App)))

    await user.type(await screen.findByTestId('onboarding-name', {}, PAGE), 'AI')
    expect(window.location.hash).toBe('#/onboarding')
    await user.click(screen.getByTestId('onboarding-plant'))
    await user.click(await screen.findByTestId('onboarding-skip'))
    await user.click(await screen.findByTestId('first-start'))
    await waitFor(() => expect(core.transport.timer.view().kind).toBe('running'))
    expect(await screen.findByTestId('page-home', {}, PAGE)).toBeInTheDocument()

    // 35 minutes meet the default 30-minute daily target, which is an event worth the Results screen.
    for (let i = 0; i < 35; i++) {
      core.clock.advance(60_000)
      act(() => {
        core.transport.tick()
      })
    }
    await user.click(screen.getByTestId('timer-stop'))
    await waitFor(() => expect(core.transport.timer.view().kind).toBe('idle'))
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/results/))
    expect(await screen.findByTestId('results-screen', {}, PAGE)).toBeInTheDocument()
    expect(screen.queryByTestId('error-boundary')).toBeNull()
  }, 60_000)
})
