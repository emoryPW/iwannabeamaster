// Compact rail and HUD streak geometry for e2e/shell-layout.spec.ts (real Chromium, pixel skin).
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

interface Box {
  top: number
  bottom: number
  left: number
  right: number
}

interface RailSnapshot {
  side: Box
  menu: Box
  navView: Box & { scrollTop: number; scrollH: number; clientH: number }
  status: Box
  dot: Box | null
  sideScroll: { top: number; scrollH: number; clientH: number }
  pageScrollTop: number
  statusAfterNav: boolean
  dotInStatus: boolean
  focusId: string | null
  focus: Box | null
  tip: (Box & { position: string; visible: boolean; inSide: boolean; inNav: boolean }) | null
  barTop: number | null
  vh: number
  vw: number
}

/** Compact rail geometry: the column, its one nav scroller, the status cell and the focus tooltip. */
async function railSnapshot(page: Page): Promise<RailSnapshot> {
  return page.evaluate(() => {
    const q = <T extends HTMLElement>(s: string): T | null => document.querySelector<T>(s)
    const box = (el: Element | null): Box => {
      const r = (el ?? document.body).getBoundingClientRect()
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }
    }
    const side = q('.pq-side')
    const nav = q('[data-testid="menu-window"] .pq-menu-nav')
    const status = q('[data-testid="menu-rail-status"]')
    const dot = q('[data-testid="steam-dot"]')
    const tip = q('[data-testid="nav-tooltip"]')
    const bar = q('[data-testid="timer-bar"]')
    const f = document.activeElement
    const link = f?.closest('[data-testid="menu-window"] nav a') ?? null
    if (!side || !nav || !status) throw new Error('compact rail elements are missing')
    return {
      side: box(side),
      menu: box(q('[data-testid="menu-window"]')),
      navView: {
        ...box(nav),
        scrollTop: nav.scrollTop,
        scrollH: nav.scrollHeight,
        clientH: nav.clientHeight
      },
      status: box(status),
      dot: dot ? box(dot) : null,
      sideScroll: { top: side.scrollTop, scrollH: side.scrollHeight, clientH: side.clientHeight },
      pageScrollTop: document.scrollingElement?.scrollTop ?? 0,
      statusAfterNav: !!(nav.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING),
      dotInStatus: !!dot && status.contains(dot),
      focusId: link?.getAttribute('data-testid') ?? f?.getAttribute('data-testid') ?? null,
      focus: f ? box(f) : null,
      tip: tip
        ? (() => {
            const cs = getComputedStyle(tip)
            const r = tip.getBoundingClientRect()
            return {
              ...box(tip),
              position: cs.position,
              visible:
                cs.display !== 'none' &&
                cs.visibility === 'visible' &&
                Number(cs.opacity) > 0 &&
                r.width > 0 &&
                r.height > 0,
              inSide: side.contains(tip),
              inNav: nav.contains(tip)
            }
          })()
        : null,
      barTop: bar ? box(bar).top : null,
      vh: window.innerHeight,
      vw: window.innerWidth
    }
  })
}

/**
 * Waits until the focus tooltip has settled: it exists, is centred on the focused link and its rect is
 * identical over two animation frames (focus scrolls the nav, and the tooltip re-places on that scroll).
 */
async function settleTip(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolve) => {
        const rect = (): string | null => {
          const tip = document.querySelector('[data-testid="nav-tooltip"]')
          const f = document.activeElement
          if (!tip || !f) return null
          const t = tip.getBoundingClientRect()
          const l = f.getBoundingClientRect()
          if (t.width === 0 || Math.abs((t.top + t.bottom) / 2 - (l.top + l.bottom) / 2) > 1)
            return null
          return [t.left, t.top, t.right, t.bottom, l.top].join()
        }
        const a = rect()
        if (a === null) return resolve(false)
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(rect() === a)))
      })
  )
}

