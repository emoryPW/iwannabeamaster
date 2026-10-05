// npm run test:e2e -- [args]  isolated build, playwright test against it, delete the build.
import { root } from './lib/aliases.mjs'
import { buildIso, removeIso } from './lib/build-iso.mjs'
import { binPath, run, taskId } from './lib/electron-env.mjs'

const args = process.argv.slice(2).filter((a) => a !== '--')
let dir
try {
  dir = await buildIso()
  const res = await run(
    process.execPath,
    [binPath('@playwright/test', 'cli.js'), 'test', ...args],
    {
      cwd: root,
      stdio: 'inherit',
      env: { IWBAM_APP_DIR: dir, PW_OUTPUT_DIR: `.pw/${taskId()}` }
    }
  )
  process.exitCode = res.code
} catch (err) {
  console.error(err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  if (dir) removeIso(dir)
}
