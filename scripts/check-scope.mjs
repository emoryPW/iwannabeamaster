// npm run check:scope -- <path>...  Type and lint diagnostics inside the given paths only.
// Foreign diagnostics are counted and ignored. Exit 1 only for owned diagnostics.
import { extname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { root } from './lib/aliases.mjs'
import { binPath, run } from './lib/electron-env.mjs'

const LINTABLE = new Set(['.ts', '.tsx', '.mts', '.mjs', '.js'])

/** Split paths into those ESLint can lint and those it cannot. A path without an extension (a directory) is passed on. */
export function splitLintable(paths) {
  const lintable = []
  const skipped = []
  for (const p of paths) {
    const ext = extname(p)
    if (ext === '' || LINTABLE.has(ext)) lintable.push(p)
    else skipped.push(p)
  }
  return { lintable, skipped }
}

async function main() {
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

  const { lintable, skipped } = splitLintable(paths)
  for (const f of skipped) console.log(`not linted: ${f}`)
  const lint =
    lintable.length === 0
      ? { code: 0 }
      : await run(
          process.execPath,
          [
            binPath('eslint', 'bin/eslint.js'),
            '--no-cache',
            '--no-error-on-unmatched-pattern',
            '--max-warnings',
            '0',
            ...lintable
          ],
          { cwd: root, stdio: 'inherit' }
        )
  process.exitCode = ownedDiags.length > 0 || lint.code !== 0 ? 1 : 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
