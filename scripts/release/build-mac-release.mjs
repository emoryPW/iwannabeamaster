// node scripts/release/build-mac-release.mjs   (the universal depot build; `npm run dist:mac` is the arm64 release-mode dir)
// Signed and notarized universal macOS build (PLAN 11.3). Requires, in the environment:
//   CSC_NAME   "Developer ID Application: <Name> (<TEAMID>)" certificate in the login keychain
//   APPLE_API_KEY (path to AuthKey_<id>.p8), APPLE_API_KEY_ID, APPLE_API_ISSUER   (App Store Connect API key)
//   or APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD, APPLE_TEAM_ID
// Then verifies: check:bundle in release mode, pack-verify, codesign, stapler and Gatekeeper assessment.
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { run } from '../lib/electron-env.mjs'

const root = resolve(import.meta.dirname, '..', '..')
const env = process.env
const hasApiKey = env.APPLE_API_KEY && env.APPLE_API_KEY_ID && env.APPLE_API_ISSUER
const hasAppleId = env.APPLE_ID && env.APPLE_APP_SPECIFIC_PASSWORD && env.APPLE_TEAM_ID
const missing = []
if (!env.CSC_NAME) missing.push('CSC_NAME')
if (!hasApiKey && !hasAppleId)
  missing.push(
    'APPLE_API_KEY+APPLE_API_KEY_ID+APPLE_API_ISSUER (or APPLE_ID+APPLE_APP_SPECIFIC_PASSWORD+APPLE_TEAM_ID)'
  )
if (missing.length > 0) {
  console.error(`build-mac-release: missing ${missing.join(', ')} (docs/release/SIGNING.md)`)
  process.exit(1)
}

const node = process.execPath
const step = async (label, cmd, args, extraEnv = {}) => {
  console.log(`\n== ${label}`)
  const res = await run(cmd, args, { cwd: root, stdio: 'inherit', env: extraEnv })
  if (res.code !== 0) {
    console.error(`build-mac-release: ${label} failed (${res.code})`)
    process.exit(res.code)
  }
}
const identity = env.CSC_NAME.replace(/^Developer ID Application:\s*/, '')
const releaseEnv = { IWBAM_RELEASE: '1' }

await step(
  'build (release)',
  node,
  [join(root, 'node_modules/electron-vite/bin/electron-vite.js'), 'build'],
  releaseEnv
)
await step(
  'check:bundle (release)',
  node,
  [join(root, 'scripts/check-bundle.mjs'), '--release'],
  releaseEnv
)
await step(
  'electron-builder (universal, sign, notarize)',
  node,
  [
    join(root, 'node_modules/electron-builder/cli.js'),
    '--mac',
    'dir',
    '--universal',
    '-c',
    'electron-builder.yml',
    `-c.mac.identity=${identity}`,
    '-c.mac.notarize=true',
    '--publish',
    'never'
  ],
  releaseEnv
)

const app = join(root, 'dist', 'mac-universal', 'I Wanna Be A Master.app')
if (!existsSync(app)) {
  console.error(`build-mac-release: ${app} was not produced`)
  process.exit(1)
}
await step('pack-verify', node, [join(root, 'scripts/pack-verify.mjs'), 'mac-universal'])
await step('codesign --verify', 'codesign', ['--verify', '--deep', '--strict', '--verbose=2', app])
await step('stapler validate', 'xcrun', ['stapler', 'validate', app])
await step('Gatekeeper assessment', 'spctl', ['--assess', '--type', 'execute', '--verbose=4', app])
console.log('\nbuild-mac-release: ok. Upload with scripts/release/upload-mac.sh')
