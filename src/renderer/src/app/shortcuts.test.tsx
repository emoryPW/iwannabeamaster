import { lazy, useState } from 'react'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createFakeAudio, createTestCore, renderWithCore, settle } from '@renderer/data/testing'
import { TimerBar } from '@renderer/features/timer/TimerBar'
import { MasteryWorkspace } from '@renderer/features/mastery/Workspace'
import { createAi } from '@renderer/features/mastery/testkit'
import { Dialog } from '@renderer/ui/Dialog'
import { createRouter, ROUTE_PATTERNS } from './router'
import { defaultRoutes } from './routes'
import { Shell } from './Shell'

async function bar(): Promise<ReturnType<typeof createTestCore>> {
  const core = createTestCore()
  await createAi(core)
  renderWithCore(<TimerBar audio={createFakeAudio().engine} />, { core })
  await settle()
  return core
}

describe('SHL-02 Space toggles the timer when no field has focus', () => {
  it('starts, pauses and resumes from the document body', async () => {
    const core = await bar()
    const kind = (): string => core.transport.timer.view().kind
    expect(kind()).toBe('idle')
    await settle(() => fireEvent.keyDown(document.body, { key: ' ' }))
    expect(kind()).toBe('running')
    await settle(() => fireEvent.keyDown(document.body, { key: ' ' }))
    expect(kind()).toBe('paused')
    await settle(() => fireEvent.keyDown(document.body, { key: ' ' }))
    expect(kind()).toBe('running')
  })

  it('leaves Space to a focused field, a button and an open dialog', async () => {
    const core = await bar()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('timer-node'))
    await user.keyboard(' ')
    expect(core.transport.timer.view().kind).toBe('idle')
    screen.getByTestId('timer-pause').focus()
    fireEvent.keyDown(screen.getByTestId('timer-pause'), { key: ' ' })
    expect(core.transport.timer.view().kind).toBe('idle')
    const modal = document.createElement('div')
    modal.setAttribute('aria-modal', 'true')
    document.body.append(modal)
    fireEvent.keyDown(document.body, { key: ' ' })
    modal.remove()
    await settle()
    expect(core.transport.timer.view().kind).toBe('idle')
  })
})

describe('SHL-03 Cmd/Ctrl+N adds a node on the mastery page', () => {
  it('adds a child under the selected node for both modifiers', async () => {
    const core = createTestCore()
    const rootId = await createAi(core)
    renderWithCore(<MasteryWorkspace id={rootId} />, { core })
    await settle()
    const count = (): number => core.store.toSaveData().nodes.filter((n) => !n.deletedAt).length
    const before = count()
    await settle(() => fireEvent.keyDown(document.body, { key: 'n', metaKey: true }))
    await waitFor(() => expect(count()).toBe(before + 1))
    await settle(() => fireEvent.keyDown(document.body, { key: 'n', ctrlKey: true }))
    await waitFor(() => expect(count()).toBe(before + 2))
    await settle(() => fireEvent.keyDown(document.body, { key: 'n' }))
    expect(count()).toBe(before + 2)
  })
})

