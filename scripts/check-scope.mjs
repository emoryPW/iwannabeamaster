// npm run check:scope -- <path>...  Type and lint diagnostics inside the given paths only.
// Foreign diagnostics are counted and ignored. Exit 1 only for owned diagnostics.
import { relative, resolve } from 'node:path'
import { root } from './lib/aliases.mjs'
import { binPath, run } from './lib/electron-env.mjs'

const paths = process.argv.slice(2).filter((a) => a !== '--')
if (paths.length === 0) {
  console.error('usage: npm run check:scope -- <path>...')
  process.exit(2)
}
const owned = paths.map((p) => relative(root, resolve(root, p)).replaceAll('\\', '/'))
const isOwned = (file) =>
  owned.some((o) => file === o || file.startsWith(o.replace(/\/$/, '') + '/'))

const tsc = binPath('typescript', 'bin/tsc')
const projects = ['core', 'node', 'web', 'test']
const results = await Promise.all(
  projects.map((p) =>
    run(
      process.execPath,
      [
        tsc,
        '--noEmit',
        '--composite',
        'false',
        '--incremental',
        'false',
        '--pretty',
        'false',
        '-p',
        `tsconfig.${p}.json`
      ],
      { cwd: root }
    )
  )
)

// A diagnostic starts with `path(line,col): error TSnnnn:` or `error TSnnnn:`; indented lines continue it.
const start = /^(?:(.+?)\((\d+),(\d+)\): )?(?:error|warning) TS\d+:/
const seen = new Set()
const ownedDiags = []
let foreign = 0
for (const res of results) {
  let current
  const flush = () => {
    if (!current) return
    const key = current.lines.join('\n')
    if (!seen.has(key)) {
      seen.add(key)
      if (current.file === undefined || isOwned(current.file)) ownedDiags.push(key)
      else foreign++
    }
    current = undefined
  }
  for (const line of (res.stdout + res.stderr).split(/\r?\n/)) {
    const m = start.exec(line)
    if (m) {
      flush()
      const file = m[1] ? relative(root, resolve(root, m[1])).replaceAll('\\', '/') : undefined
      current = { file, lines: [line] }
    } else if (current && /^\s/.test(line)) current.lines.push(line)
    else flush()
  }
  flush()
}
for (const d of ownedDiags) console.log(d)
console.log(`FOREIGN (ignored): ${foreign}`)

const lint = await run(
  process.execPath,
  [
    binPath('eslint', 'bin/eslint.js'),
    '--no-cache',
    '--no-error-on-unmatched-pattern',
    '--max-warnings',
    '0',
    ...paths
  ],
  { cwd: root, stdio: 'inherit' }
)
process.exitCode = ownedDiags.length > 0 || lint.code !== 0 ? 1 : 0
