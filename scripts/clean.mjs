// npm run clean - remove build, coverage and scratch output.
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { root } from './lib/aliases.mjs'

for (const d of [
  'out',
  '.out',
  'dist',
  'dist-steam',
  '.coverage',
  '.shots',
  '.pw',
  '.cache',
  'test-results'
]) {
  rmSync(join(root, d), { recursive: true, force: true })
}
