// E2E-FLASHY: the Settings switch sets html[data-flashy]; the sheen scheduler then marks exactly one window at a
// time (about every 10 s, rotating) and emulated hidden pauses it.
import { expect, go, test } from './support/fixture'
import { PINNED_NOW, configureViewport } from './support/shell-layout'

test('Flashy outlines: one window sweeps at a time, rotates, and pauses while hidden', async ({
  run
}) => {
  test.setTimeout(60_000)
  const hash = `#/home?demo=1&lang=en&now=${PINNED_NOW}&tz=0`
  const { app, page } = await run.launch({ env: { IWBAM_START_HASH: hash }, dpr: 1 })
  await configureViewport(app, page, { width: 1280, height: 800, dpr: 1 })
  const root = page.locator('html')
  await expect(root).not.toHaveAttribute('data-flashy', /.*/)

  await go(page, 'settings')
  const sw = page.getByTestId('settings-flashy')
  await sw.click()
  await expect(sw).toHaveAttribute('aria-checked', 'true')
  await expect(root).toHaveAttribute('data-flashy', '')
  await go(page, 'home')

  const sheen = page.locator('[data-sheen]')
  const which = (): Promise<string> =>
    page.evaluate(() => {
      const els = [...document.querySelectorAll('[data-sheen]')]
      const all = [...document.querySelectorAll("[data-ui='panel']")]
      return els.map((e) => all.indexOf(e)).join(',')
    })
  const setHidden = (hidden: boolean): Promise<void> =>
    page.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h })
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => (h ? 'hidden' : 'visible')
      })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)

  await expect(sheen).toHaveCount(1, { timeout: 13_000 })
  const first = await which()
  await expect(sheen).toHaveCount(0, { timeout: 4_000 })
  await expect(sheen).toHaveCount(1, { timeout: 13_000 })
  expect(await which()).not.toBe(first)

  await setHidden(true)
  await expect(root).toHaveAttribute('data-hidden', '')
  await expect(sheen).toHaveCount(0)
  await page.waitForTimeout(11_500)
  await expect(sheen).toHaveCount(0)

  await setHidden(false)
  await expect(sheen).toHaveCount(1, { timeout: 11_000 })
})
