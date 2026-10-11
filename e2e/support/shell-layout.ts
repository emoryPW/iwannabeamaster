// Shared geometry helpers for e2e/shell-layout.spec.ts (real Chromium, pixel skin).
import type { ElectronApplication, Page } from '@playwright/test'
import { expect } from '@playwright/test'
import { settleViewport } from './viewport-settle'

export const PINNED_NOW = '2026-10-05T14:20:00Z'

export interface ViewportConfig {
  width: number
  height: number
  dpr?: number
}

export async function configureViewport(
  app: ElectronApplication,
  page: Page,
  { width, height, dpr = 1 }: ViewportConfig
): Promise<void> {
  const bw = await app.browserWindow(page)
  await bw.evaluate(
    (
      win: {
        setMinimumSize: (w: number, h: number) => void
        setContentSize: (w: number, h: number) => void
      },
      [w, h]
    ) => {
      win.setMinimumSize(1, 1)
      win.setContentSize(w, h)
    },
    [width, height]
  )
  // The app reads devicePixelRatio at start and re-reads it on a matchMedia change that an emulated DPR does
  // not deliver reliably (measured: --ui-scale kept the old DPR's value, or a transient DPR of 1 stuck while
  // the page reported 1.5). Tests therefore boot at their DPR (LaunchOptions.dpr). While it already matches,
  // only the size is emulated (factor 0 keeps the real DPR; page.setViewportSize is skipped because it
  // resets the factor). A differing DPR is emulated, and settleViewport below fails with the measured state
  // if the app did not follow.
  const same = Math.abs((await page.evaluate(() => window.devicePixelRatio)) - dpr) < 0.001
  if (!same) await page.setViewportSize({ width, height })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: same ? 0 : dpr,
    mobile: false
  })
  await expect(page.locator('html')).toHaveAttribute('data-ready', '1')
  await page.evaluate(async () => {
    window.dispatchEvent(new Event('resize'))
    await document.fonts.ready
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    )
  })
  await settleViewport(page, { width, height, dpr })
}

interface Box {
  top: number
  bottom: number
  left: number
  right: number
}

export interface GoalChipGeometry {
  id: string
  kind: string | null
  text: string
  valueNodes: number
  valueTextNodes: number
  scrollH: number
  clientH: number
  scrollW: number
  clientW: number
  /** The value's own box: a clipped phrase shows here even when the chip box hides the overflow. */
  valueScrollH: number
  valueClientH: number
  valueScrollW: number
  valueClientW: number
  /** Text lines the value really lays out (Range client rects): a phrase must stay on one. */
  valueLines: number
  chip: Box & { width: number; height: number }
  value: Box
  label: Box
  marker: {
    cls: string
    viewBox: string | null
    dataSize: string | null
    display: string
    width: number
    height: number
  } | null
  labelDisplay: string
  px: number
}

/** Geometry of the three bar goal chips plus the Pause/Resume/Stop slots (all are optional when absent). */
export async function goalGeometry(page: Page): Promise<{
  chips: (GoalChipGeometry | null)[]
  viewportH: number
  tier: string | null
  short: boolean
}> {
  return page.evaluate(() => {
    const probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;visibility:hidden;width:calc(1 * var(--px));height:0'
    document.body.appendChild(probe)
    const px = probe.getBoundingClientRect().width
    probe.remove()
    const box = (el: Element): Box => {
      const r = el.getBoundingClientRect()
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }
    }
    const lineCount = (el: Element): number => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return new Set(Array.from(range.getClientRects()).map((r) => Math.round(r.top))).size
    }
    const chips = (['goal-level', 'goal-rank', 'goal-item'] as const).map((id) => {
      const chip = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
      const value = chip?.querySelector<HTMLElement>('.pq-goal-value')
      const label = chip?.querySelector<HTMLElement>('.pq-goal-label')
      if (!chip || !value || !label) return null
      const mk = chip.querySelector<SVGElement>('svg.pq-goal-marker')
      const mr = mk?.getBoundingClientRect()
      const cr = chip.getBoundingClientRect()
      return {
        id,
        kind: value.getAttribute('data-kind'),
        text: value.textContent?.trim() ?? '',
        valueNodes: value.childElementCount,
        valueTextNodes: Array.from(value.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE)
          .length,
        scrollH: chip.scrollHeight,
        clientH: chip.clientHeight,
        scrollW: chip.scrollWidth,
        clientW: chip.clientWidth,
        valueScrollH: value.scrollHeight,
        valueClientH: value.clientHeight,
        valueScrollW: value.scrollWidth,
        valueClientW: value.clientWidth,
        valueLines: lineCount(value),
        chip: { ...box(chip), width: cr.width, height: cr.height },
        value: box(value),
        label: box(label),
        marker:
          mk && mr
            ? {
                cls: mk.getAttribute('class') ?? '',
                viewBox: mk.getAttribute('viewBox'),
                dataSize: mk.getAttribute('data-size'),
                display: getComputedStyle(mk).display,
                width: mr.width,
                height: mr.height
              }
            : null,
        labelDisplay: getComputedStyle(label).display,
        px
      }
    })
    const root = document.documentElement
    return {
      chips,
      viewportH: window.innerHeight,
      tier: root.getAttribute('data-tier'),
      short: root.hasAttribute('data-short')
    }
  })
}

