// npm run build:check - isolated build, verify the three entry files, delete the directory.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { buildIso, removeIso } from './lib/build-iso.mjs'

let dir
try {
  dir = await buildIso()
  const missing = ['main/index.js', 'preload/index.js', 'renderer/index.html'].filter(
    (f) => !existsSync(join(dir, f))
  )
  if (missing.length > 0) throw new Error(`missing build outputs: ${missing.join(', ')}`)
  console.log('build:check ok')
} catch (err) {
  console.error(err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  if (dir) removeIso(dir)
}