/** Structure plus keyboard proof of the Compact rail: ArrowDown roves 8 links, Tab reaches the LED. */
export async function expectCompactRail(page: Page, expectOverflow: boolean): Promise<void> {
  const ids = await page.$$eval('[data-testid="menu-window"] nav a[href]', (els) =>
    els.map((e) => e.getAttribute('data-testid') ?? '')
  )
  expect(ids).toHaveLength(8)
  const eps = 0.5
  const tops = new Set<number>()
  for (let i = 0; i < ids.length; i++) {
    if (i === 0) await page.getByTestId(ids[0]).focus()
    else await page.keyboard.press('ArrowDown')
    await expect(page.getByTestId(ids[i])).toBeFocused()
    await settleTip(page)
    const s = await railSnapshot(page)
    tops.add(s.navView.scrollTop)
    expect(s.statusAfterNav).toBe(true)
    expect(s.focusId).toBe(ids[i])
    expect(s.focus?.top ?? -1).toBeGreaterThanOrEqual(s.navView.top - eps)
    expect(s.focus?.bottom ?? 1e9).toBeLessThanOrEqual(s.navView.bottom + eps)
    // The nav scrolls inside; the outer column and the page never do
    expect(s.sideScroll.top).toBe(0)
    expect(s.sideScroll.scrollH).toBeLessThanOrEqual(s.sideScroll.clientH)
    expect(s.pageScrollTop).toBe(0)
    expect(s.menu.bottom).toBeLessThanOrEqual(s.side.bottom + eps)
    expect(s.side.bottom).toBeLessThanOrEqual((s.barTop ?? s.vh) + eps)
    // The rail tooltip is portaled outside .pq-side, so the nav clip viewport (not the outer decorative
    // frame) is the clip that matters: it is visible, fixed, in the viewport and right of the nav and the link.
    expect(s.tip).not.toBeNull()
    expect(s.tip?.position).toBe('fixed')
    expect(s.tip?.visible).toBe(true)
    expect(s.tip?.inSide).toBe(false)
    expect(s.tip?.inNav).toBe(false)
    expect(s.tip?.left ?? 0).toBeGreaterThanOrEqual(s.navView.right - eps)
    expect(s.tip?.left ?? 0).toBeGreaterThanOrEqual((s.focus?.right ?? 1e9) - eps)
    expect(s.tip?.right ?? 1e9).toBeLessThanOrEqual(s.vw)
    expect(s.tip?.top ?? -1).toBeGreaterThanOrEqual(0)
    expect(s.tip?.bottom ?? 1e9).toBeLessThanOrEqual(s.vh)
  }
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('nav-tooltip')).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(page.getByTestId('steam-dot')).toBeFocused()
  const s = await railSnapshot(page)
  expect(s.dotInStatus).toBe(true)
  const d = s.dot as Box
  for (const outer of [s.status, s.menu, s.side]) {
    expect(d.top).toBeGreaterThanOrEqual(outer.top - eps)
    expect(d.bottom).toBeLessThanOrEqual(outer.bottom + eps)
    expect(d.left).toBeGreaterThanOrEqual(outer.left - eps)
    expect(d.right).toBeLessThanOrEqual(outer.right + eps)
  }
  expect(d.bottom).toBeLessThanOrEqual((s.barTop ?? s.vh) + eps)
  expect(s.sideScroll.top).toBe(0)
  const overflow = s.navView.scrollH > s.navView.clientH
  if (expectOverflow) {
    expect(overflow).toBe(true)
    expect(tops.size).toBeGreaterThan(1)
  }
}

/** HUD streak emblem: no clipping; Best stays accessible, and at Tight is standard sr-only text. */
export async function expectStreakEmblem(page: Page, tight: boolean): Promise<void> {
  const g = await page.evaluate(() => {
    const em = document.querySelector<HTMLElement>('.pq-hud [data-testid="streak-emblem"]')
    const best = em?.querySelector<HTMLElement>('[data-testid="streak-best"]')
    const days = em?.querySelector<HTMLElement>('[data-testid="streak-days"]')
    const svg = em?.querySelector<SVGElement>('.pq-emblem-flame > svg')
    if (!em || !best || !days || !svg) return null
    const cs = getComputedStyle(best)
    const probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;visibility:hidden;width:calc(1 * var(--px));height:0'
    document.body.appendChild(probe)
    const px = probe.getBoundingClientRect().width
    probe.remove()
    const sr = svg.getBoundingClientRect()
    return {
      scrollH: em.scrollHeight,
      clientH: em.clientHeight,
      scrollW: em.scrollWidth,
      clientW: em.clientWidth,
      px,
      flame: [sr.width, sr.height],
      best: best.textContent?.trim() ?? '',
      days: days.textContent?.trim() ?? '',
      display: cs.display,
      visibility: cs.visibility,
      hidden: best.closest('[aria-hidden="true"]') !== null,
      pos: cs.position,
      clip: cs.clipPath,
      bw: best.getBoundingClientRect().width,
      bh: best.getBoundingClientRect().height
    }
  })
  expect(g).not.toBeNull()
  if (!g) return
  expect(g.scrollH).toBeLessThanOrEqual(g.clientH)
  expect(g.scrollW).toBeLessThanOrEqual(g.clientW)
  expect(Math.abs(g.flame[0] - 9 * g.px)).toBeLessThanOrEqual(0.5)
  expect(Math.abs(g.flame[1] - 12 * g.px)).toBeLessThanOrEqual(0.5)
  expect(g.days.length).toBeGreaterThan(0)
  expect(g.best.length).toBeGreaterThan(0)
  expect(g.display).not.toBe('none')
  expect(g.visibility).toBe('visible')
  expect(g.hidden).toBe(false)
  if (tight) {
    expect(g.pos).toBe('absolute')
    expect(g.clip).toContain('inset')
    expect(g.bw).toBeLessThanOrEqual(1.01)
    expect(g.bh).toBeLessThanOrEqual(1.01)
  }
}

