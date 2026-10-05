// E2E-05: export the save to JSON, then merge-import it into a profile that moved on.
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { invoke } from './support/bridge'
import { createAi, dismissNotices, expect, go, test } from './support/fixture'

test('export then merge-import keeps everything and adds nothing twice', async ({
  run
}, testInfo) => {
  const userData = run.userData('--preset', 'near100')
  const { app, page } = await run.launch({ userData })
  await dismissNotices(page)
  const target = join(testInfo.outputPath('export'), 'iwbam-export.json')
  mkdirSync(dirname(target), { recursive: true })
  await app.evaluate(({ dialog }, path) => {
    dialog.showSaveDialog = () => Promise.resolve({ canceled: false, filePath: path })
  }, target)

  await go(page, 'settings')
  await page.getByTestId('export-json').click()
  await expect(page.getByTestId('toast').first()).toBeVisible()
  const exported = JSON.parse(readFileSync(target, 'utf8')) as {
    format: string
    data: { sessions: unknown[] }
  }
  expect(exported.format).toBe('iwbam-save')
  expect(exported.data.sessions).toHaveLength(10)

  // A second, fresh profile merge-imports the exported file.
  const second = await run.launch({ userData: run.userData() })
  await dismissNotices(second.page)
  await createAi(second.page)
  const empty = await invoke(second.page, 'core:snapshot', undefined)
  expect(empty.doc.sessions).toHaveLength(0)

  await go(second.page, 'settings')
  await second.page.getByTestId('import-file').setInputFiles(target)
  await expect(
    second.page.getByTestId('toast').filter({ hasText: /Imported .* 10 sessions/ })
  ).toBeVisible()
  await expect
    .poll(async () => (await invoke(second.page, 'core:snapshot', undefined)).doc.sessions.length)
    .toBe(10)
  const after = await invoke(second.page, 'core:snapshot', undefined)
  expect(after.doc.sessions.map((s) => s.id).sort()).toEqual(
    Array.from({ length: 10 }, (_, i) => `seed-s${i + 1}`).sort()
  )
})
