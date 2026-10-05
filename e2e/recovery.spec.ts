// E2E-06 and E2E-07: a killed process shows the recovered notice; a corrupt save falls back to a backup.
import { invoke } from './support/bridge'
import { expect, nodeId, test } from './support/fixture'

test('SIGKILL mid-timer then relaunch shows the recovered notice', async ({ run }) => {
  const userData = run.userData('--preset', 'near100')
  const first = await run.launch({ userData })
  const leaf = await nodeId(first.page, 'Linear algebra')
  const started = await invoke(first.page, 'core:dispatch', {
    t: 'timer.start',
    nodeId: leaf,
    mode: 'stopwatch'
  })
  expect(started.ok).toBe(true)
  await expect(first.page.getByTestId('timer-elapsed')).toBeVisible()
  await first.page.waitForTimeout(3000) // timer.json is written while the timer runs

  const proc = first.app.process()
  const exited = new Promise<void>((resolve) => proc.once('exit', () => resolve()))
  proc.kill('SIGKILL')
  await exited

  const second = await run.launch({ userData })
  await expect(second.page.getByTestId('timer-recovered')).toBeVisible()
  const snap = await invoke(second.page, 'core:snapshot', undefined)
  expect(snap.notices.map((n) => n.kind)).toContain('recovered')
  await second.page.getByTestId('recovered-ok').click()
  await expect(second.page.getByTestId('timer-recovered')).toHaveCount(0)
  expect(snap.timer.kind).toBe('idle')
  expect(snap.doc.sessions.length).toBeGreaterThanOrEqual(11)
})

test('a corrupt save falls back to a backup and says so', async ({ run }) => {
  const userData = run.userData('--preset', 'near100', '--corrupt')
  const { page } = await run.launch({ userData })
  const snap = await invoke(page, 'core:snapshot', undefined)
  const recovered = snap.notices.find((n) => n.kind === 'recovered')
  expect(recovered).toBeDefined()
  expect(recovered?.params.source).not.toBe('empty')
  expect(snap.readonly).toBe(false)
  expect(snap.doc.sessions).toHaveLength(10)
  await expect(page.getByTestId('app-header')).toBeVisible()
})