/** Contract: Full shows label + value (marker hidden); Medium shows marker + value (label hidden); Short hides labels. */
function goalVisibility(g: { tier: string | null; short: boolean }): {
  marker: boolean
  label: boolean
} {
  const medium = g.tier === 'medium'
  return { marker: medium, label: !medium && !g.short }
}

/** Strict no-clip checks shared by every tier that shows goal chips. */
export function expectChipsUnclipped(g: Awaited<ReturnType<typeof goalGeometry>>): void {
  for (const chip of g.chips) {
    expect(chip).not.toBeNull()
    if (!chip) continue
    expect(chip.scrollH).toBeLessThanOrEqual(chip.clientH)
    expect(chip.scrollW).toBeLessThanOrEqual(chip.clientW)
    // The value's own box too: the chip's overflow:hidden would otherwise mask a clipped second line
    expect(chip.valueScrollH).toBeLessThanOrEqual(chip.valueClientH)
    expect(chip.valueScrollW).toBeLessThanOrEqual(chip.valueClientW)
    expect(chip.valueLines).toBe(1)
    expect(chip.value.top).toBeGreaterThanOrEqual(chip.chip.top)
    expect(chip.value.bottom).toBeLessThanOrEqual(chip.chip.bottom)
    expect(chip.value.left).toBeGreaterThanOrEqual(chip.chip.left)
    expect(chip.value.right).toBeLessThanOrEqual(chip.chip.right)
    // Hidden labels (Medium, Short) have an all-zero rect, so they are only bounded when they should show
    if (goalVisibility(g).label) {
      expect(chip.labelDisplay).not.toBe('none')
      expect(chip.label.top).toBeGreaterThanOrEqual(chip.chip.top)
      expect(chip.label.bottom).toBeLessThanOrEqual(chip.chip.bottom)
    }
    expect(chip.chip.bottom).toBeLessThanOrEqual(g.viewportH)
  }
}

/** True 8 x 8 marker, exactly 8 art px square, and a single-text-node value. */
export function expectMarkerAndValue(g: Awaited<ReturnType<typeof goalGeometry>>): void {
  for (const chip of g.chips) {
    if (!chip) continue
    expect(chip.marker).not.toBeNull()
    if (!chip.marker) continue
    expect(chip.marker.cls).toContain('pq-goal-marker')
    expect(chip.marker.viewBox).toBe('0 0 8 8')
    expect(chip.marker.dataSize).toBe('8')
    const vis = goalVisibility(g)
    expect(chip.marker.display === 'none').toBe(!vis.marker)
    expect(chip.labelDisplay === 'none').toBe(!vis.label)
    if (vis.marker) {
      expect(Math.abs(chip.marker.width - 8 * chip.px)).toBeLessThanOrEqual(0.5)
      expect(Math.abs(chip.marker.height - 8 * chip.px)).toBeLessThanOrEqual(0.5)
    }
    expect(chip.kind).toMatch(/^(quantity|text|empty)$/)
    expect(chip.valueNodes).toBe(0)
    expect(chip.valueTextNodes).toBe(1)
  }
}

export async function slotGeometry(
  page: Page
): Promise<
  ({ id: string; scrollH: number; clientH: number; btnBottom: number; spanBottom: number } | null)[]
> {
  return page.evaluate(() =>
    (['timer-pause', 'timer-stop'] as const).map((id) => {
      const btn = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
      const span = btn?.querySelector<HTMLElement>('span:last-child')
      if (!btn || !span) return null
      return {
        id,
        scrollH: btn.scrollHeight,
        clientH: btn.clientHeight,
        btnBottom: btn.getBoundingClientRect().bottom,
        spanBottom: span.getBoundingClientRect().bottom
      }
    })
  )
}

export interface TodayGeometry {
  win: Box
  winScroll: [number, number]
  bodyScroll: [number, number]
  rows: Record<
    string,
    | (Box & {
        scrollH: number
        clientH: number
        scrollW: number
        clientW: number
        text: string
        figs: boolean
      })
    | null
  >
  chips: (Box & { text: string })[]
  barTop: number | null
}

