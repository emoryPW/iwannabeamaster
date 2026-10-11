// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createElement } from 'react'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { aliasPaths } from '../scripts/lib/aliases.mjs'
import { gateFor } from '../scripts/lib/gates.mjs'
import { parseSelftest } from '../scripts/lib/selftest-parse.mjs'
import { App } from '@renderer/App'
import { CoreProvider } from '@renderer/app/providers'
import { createTestCore } from '@renderer/data/testing'
import { runSelfTest } from '@main/selftest'
import { getAppVersion, getEdition, getSteamAppId, isRelease } from '@shared/buildInfo'

const root = resolve(import.meta.dirname, '..')
const read = (p: string): string => readFileSync(resolve(root, p), 'utf8')
const json = (p: string): Record<string, unknown> => JSON.parse(read(p)) as Record<string, unknown>

const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'"

describe('aliases', () => {
  for (const config of ['core', 'node', 'web', 'test']) {
    it(`tsconfig.${config}.json paths mirror scripts/lib/aliases.mjs`, () => {
      const options = json(`tsconfig.${config}.json`).compilerOptions as {
        paths: Record<string, string[]>
      }
      const expected = Object.fromEntries(
        Object.entries(aliasPaths).map(([name, dir]) => [`${name}/*`, [`./${dir}/*`]])
      )
      expect(options.paths).toEqual(expected)
    })
  }
})

describe('package.json', () => {
  const pkg = json('package.json') as { scripts: Record<string, string>; type?: string }
  it('has no type field (a module package breaks the sandboxed preload)', () => {
    expect('type' in pkg).toBe(false)
  })
  it('has no inline VAR=value in scripts', () => {
    for (const [name, cmd] of Object.entries(pkg.scripts)) {
      expect(cmd, name).not.toMatch(/(^|&&|\|\||;|\|)\s*[A-Za-z_][A-Za-z0-9_]*=/)
    }
  })
  it('names only script files that exist', () => {
    const files = Object.values(pkg.scripts).flatMap(
      (cmd) => cmd.match(/scripts\/[\w./-]+\.mjs/g) ?? []
    )
    expect(files.length).toBeGreaterThan(10)
    for (const f of files) expect(existsSync(resolve(root, f)), f).toBe(true)
  })
})

describe('renderer html', () => {
  it('carries the PLAN 4.6 policy as a meta tag', () => {
    const html = read('src/renderer/index.html')
    expect(html).toMatch(/<meta\s+http-equiv="Content-Security-Policy"/)
    expect(html).toContain(`content="${CSP}"`)
  })
})

describe('environment', () => {
  it('runs in UTC by default and honors an explicit TZ', () => {
    const tz = process.env.TZ
    expect(tz).toBeDefined()
    const expected: Record<string, number> = { UTC: 0, 'Asia/Kolkata': -330 }
    if (tz && tz in expected) expect(new Date().getTimezoneOffset()).toBe(expected[tz])
  })
  it('exposes the build constants', () => {
    expect(getEdition()).toBe('full')
    expect(isRelease()).toBe(false)
    expect(getSteamAppId()).toBe(480)
    expect(getAppVersion()).toBe(json('package.json').version)
  })
})

describe('tooling', () => {
  it('gateFor picks the longest prefix', () => {
    expect(gateFor('src/core/time')).toEqual({ lines: 90, branches: 85 })
    expect(gateFor('src/main/steam/x.ts')).toEqual({ lines: 80 })
    expect(gateFor('src/renderer/src')).toEqual({ lines: 60 })
    expect(gateFor('tests')).toBeUndefined()
    expect(gateFor('src/coreish')).toBeUndefined()
  })
  it('selftest parser enforces the schema', () => {
    const ok = [
      'SELFTEST {"name":"versions","ok":true}',
      'SELFTEST {"name":"fsync","ok":true}',
      'SELFTEST {"name":"steamworks.js:load","ok":true}',
      'SELFTEST {"name":"steamworks.js:init","ok":true,"initialized":false,"graceful":true}',
      'SELFTEST {"name":"done","ok":true}'
    ]
    expect(parseSelftest(ok.join('\n')).problems).toEqual([])
    expect(parseSelftest(ok.slice(0, 4).join('\n')).problems.length).toBeGreaterThan(0)
    const bad = ok.map((l) => l.replace('"graceful":true', '"graceful":false'))
    expect(parseSelftest(bad.join('\n')).problems.length).toBeGreaterThan(0)
  })
})

describe('minimal app', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })
  it('renders the heading and marks the document ready', async () => {
    // The node project has no renderer setup file: jsdom lacks matchMedia, which the header's flame reads.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined
    }))
    const core = createTestCore()
    render(createElement(CoreProvider, { transport: core.transport }, createElement(App)))
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('I Wanna Be A Master')
    await waitFor(() => expect(document.documentElement.dataset.ready).toBe('1'))
  })
  it('selftest emits a valid SELFTEST stream', async () => {
    const lines: string[] = []
    const code = await runSelfTest((l) => lines.push(l))
    const { problems } = parseSelftest(lines.join('\n'))
    expect(problems).toEqual([])
    expect(code).toBe(0)
    // The in-process selftest runs all 18 scenarios (about 5 s alone); under a full parallel run the 5 s default is too tight.
  }, 30_000)
})
