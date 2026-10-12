// node scripts/pack-verify.mjs <mac-arm64|mac-universal|win>   (PLAN 11.2, research-4 G11, G14, G17)
// Verifies a packaged app in dist/: Steam addon and library unpacked side by side, architectures, language
// resources, no steam_appid.txt or electron-updater, release fuses, and (where the host can run it) the packaged
// selftest started from cwd `/` (also under `arch -x86_64` for the universal app).
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { root } from './lib/aliases.mjs'
import { run } from './lib/electron-env.mjs'
import { ROOTS } from './gen-third-party-notices.mjs'
import { peIconCounts } from './lib/pe-icons.mjs'
import { parseSelftest } from './lib/selftest-parse.mjs'

const PRODUCT = 'I Wanna Be A Master'
const TARGETS = {
  'mac-arm64': { dir: 'mac-arm64', os: 'mac', archs: ['arm64'] },
  'mac-universal': { dir: 'mac-universal', os: 'mac', archs: ['x86_64', 'arm64'] },
  win: { dir: 'win-unpacked', os: 'win', archs: [] }
}
const target = TARGETS[process.argv.slice(2).filter((a) => a !== '--')[0] ?? '']
if (!target) {
  console.error(`usage: node scripts/pack-verify.mjs <${Object.keys(TARGETS).join('|')}>`)
  process.exit(2)
}

