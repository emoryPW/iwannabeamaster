// Child-process helpers: every launcher uses these so env is set in code, never inline in npm scripts.
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

/** Copy of the environment without ELECTRON_RUN_AS_NODE and VSCODE_*; `extra` is merged on top. */
export function scrubbedEnv(extra = {}) {
  const env = { ...process.env }
  delete env.ELECTRON_RUN_AS_NODE
  for (const key of Object.keys(env)) if (key.startsWith('VSCODE_')) delete env[key]
  return { ...env, ...extra }
}

/** Task id used to name private output directories. */
export const taskId = () => process.env.IWBAM_TASK || 'x'

/** Absolute path of the Electron binary. */
export const electronBinary = () => createRequire(import.meta.url)('electron')

/** Resolve a bin script of an installed package, e.g. binPath('vitest', 'vitest.mjs'). */
export function binPath(pkg, file) {
  return resolve(import.meta.dirname, '..', '..', 'node_modules', pkg, file)
}

/**
 * Run a command, resolve with { code, stdout, stderr }. `stdio: 'inherit'` streams instead of capturing.
 * @param {string} cmd
 * @param {string[]} args
 * @param {{ env?: Record<string, string>, cwd?: string, stdio?: 'inherit' | 'pipe', timeoutMs?: number }} [opts]
 */
export function run(cmd, args, opts = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(cmd, args, {
      cwd: opts.cwd,
      env: scrubbedEnv(opts.env),
      stdio: opts.stdio === 'inherit' ? 'inherit' : ['ignore', 'pipe', 'pipe']
    })
    let stdout = ''
    let stderr = ''
    let timedOut = false
    child.stdout?.on('data', (d) => (stdout += d))
    child.stderr?.on('data', (d) => (stderr += d))
    const timer = opts.timeoutMs
      ? setTimeout(() => {
          timedOut = true
          child.kill('SIGKILL')
        }, opts.timeoutMs)
      : undefined
    child.on('error', reject)
    child.on('close', (code) => {
      clearTimeout(timer)
      resolvePromise({ code: timedOut ? 124 : (code ?? 1), stdout, stderr, timedOut })
    })
  })
}