describe('SHL-04 Esc closes dialogs', () => {
  it('closes an open dialog', () => {
    function Host(): React.JSX.Element {
      const [open, setOpen] = useState(true)
      return (
        <Dialog open={open} onClose={() => setOpen(false)} title="Hello">
          <button type="button">ok</button>
        </Dialog>
      )
    }
    renderWithCore(<Host />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('SHL-05 every route renders inside its own boundary with an empty profile', () => {
  it('renders each page of the real route table without the error boundary', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const core = createTestCore()
    await createAi(core)
    const hashes = ROUTE_PATTERNS.map((p) => p.replace(':id', 'missing'))
    for (const hash of hashes) {
      window.location.hash = `#/${hash}`
      const view = renderWithCore(<Shell router={createRouter({ routes: defaultRoutes })} />, {
        core
      })
      await waitFor(() => expect(screen.getByTestId('app-header')).toBeInTheDocument())
      await waitFor(
        () => expect(document.querySelector('main')?.textContent?.length ?? 0).toBeGreaterThan(0),
        { timeout: 4000 }
      )
      expect(screen.queryByTestId('error-boundary'), hash).toBeNull()
      view.unmount()
    }
    window.location.hash = ''
    spy.mockRestore()
  })
})

describe('SHL-06 loading and empty states', () => {
  it('shows a status while a lazy page loads, then the page', async () => {
    let release: (m: { default: () => React.JSX.Element }) => void = () => undefined
    const Slow = lazy(
      () =>
        new Promise<{ default: () => React.JSX.Element }>((r) => {
          release = r
        })
    )
    window.location.hash = '#/home'
    renderWithCore(<Shell router={createRouter({ routes: { home: Slow } })} />)
    expect(await screen.findByTestId('page-loading')).toHaveTextContent('Loading')
    await settle(() => release({ default: () => <p>loaded</p> }))
    expect(await screen.findByText('loaded')).toBeInTheDocument()
    expect(screen.queryByTestId('page-loading')).toBeNull()
    window.location.hash = ''
  })
})

describe('SHL-07 digits 1 to 8 navigate', () => {
  const mount = (): void => {
    window.location.hash = '#/home'
    renderWithCore(<Shell router={createRouter({ routes: defaultRoutes })} />)
  }
  it('goes to the Nth entry', async () => {
    mount()
    await settle(() => fireEvent.keyDown(document.body, { key: '2' }))
    expect(window.location.hash).toBe('#/plan')
    await settle(() => fireEvent.keyDown(document.body, { key: '8' }))
    expect(window.location.hash).toBe('#/settings')
    await settle(() => fireEvent.keyDown(document.body, { key: '9' }))
    expect(window.location.hash).toBe('#/settings')
  })
  it('is ignored in inputs, selects, while composing and with a modal open', async () => {
    mount()
    await settle()
    const start = window.location.hash
    const input = document.createElement('input')
    const select = document.createElement('select')
    document.body.append(input, select)
    await settle(() => fireEvent.keyDown(input, { key: '3' }))
    await settle(() => fireEvent.keyDown(select, { key: '3' }))
    await settle(() => fireEvent.keyDown(document.body, { key: '3', isComposing: true }))
    await settle(() => fireEvent.keyDown(document.body, { key: '3', ctrlKey: true }))
    expect(window.location.hash).toBe(start)
    const modal = document.createElement('div')
    modal.setAttribute('aria-modal', 'true')
    document.body.append(modal)
    await settle(() => fireEvent.keyDown(document.body, { key: '3' }))
    expect(window.location.hash).toBe(start)
    modal.remove()
    input.remove()
    select.remove()
  })
})

describe('SHL-08 the menu rove and one Tab stop', () => {
  it('arrows move focus and only one link is tabbable', async () => {
    window.location.hash = '#/plan'
    renderWithCore(<Shell router={createRouter({ routes: defaultRoutes })} />)
    const links = screen
      .getAllByRole('link', { hidden: false })
      .filter((a) => a.getAttribute('data-testid')?.startsWith('nav-'))
    await waitFor(() => expect(links.filter((a) => a.tabIndex === 0)).toHaveLength(1))
    expect(screen.getByTestId('nav-plan').tabIndex).toBe(0)
    screen.getByTestId('nav-plan').focus()
    await settle(() => fireEvent.keyDown(screen.getByTestId('nav-plan'), { key: 'ArrowDown' }))
    expect(screen.getByTestId('nav-masteries')).toHaveFocus()
    expect(links.filter((a) => a.tabIndex === 0)).toEqual([screen.getByTestId('nav-masteries')])
    await settle(() => fireEvent.keyDown(document.activeElement as Element, { key: 'End' }))
    expect(screen.getByTestId('nav-settings')).toHaveFocus()
    await settle(() => fireEvent.keyDown(document.activeElement as Element, { key: 'Home' }))
    expect(screen.getByTestId('nav-home')).toHaveFocus()
    window.location.hash = ''
  })
})
