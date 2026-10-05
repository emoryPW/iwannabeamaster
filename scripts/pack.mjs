// npm run pack:mac | pack:mac:universal | pack:win | dist:mac | dist:win
// Builds out/ (the packaged app's main entry), then runs electron-builder `dir` targets.
import { root } from './lib/aliases.mjs'
import { binPath, run } from './lib/electron-env.mjs'

const TARGETS = {
  mac: { flags: ['--mac', 'dir', '--arm64'], release: false },
  'mac-universal': { flags: ['--mac', 'dir', '--universal'], release: false },
  win: { flags: ['--win', 'dir', '--x64'], release: false },
  'dist-mac': { flags: ['--mac', 'dir', '--arm64'], release: true },
  'dist-win': { flags: ['--win', 'dir', '--x64'], release: true }
}
const argv = process.argv.slice(2).filter((a) => a !== '--')
const target = TARGETS[argv[0] ?? '']
if (!target) {
  console.error(`usage: node scripts/pack.mjs <${Object.keys(TARGETS).join('|')}> [--release]`)
  process.exit(2)
}
const release = target.release || argv.includes('--release')
const env = release ? { IWBAM_RELEASE: '1' } : {}

const build = await run(
  process.execPath,
  [binPath('electron-vite', 'bin/electron-vite.js'), 'build'],
  { cwd: root, stdio: 'inherit', env }
)
if (build.code !== 0) process.exit(build.code)
const pack = await run(
  process.execPath,
  [
    binPath('electron-builder', 'cli.js'),
    ...target.flags,
    '-c',
    'electron-builder.yml',
    '--publish',
    'never'
  ],
  { cwd: root, stdio: 'inherit', env }
)
process.exitCode = pack.code
