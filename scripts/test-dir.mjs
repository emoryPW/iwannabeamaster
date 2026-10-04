// npm run test:dir -- <dir-or-file>...  vitest (node + renderer projects) once per argument,
// with coverage restricted to it and the PLAN 10 gate for its prefix. `--all` runs the repo-wide gate.
import { statSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { root } from './lib/aliases.mjs'
import { binPath, run, taskId } from './lib/electron-env.mjs'
import { gateFor } from './lib/gates.mjs'

const vitest = binPath('vitest', 'vitest.mjs')
const reports = `.coverage/${taskId()}`
const base = [
  'run',
  '--project',
  'node',
  '--project',
  'renderer',
  '--coverage.enabled',
  `--coverage.reportsDirectory=${reports}`
]
const args = process.argv.slice(2).filter((a) => a !== '--')
let failed = false

async function vitestRun(extra, env = {}) {
  const res = await run(process.execPath, [vitest, ...base, ...extra], {
    cwd: root,
    stdio: 'inherit',
    env
  })
  if (res.code !== 0) failed = true
}

if (args[0] === '--all') {
  await vitestRun([], { IWBAM_GATES: 'all' })
} else if (args.length === 0) {
  console.error('usage: npm run test:dir -- <dir-or-file>... | --all')
  process.exit(2)
} else {
  for (const arg of args) {
    const rel = relative(root, resolve(root, arg)).replaceAll('\\', '/')
    let isFile = false
    try {
      isFile = statSync(resolve(root, rel)).isFile()
    } catch {
      /* a filter that is not a path: run it without restriction */
    }
    const isTest = /\.test\.tsx?$/.test(rel)
    let filter = rel
    let include = `${rel}/**/*.{ts,tsx}`
    if (isFile && !isTest) {
      filter = rel.replace(/\.tsx?$/, '')
      include = rel
    } else if (isFile) {
      include = rel.replace(/\.(perf\.)?test\.tsx?$/, '.{ts,tsx}')
    }
    const extra = [filter, `--coverage.include=${include}`]
    const gate = gateFor(rel)
    if (gate) {
      extra.push(`--coverage.thresholds.lines=${gate.lines}`)
      if (gate.branches !== undefined) extra.push(`--coverage.thresholds.branches=${gate.branches}`)
    }
    console.log(
      `\n== test:dir ${rel}${gate ? ` (gate lines ${gate.lines}${gate.branches ? `, branches ${gate.branches}` : ''})` : ' (no gate)'}`
    )
    await vitestRun(extra)
  }
}
process.exitCode = failed ? 1 : 0
