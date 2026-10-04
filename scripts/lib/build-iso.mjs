// Isolated build: electron-vite build into .out/<task>-<pid> (inside the repo so require('steamworks.js') resolves).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { root } from './aliases.mjs'
import { binPath, run, taskId } from './electron-env.mjs'

/** @returns {Promise<string>} absolute path of the build directory */
export async function buildIso() {
  const dir = join(root, '.out', `${taskId()}-${process.pid}`)
  mkdirSync(dir, { recursive: true })
  const bin = binPath('electron-vite', 'bin/electron-vite.js')
  const res = await run(process.execPath, [bin, 'build', '--outDir', dir], { cwd: root }).catch(
    (err) => ({ code: 1, stdout: '', stderr: String(err) })
  )
  if (res.code !== 0) {
    removeIso(dir)
    throw new Error(`electron-vite build failed (${res.code})\n${res.stdout}\n${res.stderr}`)
  }
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({ name: pkg.name, version: pkg.version, main: 'main/index.js' }, null, 2)
  )
  return dir
}

export function removeIso(dir) {
  rmSync(dir, { recursive: true, force: true })
}
