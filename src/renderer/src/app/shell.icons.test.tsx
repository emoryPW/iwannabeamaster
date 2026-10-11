// SHL-ICO-01 to SHL-ICO-04: menu icon size, localized nav data-label, portaled rail tooltip, and
// Compact rail Steam LED portaling across tier transitions.
import { act, fireEvent, renderHook, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { renderWithCore, settle } from '@renderer/data/testing'
import SteamHeader from '@renderer/features/settings/header'
import { SkinProvider } from '@renderer/skins'
import { createRouter } from './router'
import { NAV_ITEMS, Shell, useMenuIconSize } from './Shell'

const stubRoutes = {
  home: () => <p>stub home</p>,
  plan: () => <p>stub plan</p>
}

async function setTier(tier: 'full' | 'medium' | 'compact' | 'tight'): Promise<void> {
  await act(async () => {
    document.documentElement.dataset.tier = tier
    await Promise.resolve()
  })
}

beforeEach(() => {
  window.location.hash = '#/home'
  delete document.documentElement.dataset.tier
  delete document.documentElement.dataset.short
})

afterEach(() => {
  window.location.hash = ''
  delete document.documentElement.dataset.tier
  delete document.documentElement.dataset.short
})

describe('SHL-ICO-01 menu icon size', () => {
  it('is 24 at full and 20 at medium, compact, tight and unset', async () => {
    const { result } = renderHook(() => useMenuIconSize())
    expect(result.current).toBe(20)
    await act(async () => {
      document.documentElement.dataset.tier = 'full'
      await Promise.resolve()
    })
    expect(result.current).toBe(24)
    for (const t of ['medium', 'compact', 'tight']) {
      await act(async () => {
        document.documentElement.dataset.tier = t
        await Promise.resolve()
      })
      expect(result.current).toBe(20)
    }
  })
})

describe('SHL-ICO-02 localized nav data-label', () => {
  it('sets localized data-label on all 8 nav links in English and Chinese without altering textContent', () => {
    const { unmount } = renderWithCore(<Shell router={createRouter({ routes: stubRoutes })} />)
    for (const item of NAV_ITEMS) {
      const link = screen.getByTestId(`nav-${item.route}`)
      expect(link.getAttribute('data-label')).toBeTruthy()
      expect(link.getAttribute('data-label')).toBe(link.textContent)
    }
    expect(screen.getByTestId('nav-plan')).toHaveAttribute('data-label', 'Plan')
    expect(screen.getByTestId('nav-settings')).toHaveAttribute('data-label', 'Settings')
    unmount()

    renderWithCore(<Shell router={createRouter({ routes: stubRoutes })} />, { lang: 'zh-CN' })
    expect(screen.getByTestId('nav-home')).toHaveAttribute('data-label', '首页')
    expect(screen.getByTestId('nav-plan')).toHaveAttribute('data-label', '计划')
    expect(screen.getByTestId('nav-plan').textContent).toBe('计划')
    expect(screen.getByTestId('nav-settings')).toHaveAttribute('data-label', '设置')
  })
})

describe('SHL-ICO-03 Compact/Tight portaled rail tooltip', () => {
  it('shows a portaled tooltip outside .pq-side on hover/focus at Compact & Tight, and hides on Escape/blur', async () => {
    await setTier('compact')
    renderWithCore(
      <SkinProvider skin="pixel">
        <Shell router={createRouter({ routes: stubRoutes })} />
      </SkinProvider>,
      { lang: 'zh-CN' }
    )
    const planLink = screen.getByTestId('nav-plan')
    const side = document.querySelector('.pq-side')
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()

    act(() => {
      fireEvent.mouseEnter(planLink)
    })
    const tip = screen.getByTestId('nav-tooltip')
    expect(tip).toHaveAttribute('role', 'tooltip')
    expect(tip).toHaveTextContent('计划')
    expect(planLink).toHaveAttribute('aria-describedby', tip.id)
    // Portaled to document.body so .pq-side overflow never clips it; link textContent stays clean.
    expect(tip.parentElement).toBe(document.body)
    expect(side?.contains(tip)).toBe(false)
    expect(planLink.textContent).toBe('计划')

    // Escape dismisses the tooltip.
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
    expect(planLink).not.toHaveAttribute('aria-describedby')

    // Keyboard focus also opens the tooltip and blur closes it.
    act(() => {
      fireEvent.focus(planLink)
    })
    expect(screen.getByTestId('nav-tooltip')).toHaveTextContent('计划')
    act(() => {
      fireEvent.blur(planLink)
    })
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()

    // Full tier does not show the rail tooltip because labels are visible inline.
    await setTier('full')
    act(() => {
      fireEvent.mouseEnter(planLink)
    })
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
  })
})

describe('SHL-ICO-04 Compact rail Steam LED portaling', () => {
  it('keeps a single steam-dot instance and portals it into menu-rail-status only at Compact', async () => {
    await setTier('full')
    renderWithCore(
      <SkinProvider skin="pixel">
        <Shell
          router={createRouter({ routes: stubRoutes })}
          headerModules={{ '../features/settings/header.tsx': { default: SteamHeader } }}
        />
      </SkinProvider>
    )
    await settle()

    const railSlot = screen.getByTestId('menu-rail-status')
    const headerSlots = screen.getByTestId('header-slots')

    // Full tier: single steam-dot in header-slots, rail slot empty.
    expect(screen.getAllByTestId('steam-dot')).toHaveLength(1)
    expect(within(headerSlots).getByTestId('steam-dot')).toHaveAttribute('data-state', 'mock')
    expect(within(railSlot).queryByTestId('steam-dot')).toBeNull()

    // Transition to Compact: single steam-dot portals into menu-rail-status with same attributes.
    await setTier('compact')
    expect(screen.getAllByTestId('steam-dot')).toHaveLength(1)
    const compactDot = within(railSlot).getByTestId('steam-dot')
    expect(compactDot).toHaveAttribute('data-state', 'mock')
    expect(compactDot.getAttribute('aria-label')).toMatch(/Steam/)
    expect(within(headerSlots).queryByTestId('steam-dot')).toBeNull()

    // Transition to Tight: single steam-dot returns to header-slots (hidden by Tight CSS).
    await setTier('tight')
    expect(screen.getAllByTestId('steam-dot')).toHaveLength(1)
    expect(within(railSlot).queryByTestId('steam-dot')).toBeNull()
    expect(within(headerSlots).getByTestId('steam-dot')).toBeInTheDocument()

    // Transition back to Full: still a single steam-dot in header-slots.
    await setTier('full')
    expect(screen.getAllByTestId('steam-dot')).toHaveLength(1)
    expect(within(headerSlots).getByTestId('steam-dot')).toBeInTheDocument()
  })
})

describe('SHL-ICO-05 rail tooltip does not survive tier changes', () => {
  it('drops stale coords/placement across Compact->Tight->Full->Compact until a real hover/focus', async () => {
    await setTier('compact')
    renderWithCore(
      <SkinProvider skin="pixel">
        <Shell router={createRouter({ routes: stubRoutes })} />
      </SkinProvider>
    )
    const planLink = screen.getByTestId('nav-plan')
    act(() => {
      fireEvent.mouseEnter(planLink)
    })
    expect(screen.getByTestId('nav-tooltip')).toHaveAttribute('data-placement', 'right')

    await setTier('tight')
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
    expect(planLink).not.toHaveAttribute('aria-describedby')
    act(() => {
      fireEvent.focus(planLink)
    })
    expect(screen.getByTestId('nav-tooltip')).toHaveAttribute('data-placement', 'down')

    await setTier('full')
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
    await setTier('compact')
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
    expect(planLink).not.toHaveAttribute('aria-describedby')

    act(() => {
      fireEvent.mouseEnter(planLink)
    })
    expect(screen.getByTestId('nav-tooltip')).toHaveAttribute('data-placement', 'right')
    act(() => {
      fireEvent.mouseLeave(planLink)
    })
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()
  })
})
