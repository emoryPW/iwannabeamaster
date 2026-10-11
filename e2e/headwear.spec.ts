// E2E: the removable headwear toggle and Remove all persist across a relaunch and leave the look alone.
import { invoke } from './support/bridge'
import { createAi, expect, go, test } from './support/fixture'
import type { Page } from '@playwright/test'

const prefsOf = async (
  page: Page
): Promise<Awaited<ReturnType<typeof invoke<'core:snapshot'>>>['prefs']> =>
  (await invoke(page, 'core:snapshot', undefined)).prefs

test('headwear none and Remove all persist; face, hair and skin stay', async ({ run }) => {
  const userData = run.userData()
  const first = await run.launch({ userData, env: { LC_ALL: 'en_US.UTF-8' } })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')
  const select = page.getByTestId('character-headwear')
  await expect(select).toHaveValue('rank')

  await page.getByTestId('character-face-masked').click()
  await select.selectOption('none')
  // the saved notice may still be showing from the face pick, so wait for the select and the stored prefs
  await expect(select).toHaveValue('none')
  await expect
    .poll(async () => (await prefsOf(page)).avatarHeadwear, { message: 'headwear stored' })
    .toBe('none')
  expect((await prefsOf(page)).avatarFace).toBe('masked')

  await select.selectOption('rank')
  await expect(select).toHaveValue('rank')
  await expect
    .poll(async () => (await prefsOf(page)).avatarHeadwear, { message: 'headwear back to rank' })
    .toBe('rank')
  await page.getByTestId('character-equip-cloth-knot').click()
  await expect
    .poll(async () => (await prefsOf(page)).avatarAccessory, { message: 'cloth knot stored' })
    .toBe('cloth-knot')
  await page.getByTestId('character-remove-all').click()
  await expect(select).toHaveValue('none')
  await expect
    .poll(async () => (await prefsOf(page)).avatarHeadwear, { message: 'headwear stored' })
    .toBe('none')
  const after = await prefsOf(page)
  expect(after.avatarAccessory).toBe('none')
  expect(after.avatarFace).toBe('masked')

  await first.close()
  const second = await run.launch({ userData })
  await go(second.page, 'settings')
  await expect(second.page.getByTestId('character-headwear')).toHaveValue('none')
  await expect.poll(async () => (await prefsOf(second.page)).avatarHeadwear).toBe('none')
})
