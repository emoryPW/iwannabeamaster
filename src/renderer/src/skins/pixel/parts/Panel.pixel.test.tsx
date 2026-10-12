// PNL-01, ICN-01, SKN-07c: pixel Panel and Icon parts.
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ICON_NAMES } from '@shared/iconNames'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { SkinProvider } from '../../SkinProvider'
import { ICON_REFS } from '../../_kit/icons'
import { part as iconPart, nearestOf } from './Icon'
import { part as panelPart } from './Panel'

const Panel = panelPart.component
const Icon = iconPart.component

describe('PNL-01 pixel Panel', () => {
  it('renders a real heading at the level, actions in the bar', async () => {
    const { container } = render(
      <SkinProvider skin="pixel">
        <Panel title="Camp" level={2} actions={<button type="button">Table</button>} testId="p">
          body
        </Panel>
      </SkinProvider>
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Camp' })).toBeTruthy()
    const bar = container.querySelector('.pq-title')
    expect(bar?.querySelector('button')).toBeTruthy()
    expect(screen.getByTestId('p').getAttribute('data-tone')).toBe('raised')
    await expectNoAxeViolations(container)
  })
  it('level none is a labelled group without a heading', () => {
    render(
      <SkinProvider skin="pixel">
        <Panel title="Plan" level="none" ariaLabel="Plan window">
          x
        </Panel>
      </SkinProvider>
    )
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.getByRole('group', { name: 'Plan window' })).toBeTruthy()
  })
  it('exposes tones and win', () => {
    render(
      <Panel tone="sunken" win="w1" testId="s">
        x
      </Panel>
    )
    expect(screen.getByTestId('s').getAttribute('data-tone')).toBe('sunken')
    expect(screen.getByTestId('s').getAttribute('data-win')).toBe('w1')
  })
  it('plain, level 4, as and className and labelledBy pass through', () => {
    const { container } = render(
      <SkinProvider skin="pixel">
        <Panel tone="plain" title="T" level={4} className="extra" testId="q">
          x
        </Panel>
      </SkinProvider>
    )
    expect(screen.getByRole('heading', { level: 4, name: 'T' })).toBeTruthy()
    expect(screen.getByTestId('q').getAttribute('data-tone')).toBe('plain')
    expect(container.querySelector('.extra')).toBeTruthy()
    render(
      <SkinProvider skin="pixel">
        <h2 id="lbl">Named</h2>
        <Panel level="none" labelledBy="lbl">
          y
        </Panel>
      </SkinProvider>
    )
    expect(screen.getByRole('group', { name: 'Named' })).toBeTruthy()
  })
})

describe('ICN-01 pixel Icon', () => {
  it('every name resolves at every declared size', () => {
    for (const name of ICON_NAMES) {
      for (const s of ICON_REFS[name].sizes) {
        const { container, unmount } = render(<Icon name={name} size={s} />)
        const svg = container.querySelector('svg')
        expect(svg?.getAttribute('data-size'), `${name}@${String(s)}`).toBe(String(s))
        expect(svg?.querySelector('path')?.getAttribute('d')).toBeTruthy()
        unmount()
      }
    }
  })
  it('an undeclared size picks the nearest declared size of that icon', () => {
    const pick = (name: string, size: number): string | null | undefined => {
      const { container, unmount } = render(<Icon name={name as never} size={size} />)
      const v = container.querySelector('svg')?.getAttribute('data-size')
      unmount()
      return v
    }
    expect(pick('item.chest', 20)).toBe('16')
    expect(pick('glyph.star', 40)).toBe('48')
    expect(pick('nav.home', 16)).toBe('20')
    expect(nearestOf([16, 32], 24)).toBe(32)
  })
  it('labelled is an img, decorative is hidden, tiers set the ramp', async () => {
    const { container, rerender } = render(
      <SkinProvider skin="pixel">
        <Icon name="nav.home" size={24} label="Home" />
      </SkinProvider>
    )
    expect(screen.getByRole('img', { name: 'Home' })).toBeTruthy()
    await expectNoAxeViolations(container)
    const ramp = (t: 1 | 3 | 'ui' | 'done', p: string): void => {
      rerender(
        <SkinProvider skin="pixel">
          <Icon name="nav.home" size={24} tier={t} />
        </SkinProvider>
      )
      const svg = container.querySelector('svg')
      expect(svg?.getAttribute('aria-hidden')).toBe('true')
      const st = svg?.getAttribute('style') ?? ''
      for (const k of ['hi', 'lt', 'base']) expect(st).toContain(`var(${p}-${k})`)
    }
    ramp(1, '--pq-t1')
    ramp(3, '--pq-t3')
    ramp('ui', '--pq-ui')
    ramp('done', '--pq-green')
    await expectNoAxeViolations(container)
  })
  it('an unknown name renders nothing and warns once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { container } = render(<Icon name={'nope.nope' as never} />)
    render(<Icon name={'nope.nope' as never} />)
    expect(container.firstChild).toBeNull()
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })
})
