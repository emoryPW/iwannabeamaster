// PNL-01, SKN-07c for the card-album Panel: headings, actions, tones, groups, axe.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { part } from './Panel'

const Panel = part.component

describe('card-album Panel', () => {
  it('renders a real heading at the level and the actions beside it', async () => {
    const { container } = render(
      <Panel title="Camp" level={2} actions={<button type="button">Table</button>} testId="p">
        body
      </Panel>
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Camp' })).toBeTruthy()
    expect(container.querySelector('.ca-title button')).toBeTruthy()
    const win = screen.getByTestId('p')
    expect(win.getAttribute('data-ui')).toBe('panel')
    expect(win.getAttribute('data-tone')).toBe('raised')
    expect(win.hasAttribute('data-titled')).toBe(true)
    expect(win).toHaveAccessibleName('Camp')
    await expectNoAxeViolations(container)
  })

  it('level none is a labelled group without a heading', () => {
    render(
      <Panel title="Plan" level="none" ariaLabel="Plan window">
        x
      </Panel>
    )
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.getByRole('group', { name: 'Plan window' })).toBeTruthy()
  })

  it('level none without a label is named by its title', () => {
    render(
      <Panel title="Practice" level="none">
        x
      </Panel>
    )
    expect(screen.getByRole('group', { name: 'Practice' })).toBeTruthy()
  })

  it('exposes tone, win, testId, className, as and labelledBy', () => {
    const { container } = render(
      <>
        <Panel tone="sunken" win="w1" testId="s" className="extra" as="aside" labelledBy="lbl">
          x
        </Panel>
        <span id="lbl">Side note</span>
      </>
    )
    const win = screen.getByTestId('s')
    expect(win.tagName).toBe('ASIDE')
    expect(win.getAttribute('data-tone')).toBe('sunken')
    expect(win.getAttribute('data-win')).toBe('w1')
    expect(win.getAttribute('aria-labelledby')).toBe('lbl')
    expect(container.querySelector('.extra')).toBe(win)
    expect(win.hasAttribute('data-titled')).toBe(false)
  })

  it('a div without a label gets no accessible name from its title', () => {
    render(
      <Panel as="div" title="T" testId="d">
        x
      </Panel>
    )
    expect(screen.getByTestId('d').getAttribute('aria-labelledby')).toBeNull()
    expect(screen.getByRole('heading', { level: 3, name: 'T' })).toBeTruthy()
  })

  it('plain and level 4 pass through', () => {
    render(
      <Panel tone="plain" title="T" level={4} testId="q">
        x
      </Panel>
    )
    expect(screen.getByTestId('q').getAttribute('data-tone')).toBe('plain')
    expect(screen.getByRole('heading', { level: 4, name: 'T' })).toBeTruthy()
  })
})
