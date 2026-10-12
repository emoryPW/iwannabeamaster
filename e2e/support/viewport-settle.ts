// Waits until a page has really adopted configureViewport's metrics (real Chromium, pixel skin).
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

interface ViewportState {
  dpr: number
  innerW: number
  innerH: number
  rootW: number
  rootH: number
  uiScale: string
  tier: string | null
}

const viewportState = (page: Page): Promise<ViewportState> =>
  page.evaluate(() => {
    const root = document.documentElement
    return {
      dpr: window.devicePixelRatio,
      innerW: window.innerWidth,
      innerH: window.innerHeight,
      rootW: root.clientWidth,
      rootH: root.clientHeight,
      uiScale: root.style.getPropertyValue('--ui-scale'),
      tier: root.getAttribute('data-tier')
    }
  })

/**
 * Waits for the page to have really adopted the requested metrics: the browser reports that DPR and size, and the
 * app's appearance code has written a `--ui-scale` that belongs to that DPR (an integer grain over the DPR).
 * The grain, the tier maths and the expected tiers are the app's own and are not duplicated here; on a timeout
 * the failure carries the measured state, so a stale DPR, a stale scale or a stale size can be told apart.
 */
export async function settleViewport(
  page: Page,
  want: { width: number; height: number; dpr: number }
): Promise<void> {
  const ok = (s: ViewportState): boolean => {
    const grain = Number(s.uiScale) * s.dpr
    return (
      Math.abs(s.dpr - want.dpr) < 0.001 &&
      s.innerW === want.width &&
      s.innerH === want.height &&
      s.rootW === want.width &&
      s.rootH === want.height &&
      grain >= 1 &&
      Math.abs(grain - Math.round(grain)) < 0.001
    )
  }
  const deadline = Date.now() + 10_000
  let last = await viewportState(page)
  while (!ok(last) && Date.now() < deadline) {
    await page.waitForTimeout(50)
    last = await viewportState(page)
  }
  expect(
    ok(last),
    `viewport never settled: wanted ${JSON.stringify(want)}, got ${JSON.stringify(last)}`
  ).toBe(true)
}
