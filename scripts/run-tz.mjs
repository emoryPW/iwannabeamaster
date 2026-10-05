// npm run test:tz -- [paths]  vitest (node project) once per time zone, TZ set through the child env.
import { root } from './lib/aliases.mjs'
import { binPath, run } from './lib/electron-env.mjs'

const ZONES = ['UTC', 'Asia/Kolkata', 'America/Los_Angeles', 'Pacific/Auckland']
const DEFAULT_PATHS = ['src/core/time', 'src/core/plan', 'src/core/progress', 'tests/tz']
const given = process.argv.slice(2).filter((a) => a !== '--')
const paths = given.length > 0 ? given : DEFAULT_PATHS
const vitest = binPath('vitest', 'vitest.mjs')

let failed = false
for (const tz of ZONES) {
  console.log(`\n== test:tz TZ=${tz}`)
  const res = await run(
    process.execPath,
    [vitest, 'run', '--project', 'node', '--passWithNoTests', '--coverage.enabled=false', ...paths],
    { cwd: root, stdio: 'inherit', env: { TZ: tz } }
  )
  if (res.code !== 0) {
    failed = true
    console.error(`test:tz failed under TZ=${tz}`)
  }
}
process.exitCode = failed ? 1 : 0