const require = createRequire(import.meta.url)
const problems = []
const check = (ok, msg) => {
  if (!ok) problems.push(msg)
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`)
}
const sortArchs = (s) => s.trim().split(/\s+/).sort().join(' ')

const base = join(root, 'dist', target.dir)
if (!existsSync(base)) {
  console.error(`pack-verify: ${base} does not exist (run the matching pack script first)`)
  process.exit(1)
}

const isMac = target.os === 'mac'
const resources = isMac
  ? join(base, `${PRODUCT}.app`, 'Contents', 'Resources')
  : join(base, 'resources')
const exe = isMac
  ? join(base, `${PRODUCT}.app`, 'Contents', 'MacOS', PRODUCT)
  : join(base, `${PRODUCT}.exe`)
const dist = join(resources, 'app.asar.unpacked', 'node_modules', 'steamworks.js', 'dist')

check(existsSync(exe), `executable exists (${exe.replace(root, '.')})`)
check(existsSync(join(resources, 'app.asar')), 'app.asar exists')

// Steam addon and the Valve library together, on the real filesystem.
const nodes = isMac
  ? target.archs.length === 2
    ? ['steamworksjs.darwin-arm64.node', 'steamworksjs.darwin-x64.node']
    : ['steamworksjs.darwin-arm64.node']
  : ['steamworksjs.win32-x64-msvc.node']
const steamDir = join(dist, isMac ? 'osx' : 'win64')
let present = existsSync(steamDir) ? readdirSync(steamDir) : []
if (!isMac && present.length > 0) {
  // The Windows addon file name is whatever the package ships; accept any .node plus steam_api64.dll.
  nodes.splice(0, nodes.length, ...present.filter((f) => f.endsWith('.node')))
  check(nodes.length >= 1, 'Windows .node present in dist/win64')
}
for (const f of nodes) check(present.includes(f), `unpacked ${isMac ? 'osx' : 'win64'}/${f}`)
const lib = isMac ? 'libsteam_api.dylib' : 'steam_api64.dll'
check(present.includes(lib), `unpacked ${lib} next to the addon`)
if (isMac) {
  const other = ['win64', 'linux64'].filter((d) => existsSync(join(dist, d)))
  check(other.length === 0, `no foreign-platform Steam folders (${other.join(', ') || 'none'})`)
} else {
  const other = ['osx', 'linux64'].filter((d) => existsSync(join(dist, d)))
  check(other.length === 0, `no foreign-platform Steam folders (${other.join(', ') || 'none'})`)
}

// Architectures (macOS).
if (isMac) {
  const lipo = async (file) => {
    const r = await run('lipo', ['-archs', file])
    return r.code === 0 ? sortArchs(r.stdout) : `error: ${r.stderr.trim()}`
  }
  check(
    (await lipo(exe)) === sortArchs(target.archs.join(' ')),
    `main executable archs = ${target.archs.join(' ')}`
  )
  check(
    (await lipo(join(steamDir, 'steamworksjs.darwin-arm64.node'))) === 'arm64',
    'arm64 .node is arm64'
  )
  if (target.archs.length === 2) {
    check(
      (await lipo(join(steamDir, 'steamworksjs.darwin-x64.node'))) === 'x86_64',
      'x64 .node is x86_64'
    )
    check((await lipo(join(steamDir, lib))).includes('x86_64'), `${lib} has an x86_64 slice`)
  }
  check((await lipo(join(steamDir, lib))).includes('arm64'), `${lib} has an arm64 slice`)
}

// Language resources.
if (isMac) {
  const lprojs = readdirSync(resources)
    .filter((f) => f.endsWith('.lproj'))
    .sort()
  check(lprojs.includes('zh_CN.lproj'), 'Resources/zh_CN.lproj present')
  check(lprojs.includes('en.lproj'), 'Resources/en.lproj present')
  check(lprojs.length === 2, `only en and zh_CN lproj folders (${lprojs.join(', ')})`)
} else {
  const locales = existsSync(join(base, 'locales')) ? readdirSync(join(base, 'locales')) : []
  check(locales.includes('zh-CN.pak'), 'locales/zh-CN.pak present')
  check(locales.includes('en-US.pak'), 'locales/en-US.pak present')
  check(locales.length === 2, `only en-US and zh-CN locale packs (${locales.join(', ')})`)
}

// Licence texts (extraResources in electron-builder.yml): SIL OFL fonts, the Fusion Pixel notices, CC BY icons.
const LICENSE_FILES = [
  'fonts/OFL-Jersey.txt',
  'fonts/OFL-Fusion-Pixel.txt',
  'fonts/LICENSES/ark-pixel/OFL.txt',
  'fonts/LICENSES/boutique-bitmap-9x9/OFL.txt',
  'fonts/LICENSES/cubic-11/OFL.txt',
  'fonts/LICENSES/galmuri/LICENSE.txt',
  'fonts/inter/LICENSE',
  'fonts/noto-sans-sc/LICENSE',
  'fonts/jetbrains-mono/LICENSE',
  'fonts/noto-serif-sc/OFL-Noto-Serif-SC.txt',
  'fonts/shippori-mincho/LICENSE',
  'fonts/zen-old-mincho/LICENSE',
  'fonts/danqing/OFL-LXGW-WenKai.txt',
  'fonts/danqing/OFL-Noto-Serif-SC.txt',
  'fonts/noto-serif/LICENSE',
  'fonts/tabletop/OFL-Noto-Serif-SC.txt',
  'fonts/cinzel/LICENSE',
  'fonts/alegreya/LICENSE',
  'fonts/card-album/OFL-Noto-Sans-SC.txt',
  'fonts/alegreya-sans/LICENSE',
  'game-icons/LICENSE.txt',
  'game-icons/LICENSE-upstream.txt',
  'game-icons/AUTHORS.json'
]
const licenses = join(resources, 'licenses')
const NOTICE_PACKAGES = ROOTS
for (const f of LICENSE_FILES)
  check(existsSync(join(licenses, f)), `licenses/${f} ships in resources`)
if (existsSync(join(licenses, 'game-icons', 'AUTHORS.json'))) {
  const authors = JSON.parse(readFileSync(join(licenses, 'game-icons', 'AUTHORS.json'), 'utf8'))
  const names = authors.map((slug) =>
    slug
      .split('-')
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ')
  )
  const credit = readFileSync(join(licenses, 'game-icons', 'LICENSE.txt'), 'utf8')
  check(
    names.every((n) => credit.includes(n)),
    `licenses/game-icons/LICENSE.txt names every author of AUTHORS.json (${names.join(', ')})`
  )
}

// THIRD-PARTY-NOTICES.txt (generated by scripts/gen-third-party-notices.mjs, shipped through extraResources) names
// every bundled library, and the application icon is packaged.
const noticesFile = join(licenses, 'THIRD-PARTY-NOTICES.txt')
check(existsSync(noticesFile), 'licenses/THIRD-PARTY-NOTICES.txt ships in resources')
if (existsSync(noticesFile)) {
  const notices = readFileSync(noticesFile, 'utf8')
  const missing = NOTICE_PACKAGES.filter((n) => !new RegExp(`^${n} \\d`, 'm').test(notices))
  check(
    missing.length === 0,
    `THIRD-PARTY-NOTICES.txt carries a licence block for ${NOTICE_PACKAGES.join(', ')}${missing.length ? ` (missing ${missing.join(', ')})` : ''}`
  )
}
if (isMac) {
  const icns = join(resources, 'icon.icns')
  check(
    existsSync(icns) && readFileSync(icns).subarray(0, 4).toString() === 'icns',
    'Resources/icon.icns is an icns file'
  )
  // icns chunks: 4-byte type, 4-byte length. ic08 is 256 px, ic09 is 512 px, ic10 is 1024 px (PNG-encoded).
  const icnsBuf = existsSync(icns) ? readFileSync(icns) : Buffer.alloc(0)
  const chunkTypes = []
  for (let off = 8; off + 8 <= icnsBuf.length;) {
    chunkTypes.push(icnsBuf.subarray(off, off + 4).toString('latin1'))
    off += Math.max(8, icnsBuf.readUInt32BE(off + 4))
  }
  check(
    chunkTypes.some((t) => ['ic08', 'ic09', 'ic10'].includes(t)),
    `Resources/icon.icns carries a 256 px or larger image (chunks ${chunkTypes.join(' ')})`
  )
  const plist = readFileSync(join(base, `${PRODUCT}.app`, 'Contents', 'Info.plist'), 'utf8')
  check(
    /<key>CFBundleIconFile<\/key>\s*<string>icon(\.icns)?<\/string>/.test(plist),
    'Info.plist names icon.icns'
  )
} else if (existsSync(exe)) {
  const { groups, icons, sizes } = peIconCounts(readFileSync(exe))
  check(groups >= 1 && icons >= 1, `the exe carries an icon (${groups} group, ${icons} images)`)
  check(sizes.includes(256), `the exe icon includes a 256 px image (sizes ${sizes.join(' ')})`)
}

// Things that must never ship.
const everything = (dir, out = []) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isSymbolicLink()) continue
    const p = join(dir, e.name)
    if (e.isDirectory()) everything(p, out)
    else out.push(p)
  }
  return out
}
const names = everything(base)
check(!names.some((f) => /steam_appid\.txt$/.test(f)), 'no steam_appid.txt in the package')
try {
  const asar = require('@electron/asar')
  const list = asar.listPackage(join(resources, 'app.asar'))
  check(!list.some((f) => /electron-updater/.test(f)), 'no electron-updater inside app.asar')
  check(!list.some((f) => /steam_appid\.txt$/.test(f)), 'no steam_appid.txt inside app.asar')
  check(
    list.some((f) => /[\\/]out[\\/]main[\\/]index\.js$/.test(f)),
    'app.asar holds out/main/index.js'
  )
  // The in-app credit line (About page) names every icon author of AUTHORS.json, in both languages.
  const authorsFile = join(licenses, 'game-icons', 'AUTHORS.json')
  if (existsSync(authorsFile)) {
    const bundle = list
      .filter((f) => /[\\/]out[\\/]renderer[\\/].*\.js$/.test(f))
      .map((f) =>
        asar.extractFile(join(resources, 'app.asar'), f.replace(/^[\\/]/, '')).toString('utf8')
      )
      .join('\n')
    const wanted = JSON.parse(readFileSync(authorsFile, 'utf8')).map((slug) =>
      slug
        .split('-')
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(' ')
    )
    check(
      /Icons by [^"]*CC BY 3\.0/.test(bundle) && wanted.every((n) => bundle.includes(n)),
      'the renderer bundle carries the CC BY credit line naming every AUTHORS.json author'
    )
  }
} catch (err) {
  check(false, `could not read app.asar: ${err instanceof Error ? err.message : err}`)
}

// Fuses.
try {
  const { getCurrentFuseWire, FuseV1Options } = require('@electron/fuses')
  const ON = 49 // the wire holds the characters '1' and '0'
  const OFF = 48
  const wire = await getCurrentFuseWire(isMac ? join(base, `${PRODUCT}.app`) : exe)
  const want = (opt, name, state) =>
    check(wire[opt] === state, `fuse ${name} is ${state === ON ? 'on' : 'off'}`)
  want(FuseV1Options.RunAsNode, 'RunAsNode', OFF)
  want(FuseV1Options.EnableNodeOptionsEnvironmentVariable, 'NodeOptionsEnv', OFF)
  want(FuseV1Options.EnableNodeCliInspectArguments, 'NodeCliInspect', OFF)
  want(FuseV1Options.EnableEmbeddedAsarIntegrityValidation, 'AsarIntegrity', ON)
  want(FuseV1Options.OnlyLoadAppFromAsar, 'OnlyLoadAppFromAsar', ON)
} catch (err) {
  check(false, `could not read fuses: ${err instanceof Error ? err.message : err}`)
}

// Packaged selftest from cwd `/` so cwd-relative lookups cannot give false passes.
async function selftest(label, cmd, args) {
  const userData = mkdtempSync(join(tmpdir(), 'iwbam-packverify-'))
  try {
    const res = await run(cmd, args, {
      cwd: '/',
      env: { IWBAM_SELFTEST: '1', IWBAM_USER_DATA: userData },
      timeoutMs: 90000
    })
    const { lines, problems: found } = parseSelftest(res.stdout)
    if (res.code !== 0)
      found.push(
        `exit code ${res.code}${res.timedOut ? ' (timeout)' : ''}\n${res.stderr.slice(-800)}`
      )
    check(
      found.length === 0,
      `packaged selftest ${label}: ${lines.length} lines${found.length ? `\n  ${found.join('\n  ')}` : ''}`
    )
  } finally {
    rmSync(userData, { recursive: true, force: true })
  }
}
if (isMac) {
  if (process.platform !== 'darwin') check(false, 'the macOS selftest needs a Mac host')
  else if (target.archs.length === 1) await selftest('arm64', exe, [])
  else {
    await selftest('native', exe, [])
    const probe = await run('arch', ['-x86_64', '/usr/bin/true']).catch(() => ({ code: 1 }))
    if (probe.code !== 0)
      check(
        false,
        'arch -x86_64 is unavailable (install Rosetta: softwareupdate --install-rosetta)'
      )
    else await selftest('x86_64 (Rosetta)', 'arch', ['-x86_64', exe])
  }
} else if (process.platform === 'win32') {
  await selftest('win32', exe, [])
} else {
  console.log(
    'skip packaged selftest: the Windows build cannot run on this host (docs/release/WINDOWS.md)'
  )
}

if (problems.length > 0) {
  console.error(`pack-verify ${process.argv[2]} FAILED: ${problems.length} problem(s)`)
  process.exit(1)
}
console.log(`pack-verify ${process.argv[2]} ok`)
