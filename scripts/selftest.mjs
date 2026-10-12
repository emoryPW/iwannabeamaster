// npm run selftest - isolated build, run `electron <dir>` headless with IWBAM_SELFTEST=1, assert the lines.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildIso, removeIso } from './lib/build-iso.mjs'
import { electronBinary, run } from './lib/electron-env.mjs'
import { parseSelftest } from './lib/selftest-parse.mjs'

// Local default 5000 ms; CI sets IWBAM_SELFTEST_BUDGET_MS higher so cold runners do not fail on timing alone.
const envBudget = Number(process.env.IWBAM_SELFTEST_BUDGET_MS)
const BUDGET_MS = Number.isFinite(envBudget) && envBudget > 0 ? envBudget : 5000
let dir
const userData = mkdtempSync(join(tmpdir(), 'iwbam-selftest-'))
try {
  dir = await buildIso()
  const started = Date.now()
  const res = await run(electronBinary(), [dir], {
    cwd: '/',
    env: { IWBAM_SELFTEST: '1', IWBAM_USER_DATA: userData },
    timeoutMs: 30000
  })
  const elapsed = Date.now() - started
  const { lines, problems } = parseSelftest(res.stdout)
  for (const l of lines) console.log(`SELFTEST ${JSON.stringify(l)}`)
  if (res.code !== 0) problems.push(`electron exited with ${res.code}\n${res.stderr.slice(-2000)}`)
  if (elapsed > BUDGET_MS) problems.push(`electron run took ${elapsed} ms (budget ${BUDGET_MS})`)
  console.log(`selftest electron run: ${elapsed} ms`)
  if (problems.length > 0) {
    console.error(problems.join('\n'))
    process.exitCode = 1
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  if (dir) removeIso(dir)
  rmSync(userData, { recursive: true, force: true })
}
