// E2E: the Character section of Settings persists the face and refuses to equip a locked accessory.
import { invoke } from './support/bridge'
import { createAi, expect, go, test } from './support/fixture'
import { configureViewport } from './support/shell-layout'

test('the face choice persists across a relaunch and a locked accessory cannot be equipped', async ({
  run
}) => {
  const userData = run.userData()
  const first = await run.launch({ userData, env: { LC_ALL: 'en_US.UTF-8' } })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')
  await expect(page.getByTestId('settings-character')).toBeVisible()
  await expect(page.getByTestId('character-credits')).toContainText('0')
  await expect(page.getByTestId('character-equip-amethyst-orbit')).toBeDisabled()
  await expect(page.getByTestId('character-equip-cloth-knot')).toBeEnabled()

  await page.getByTestId('character-face-masked').click()
  await expect(page.getByTestId('character-saved')).toBeVisible()
  const snap = await invoke(page, 'core:snapshot', undefined)
  expect(snap.prefs.avatarFace).toBe('masked')
  expect(snap.prefs.avatarAccessory).toBe('none')

  await first.close()
  const second = await run.launch({ userData })
  await go(second.page, 'settings')
  await expect(second.page.getByTestId('character-face-masked')).toHaveAttribute(
    'aria-pressed',
    'true'
  )
})

test('Tight and short zh-CN: the Character face and accessory preview are really clickable', async ({
  run
}) => {
  const { app, page } = await run.launch({ env: { LC_ALL: 'zh_CN.UTF-8' }, dpr: 1 })
  await createAi(page)
  await go(page, 'settings')
  await page.getByTestId('settings-language').selectOption('zh-CN')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  // 200 % at DPR 1 is grain 2 (px 4): 960 x 640 is 240 x 160 art px, Tight and short.
  await page.getByTestId('settings-scale').selectOption('200')
  await configureViewport(app, page, { width: 960, height: 640, dpr: 1 })
  await expect(page.locator('html')).toHaveAttribute('data-tier', 'tight')
  await expect(page.locator('html')).toHaveAttribute('data-short', '')
  await expect(page.getByTestId('settings-character')).toBeVisible()

  // The Tight icon row sits above the main content: the side box must not overlap it.
  const boxes = await page.evaluate(() => {
    const r = (sel: string): { top: number; bottom: number } => {
      const b = (document.querySelector(sel) as HTMLElement).getBoundingClientRect()
      return { top: b.top, bottom: b.bottom }
    }
    return { side: r('.pq-side'), main: r('.pq-main') }
  })
  expect(boxes.side.bottom).toBeLessThanOrEqual(boxes.main.top)

  // G-09: celebration toasts sit bottom-right over the page; let them leave before the hit test.
  // A toast holds while the pointer rests on it, so park the pointer away from the toast area first.
  await page.mouse.move(2, 2)
  await expect(page.locator('.pq-cel-toast')).toHaveCount(0, { timeout: 20_000 })
  const calm = page.getByTestId('character-face-calm')
  await calm.scrollIntoViewIfNeeded()
  const hit = await calm.evaluate((el) => {
    const b = el.getBoundingClientRect()
    const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
    return {
      inside: t !== null && (t === el || el.contains(t)),
      inSide: t?.closest('.pq-side') != null
    }
  })
  expect(hit).toEqual({ inside: true, inSide: false })
  await calm.click()
  await expect(calm).toHaveAttribute('aria-pressed', 'true')

  const preview = page.getByTestId('character-try-cloth-knot')
  await preview.scrollIntoViewIfNeeded()
  await preview.click()
  await expect(preview).toHaveAttribute('aria-pressed', 'true')
})