const TODAY_ROWS = [
  'hud-today-header',
  'hud-today-amount',
  'hud-today-status',
  'hud-today-bonus'
] as const

export async function todayGeometry(page: Page): Promise<TodayGeometry | null> {
  return page.evaluate((rowIds) => {
    const win = document.querySelector<HTMLElement>('[data-testid="hud-today"]')
    const body = win?.querySelector<HTMLElement>('.pq-window-body')
    if (!win || !body) return null
    const box = (el: Element): Box => {
      const r = el.getBoundingClientRect()
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }
    }
    const rows: TodayGeometry['rows'] = {}
    for (const id of rowIds) {
      const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
      rows[id] = el
        ? {
            ...box(el),
            scrollH: el.scrollHeight,
            clientH: el.clientHeight,
            scrollW: el.scrollWidth,
            clientW: el.clientWidth,
            text: el.textContent?.trim() ?? '',
            figs: el.querySelector('.pq-figs') !== null
          }
        : null
    }
    const status = document.querySelector('[data-testid="hud-today-status"]')
    const chips = Array.from(status?.querySelectorAll('[data-ui="chip"]') ?? []).map((c) => ({
      ...box(c),
      text: c.textContent?.trim() ?? ''
    }))
    const bar = document.querySelector('[data-testid="timer-bar"]')
    return {
      win: box(win),
      winScroll: [win.scrollHeight, win.clientHeight],
      bodyScroll: [body.scrollHeight, body.clientHeight],
      rows,
      chips,
      barTop: bar ? box(bar).top : null
    }
  }, TODAY_ROWS)
}

type Row = NonNullable<TodayGeometry['rows'][string]>

/** Strict Today checks: every present row is unclipped, inside the window, and rows do not overlap. */
export function expectTodayStrict(g: TodayGeometry): void {
  expect(g.winScroll[0]).toBeLessThanOrEqual(g.winScroll[1])
  expect(g.bodyScroll[0]).toBeLessThanOrEqual(g.bodyScroll[1])
  const order: Row[] = []
  for (const id of TODAY_ROWS) {
    const r = g.rows[id]
    if (!r) continue
    expect(r.scrollH).toBeLessThanOrEqual(r.clientH)
    expect(r.scrollW).toBeLessThanOrEqual(r.clientW)
    expect(r.top).toBeGreaterThanOrEqual(g.win.top)
    expect(r.bottom).toBeLessThanOrEqual(g.win.bottom)
    expect(r.right).toBeLessThanOrEqual(g.win.right)
    expect(r.text.length).toBeGreaterThan(0)
    order.push(r)
  }
  for (let i = 1; i < order.length; i++) {
    expect(order[i].top).toBeGreaterThanOrEqual(order[i - 1].bottom - 0.01)
  }
  for (const c of g.chips) {
    expect(c.top).toBeGreaterThanOrEqual(g.win.top)
    expect(c.bottom).toBeLessThanOrEqual(g.win.bottom)
    expect(c.right).toBeLessThanOrEqual(g.win.right)
  }
  if (g.barTop !== null) {
    expect(g.win.bottom).toBeLessThanOrEqual(g.barTop)
  }
}

export async function restGeometry(page: Page): Promise<{
  scrollW: number
  clientW: number
  scrollH: number
  clientH: number
  rest: Box
  pips: Box[]
} | null> {
  return page.evaluate(() => {
    const rest = document.querySelector<HTMLElement>('.pq-hud [data-testid="rest-pips"]')
    if (!rest) return null
    const box = (el: Element): Box => {
      const r = el.getBoundingClientRect()
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }
    }
    return {
      scrollW: rest.scrollWidth,
      clientW: rest.clientWidth,
      scrollH: rest.scrollHeight,
      clientH: rest.clientHeight,
      rest: box(rest),
      pips: Array.from(rest.querySelectorAll('[data-testid="rest-pip"]')).map(box)
    }
  })
}

/**
 * Master fixture on the real widget: the actual `goal-rank` chip of the running app gets the text
 * GoalChips renders for a top-rank hero (`kind=text`, Top rank sentence at Full, rank name at Medium).
 * Its CSS, fonts and box are the live ones; only the string differs, as the demo hero is not at Master.
 */
export async function showMasterRank(page: Page, text: string): Promise<void> {
  await page.evaluate((t) => {
    const value = document.querySelector('[data-testid="goal-rank"] .pq-goal-value')
    if (!value) throw new Error('goal-rank chip missing')
    value.setAttribute('data-kind', 'text')
    value.textContent = t
  }, text)
}
