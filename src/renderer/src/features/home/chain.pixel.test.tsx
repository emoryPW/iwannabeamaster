// HDR-01, SKN-07c: the header slots draw through the skin parts (chain emblem, bedrolls, Steam LED).
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RULES } from '@shared/constants'
import type { SteamStatus } from '@shared/steam'
import type { HeaderView } from '@shared/views'
import { createTestCore, renderWithCore, expectNoAxeViolations, settle } from '@renderer/data/testing'
import { SkinProvider } from '@renderer/skins'
import SteamDot from '../settings/header'
import { ChainBadge } from './ChainBadge'
import HomeHeaderSlot from './header'
import HomePage from './index'

const header: HeaderView = {
  chain: 7,
  best: 24,
  tokens: { count: 1, cap: 2, pips: [true, false] },
  atRisk: false,
  practicedToday: true,
  todaySec: 0
}

const steam = (over: Partial<SteamStatus>): SteamStatus => ({
  kind: 'real',
  available: true,
  reason: null,
  appId: 480,
  pendingUnlocks: 0,
  lastSyncAt: null,
  language: null,
  cloud: null,
  ...over
})

describe('SKN-07c chain badge in the pixel skin', () => {
  it('is a display: contents wrapper around emblem and bedrolls', async () => {
    const { container } = render(
      <SkinProvider skin="pixel">
        <ChainBadge header={header} />
      </SkinProvider>
    )
    const badge = screen.getByTestId('chain-badge')
    expect(badge).toHaveClass('contents')
    expect(screen.getByTestId('chain-days')).toHaveClass('contents')
    expect(within(badge).getAllByTestId('rest-pip')).toHaveLength(2)
    expect(within(badge).getByRole('img')).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })

  it('showPips false drops the bedrolls', () => {
    render(
      <SkinProvider skin="pixel">
        <ChainBadge header={header} showPips={false} size={56} />
      </SkinProvider>
    )
    expect(screen.queryByTestId('rest-pips')).toBeNull()
  })

  it('the header slot keeps one pip per cap slot', () => {
    renderWithCore(
      <SkinProvider skin="pixel">
        <HomeHeaderSlot />
      </SkinProvider>,
      { demo: true }
    )
    expect(screen.getAllByTestId('rest-pip')).toHaveLength(RULES.restTokens.cap)
  })
})

describe('chain badge states', () => {
  it.each(['en', 'zh-CN'] as const)('zero chain says none and hides Best (%s)', (lang) => {
    renderWithCore(
      <SkinProvider skin="pixel">
        <ChainBadge header={{ ...header, chain: 0, best: 0 }} />
      </SkinProvider>,
      { lang }
    )
    const text = screen.getByTestId('chain-badge').textContent ?? ''
    expect(text).toContain(lang === 'en' ? 'No chain yet' : '还没有连续练习')
    expect(text).not.toMatch(/Best|最长/)
  })

  it('Home never prints Best twice; the panel path drops the badge Best', async () => {
    renderWithCore(<HomePage />, { demo: true })
    await screen.findByTestId('chain-badge')
    expect(document.body.textContent?.match(/Best:/g) ?? []).toHaveLength(Math.min(1, (document.body.textContent?.match(/Best:/g) ?? []).length))
    expect((document.body.textContent?.match(/Best:/g) ?? []).length).toBeLessThanOrEqual(1)
    expect(within(screen.getByTestId('chain-badge')).queryByText(/Best:/)).toBeNull()
  })
})

describe('HDR-01 Steam LED', () => {
  it('the LED shape differs per state, with name and tooltip', async () => {
    const core = createTestCore()
    const { container } = renderWithCore(
      <SkinProvider skin="pixel">
        <SteamDot />
      </SkinProvider>,
      { core }
    )
    const dot = screen.getByTestId('steam-dot')
    expect(dot).toHaveAttribute('href', '#/settings')
    const shapes: string[] = []
    const seen = (state: string): void => {
      expect(dot).toHaveAttribute('data-state', state)
      expect(dot.querySelector(`[data-icon="ui.led.${state}"]`)).not.toBeNull()
      shapes.push(dot.innerHTML)
    }
    seen('mock')
    await settle(() => core.transport.emit('steam:status', steam({})))
    seen('ok')
    await settle(() => core.transport.emit('steam:status', steam({ available: false })))
    seen('down')
    expect(new Set(shapes).size).toBe(3)
    expect(dot).toHaveAccessibleName('Steam: not connected')
    await expectNoAxeViolations(container)
    act(() => dot.focus())
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent(dot.getAttribute('aria-label') ?? '')
    expect(dot).toHaveAttribute('aria-describedby', tip.id)
    fireEvent.keyDown(dot, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()
  })
})