/**
 * Tight hero window (24 art outer, 18 inner): the window and its two rows keep their own scroll boxes
 * unclipped, the pips stay visible, and the "1 pip = N h" caption stays as screen-reader-only text
 * whose hours-per-pip also sit in the window title.
 */
export async function expectTightHero(page: Page): Promise<void> {
  const g = await page.evaluate(() => {
    const hero = document.querySelector<HTMLElement>('[data-testid="hud-hero"]')
    const q = (el: Element | null): { sh: number; ch: number; sw: number; cw: number } | null =>
      el
        ? { sh: el.scrollHeight, ch: el.clientHeight, sw: el.scrollWidth, cw: el.clientWidth }
        : null
    const cap = hero?.querySelector<HTMLElement>('.pq-hud-cap') ?? null
    const capBox = cap?.getBoundingClientRect()
    return {
      hero: q(hero ?? null),
      l14: q(hero?.querySelector('.pq-hud-l14') ?? null),
      l6: q(hero?.querySelector('.pq-hud-l6') ?? null),
      pips: hero?.querySelector('[data-testid="hud-xp"]')?.getBoundingClientRect().height ?? 0,
      capText: cap?.textContent ?? '',
      capSize: capBox ? [capBox.width, capBox.height] : null,
      title: hero?.querySelector('.pq-hud-lines')?.getAttribute('title') ?? ''
    }
  })
  for (const box of [g.hero, g.l14, g.l6]) {
    expect(box).not.toBeNull()
    if (!box) continue
    expect(box.sh).toBeLessThanOrEqual(box.ch)
    expect(box.sw).toBeLessThanOrEqual(box.cw)
  }
  expect(g.pips).toBeGreaterThan(0)
  expect(g.capText).toMatch(/\d/)
  expect(g.capSize).toEqual([1, 1])
  expect(g.title).toContain(g.capText)
}

/**
 * Readable streak emblem at Full and Medium: Days and Best are each their own unclipped, single-line box
 * (a Best that wraps onto a third line grows the emblem past its 60 px inner height), and the HUD row stays
 * inside its own box and the viewport.
 */
export async function expectStreakOneLine(page: Page): Promise<void> {
  const g = await page.evaluate(() => {
    const lines = (el: Element): number => {
      const r = document.createRange()
      r.selectNodeContents(el)
      return new Set(Array.from(r.getClientRects()).map((x) => Math.round(x.top))).size
    }
    const own = (el: HTMLElement): number[] => [
      el.scrollWidth,
      el.clientWidth,
      el.scrollHeight,
      el.clientHeight,
      lines(el)
    ]
    const em = document.querySelector<HTMLElement>('.pq-hud [data-testid="streak-emblem"]')
    const best = em?.querySelector<HTMLElement>('[data-testid="streak-best"]')
    const days = em?.querySelector<HTMLElement>('[data-testid="streak-days"]')
    const hud = document.querySelector<HTMLElement>('.pq-hud')
    if (!em || !best || !days || !hud) return null
    let right = 0
    for (const e of Array.from(hud.querySelectorAll('*'))) {
      const r = e.getBoundingClientRect()
      if (r.width > 0) right = Math.max(right, r.right)
    }
    const h = hud.getBoundingClientRect()
    return {
      em: own(em),
      days: own(days),
      best: own(best),
      hud: own(hud),
      right,
      hudRight: h.right,
      vw: window.innerWidth
    }
  })
  expect(g).not.toBeNull()
  if (!g) return
  for (const [sw, cw, sh, ch] of [g.em, g.days, g.best, g.hud]) {
    expect(sw).toBeLessThanOrEqual(cw)
    expect(sh).toBeLessThanOrEqual(ch)
  }
  expect(g.days[4]).toBe(1)
  expect(g.best[4]).toBe(1)
  expect(g.right).toBeLessThanOrEqual(g.hudRight + 0.5)
  expect(g.hudRight).toBeLessThanOrEqual(g.vw)
}
