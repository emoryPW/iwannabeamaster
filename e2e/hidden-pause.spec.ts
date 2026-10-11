// E2E-HIDDEN: html[data-hidden] really pauses the MaterialBadge sheet and the celebration halos in Chromium
// (css/hidden.pause.test.ts only matches CSS text). Hidden is emulated: the app's own visibilitychange handler sets
// the attribute, so the check is on what Chromium then reports as animation-play-state and Animation.playState.
import { expect, test } from './support/fixture'

const FX = '.pq-mat-fx .pq-mat-sheet, .pq-cel-halo1, .pq-cel-halo2'

test('hidden window pauses MaterialBadge and halo animations, visible resumes them', async ({
  run
}) => {
  const { page } = await run.launch({
    env: {
      IWBAM_START_HASH: '#/achievements?demo=1&celebrate=material:practice-day:5&results=never'
    }
  })
  await page.waitForSelector('[role=dialog]', { timeout: 15_000 })
  // The halos belong to beats a dev hash cannot reach, so probes with their real class names stand in for them.
  await page.evaluate(() => {
    for (const c of ['pq-cel-halo1', 'pq-cel-halo2']) {
      const e = document.createElement('div')
      e.className = `pq-cel-halo ${c} pq-anim`
      document.body.append(e)
    }
  })
  const states = (): Promise<{ cls: string; name: string; play: string; anims: string[] }[]> =>
    page.evaluate((sel) => {
      return [...document.querySelectorAll(sel)].map((e) => ({
        cls: e.getAttribute('class') ?? '',
        name: getComputedStyle(e).animationName,
        play: getComputedStyle(e).animationPlayState,
        anims: e.getAnimations().map((a) => a.playState)
      }))
    }, FX)
  const setHidden = (hidden: boolean): Promise<void> =>
    page.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h })
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => (h ? 'hidden' : 'visible')
      })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)

  // visible: the infinite halos run (the promotion sheet runs once and may already be finished)
  const live = (await states()).filter((e) => e.cls.includes('pq-cel-halo'))
  expect(live.map((e) => e.cls.includes('halo1'))).toContain(true)
  for (const e of live) {
    expect(e.name).not.toBe('none')
    expect(e.play).toBe('running')
    expect(e.anims).toContain('running')
  }

  await setHidden(true)
  await expect(page.locator('html')).toHaveAttribute('data-hidden', '')
  const hidden = await states()
  expect(hidden.some((e) => e.cls.includes('pq-mat-sheet'))).toBe(true)
  expect(hidden.some((e) => e.cls.includes('pq-cel-halo'))).toBe(true)
  for (const e of hidden.filter((x) => x.name !== 'none')) {
    expect(e.play, e.cls).toBe('paused')
    expect(e.anims, e.cls).not.toContain('running')
  }

  await setHidden(false)
  await expect(page.locator('html')).not.toHaveAttribute('data-hidden', /.*/)
  const back = (await states()).filter((e) => e.cls.includes('pq-cel-halo'))
  for (const e of back) expect(e.play).toBe('running')
})
