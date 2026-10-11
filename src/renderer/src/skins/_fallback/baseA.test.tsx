// SKN-07a: base parts A render their fixtures and pass axe.
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { part as shell } from './ShellFrame'
import { part as panel } from './Panel'
import { part as icon } from './Icon'
import { part as portrait } from './MasteryPortrait'
import { part as mark } from './BranchMark'
import { baseParts } from './index'

const ShellFrame = shell.component
const Panel = panel.component
const Icon = icon.component
const MasteryPortrait = portrait.component
const BranchMark = mark.component

describe('SKN-07a base parts A', () => {
  it('registers every part under its name', () => {
    for (const p of [shell, panel, icon, portrait, mark]) {
      expect(baseParts[p.name as keyof typeof baseParts]).toBe(p.component)
    }
  })

  it('ShellFrame yields the shell landmarks and passes axe', async () => {
    const { container } = render(
      <ShellFrame
        title="App"
        hud={null}
        nav={<nav aria-label="Main navigation" />}
        timer={<div data-testid="timer-bar" />}
        celebrations={<div data-testid="celebration-host" />}
        status={<div data-testid="header-slots" />}
        overlays={<div data-testid="dialog-hosts" />}
        skipLabel="Skip"
      >
        <p>page</p>
      </ShellFrame>
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('App')
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeTruthy()
    expect(screen.getByTestId('app-header').querySelector('[data-testid="timer-bar"]')).toBeTruthy()
    expect(
      screen.getByTestId('app-header').querySelector('[data-testid="header-slots"]')
    ).toBeTruthy()
    expect(screen.getByRole('main').textContent).toBe('page')
    expect(screen.getByTestId('dialog-hosts')).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it.each([2, 3, 4] as const)('Panel heading level %i', (level) => {
    render(
      <Panel title="T" level={level} testId="p" win="w">
        body
      </Panel>
    )
    expect(screen.getByRole('heading', { level }).textContent).toBe('T')
    expect(screen.getByTestId('p').getAttribute('data-win')).toBe('w')
  })

  it('Panel level none is a labelled landmark without a heading', async () => {
    const { container } = render(
      <Panel title="HUD" level="none" as="aside">
        body
      </Panel>
    )
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.getByRole('complementary', { name: 'HUD' })).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('Panel defaults to level 3 and the card classes', () => {
    render(<Panel title="T">x</Panel>)
    expect(screen.getByRole('heading', { level: 3 })).toBeTruthy()
    expect(screen.getByRole('region').className).toContain(
      'rounded-xl border border-line bg-paper-raised p-4'
    )
  })

  it('Panel heading levels 2 and 4', () => {
    const { unmount } = render(
      <Panel title="A" level={2}>
        x
      </Panel>
    )
    expect(screen.getByRole('heading', { level: 2 })).toBeTruthy()
    unmount()
    render(
      <Panel title="B" level={4}>
        x
      </Panel>
    )
    expect(screen.getByRole('heading', { level: 4 })).toBeTruthy()
  })

  it('Icon label semantics', async () => {
    const { container } = render(
      <div>
        <Icon name="nav.home" label="Home" />
        <Icon name="nav.plan" />
        <Icon name="skill.math" />
      </div>
    )
    expect(screen.getByRole('img', { name: 'Home' }).querySelector('svg')).toBeTruthy()
    const spans = container.querySelectorAll('div > span')
    expect(spans[1].getAttribute('aria-hidden')).toBe('true')
    expect(spans[1].querySelector('svg')).toBeTruthy()
    expect(spans[2].querySelector('svg')).toBeNull()
    await expectNoAxeViolations(container)
  })

  it('MasteryPortrait and BranchMark render and pass axe', async () => {
    const hero = { title: 'Machine Learning', color: '#fff' } as never
    const { container } = render(
      <div>
        <MasteryPortrait hero={hero} size="hud" label="Hero" />
        <MasteryPortrait hero={null} size="hud" />
        <BranchMark branch={{ index: 0, title: 'Math', color: '#09f' }} size="row" />
      </div>
    )
    expect(screen.getByRole('img', { name: 'Hero' }).textContent).toBe('ML')
    expect(screen.getByText('Math')).toBeTruthy()
    await expectNoAxeViolations(container)
  })
})
