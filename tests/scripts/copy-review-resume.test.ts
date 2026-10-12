// Crash/restart proof for the apply transaction of copy-review.mjs and copy-review-extra.mjs (scripts/lib/copy-txn.mjs).
// The real scripts run as child processes against temp fixtures and a counting mock gateway; COPY_CRASH_AT makes the
// process exit with status 97 at one write boundary. Then the script is started again and must converge on the approved
// text with ZERO new model calls (except the one point where nothing durable exists yet) and without losing the correction.
import { spawn } from 'node:child_process'
import { createServer, type Server } from 'node:http'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const ROOT = resolve(import.meta.dirname, '../..')
const tmp = mkdtempSync(join(tmpdir(), 'copy-resume-'))
let server: Server
let base = ''
let calls = 0

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      calls++
      const m = JSON.parse(body) as { model: string }
      const text = m.model.startsWith('gemini')
        ? '{"zh":"新的文字"}'
        : '{"verdict":"approve","feedback":"ok"}'
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ choices: [{ message: { content: text } }] }))
    })
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const addr = server.address()
  base = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`
})
afterAll(() => {
  server.close()
  rmSync(tmp, { recursive: true, force: true })
})

function run(script: string, env: Record<string, string>, args: string[], crashAt?: string) {
  return new Promise<{ code: number | null; out: string }>((done) => {
    const p = spawn(process.execPath, [resolve(ROOT, 'scripts', script), ...args], {
      env: {
        PATH: process.env.PATH,
        ANTHROPIC_AUTH_TOKEN: 'test-token-not-real',
        COPY_REVIEW_GATEWAY: base,
        ...env,
        ...(crashAt ? { COPY_CRASH_AT: crashAt } : {})
      }
    })
    let out = ''
    p.stdout.on('data', (c) => (out += c))
    p.stderr.on('data', (c) => (out += c))
    p.on('close', (code) => done({ code, out }))
  })
}

type Rec = { items: Record<string, { status: string }> }
const POINTS = ['before-record', 'after-record', 'mid-write', 'after-write'] as const
// before-record: the approval is not durable yet, so that one item is translated again; everywhere else no call is repeated.
const REPEATS_CALLS = new Set(['before-record'])

describe('copy-review.mjs restart after a crash at every write boundary', () => {
  for (const point of POINTS) {
    it(`crash at ${point}`, async () => {
      const dir = join(tmp, `main-${point}`)
      for (const l of ['en', 'zh-CN']) mkdirSync(join(dir, 'locales', l), { recursive: true })
      writeFileSync(join(dir, 'locales/en/t.json'), JSON.stringify({ a: 'Hello' }))
      const zh = join(dir, 'locales/zh-CN/t.json')
      writeFileSync(zh, JSON.stringify({ a: '旧的文字' }))
      const rec = join(dir, 'record.json')
      writeFileSync(
        rec,
        JSON.stringify({
          audit: { t: { audited: 1, selected: 1 } },
          items: { 't:a': { ns: 't', key: 'a', reason: 'x', status: 'pending', attempts: [] } }
        })
      )
      const env = {
        COPY_REVIEW_LOCALES: join(dir, 'locales'),
        COPY_REVIEW_FILE: rec
      }
      const first = await run('copy-review.mjs', env, ['--phase', 'translate'], point)
      expect(first.code, first.out).toBe(97)
      // nothing half-written: the locale is either the old or the approved text, and still valid JSON
      const mid = (JSON.parse(readFileSync(zh, 'utf8')) as { a: string }).a
      expect(['旧的文字', '新的文字']).toContain(mid)
      calls = 0
      const second = await run('copy-review.mjs', env, ['--phase', 'translate'])
      expect(second.code, second.out).toBe(0)
      if (REPEATS_CALLS.has(point)) expect(calls).toBeGreaterThan(0)
      else expect(calls, 'no model call may be repeated').toBe(0)
      expect((JSON.parse(readFileSync(zh, 'utf8')) as { a: string }).a).toBe('新的文字')
      const r = JSON.parse(readFileSync(rec, 'utf8')) as {
        items: Record<
          string,
          { status: string; final: string; apply?: unknown; attempts: unknown[] }
        >
        summary: { pending: number; appliedLive: number }
      }
      expect(r.items['t:a']).toMatchObject({ status: 'changed', final: '新的文字' })
      expect(r.items['t:a'].apply).toBeUndefined()
      expect(r.summary).toMatchObject({ pending: 0, appliedLive: 1 })
      // a third run is a no-op (idempotent)
      calls = 0
      await run('copy-review.mjs', env, ['--phase', 'translate'])
      expect(calls).toBe(0)
      // a temp file left by a crash at mid-write is swept by the restart
      expect(readdirSync(join(dir, 'locales/zh-CN')).filter((f) => f.includes('.tmp-'))).toEqual([])
    })
  }

  it('live text that is neither the old nor the approved text is marked stale and never overwritten', async () => {
    const dir = join(tmp, 'main-stale')
    for (const l of ['en', 'zh-CN']) mkdirSync(join(dir, 'locales', l), { recursive: true })
    writeFileSync(join(dir, 'locales/en/t.json'), JSON.stringify({ a: 'Hello' }))
    const zh = join(dir, 'locales/zh-CN/t.json')
    writeFileSync(zh, JSON.stringify({ a: '别人改过的文字' }))
    const rec = join(dir, 'record.json')
    writeFileSync(
      rec,
      JSON.stringify({
        audit: { t: { audited: 1, selected: 1 } },
        items: {
          't:a': {
            ns: 't',
            key: 'a',
            status: 'approved',
            old: '旧的文字',
            apply: { from: '旧的文字', to: '新的文字' },
            attempts: [{ candidate: '新的文字', verdict: 'approved' }]
          }
        }
      })
    )
    calls = 0
    const r = await run(
      'copy-review.mjs',
      { COPY_REVIEW_LOCALES: join(dir, 'locales'), COPY_REVIEW_FILE: rec },
      ['--phase', 'translate']
    )
    expect(r.code, r.out).toBe(0)
    expect(calls).toBe(0)
    expect((JSON.parse(readFileSync(zh, 'utf8')) as { a: string }).a).toBe('别人改过的文字')
    expect((JSON.parse(readFileSync(rec, 'utf8')) as Rec).items['t:a'].status).toBe('stale')
  })

  it('a legacy record saved as changed before the locale write is re-applied, not skipped', async () => {
    const dir = join(tmp, 'main-legacy')
    for (const l of ['en', 'zh-CN']) mkdirSync(join(dir, 'locales', l), { recursive: true })
    writeFileSync(join(dir, 'locales/en/t.json'), JSON.stringify({ a: 'Hello' }))
    const zh = join(dir, 'locales/zh-CN/t.json')
    writeFileSync(zh, JSON.stringify({ a: '旧的文字' }))
    const rec = join(dir, 'record.json')
    writeFileSync(
      rec,
      JSON.stringify({
        audit: { t: { audited: 1, selected: 1 } },
        items: {
          't:a': {
            ns: 't',
            key: 'a',
            status: 'changed',
            old: '旧的文字',
            final: '新的文字',
            attempts: [{ candidate: '新的文字', verdict: 'approved' }]
          }
        }
      })
    )
    calls = 0
    const r = await run(
      'copy-review.mjs',
      { COPY_REVIEW_LOCALES: join(dir, 'locales'), COPY_REVIEW_FILE: rec },
      ['--phase', 'translate']
    )
    expect(r.code, r.out).toBe(0)
    expect(calls).toBe(0)
    expect((JSON.parse(readFileSync(zh, 'utf8')) as { a: string }).a).toBe('新的文字')
  })
})

describe('copy-review-extra.mjs restart after a crash at every write boundary', () => {
  for (const point of POINTS) {
    it(`crash at ${point}`, async () => {
      const root = join(tmp, `extra-${point}`)
      mkdirSync(join(root, 'src'), { recursive: true })
      const src = join(root, 'src/x.ts')
      const text = (zh: string) => `const A = ['Hello', '${zh}']\nconst B = 1\n`
      writeFileSync(src, text('旧的文字'))
      const rec = join(root, 'record.json')
      writeFileSync(
        rec,
        JSON.stringify({
          items: {
            'src/x.ts:1:0': {
              file: 'src/x.ts',
              line: 1,
              quote: "'",
              en: 'Hello',
              context: "const A = ['Hello', '旧的文字']",
              old: '旧的文字',
              reason: 'x',
              audited: true,
              status: 'pending',
              attempts: []
            }
          }
        })
      )
      const env = {
        COPY_REVIEW_ROOT: root,
        COPY_REVIEW_EXTRA_FILE: rec,
        COPY_REVIEW_FILE: join(root, 'unused.json')
      }
      const first = await run('copy-review-extra.mjs', env, ['--phase', 'translate'], point)
      expect(first.code, first.out).toBe(97)
      const mid = readFileSync(src, 'utf8')
      expect([text('旧的文字'), text('新的文字')]).toContain(mid) // never half-written
      calls = 0
      const second = await run('copy-review-extra.mjs', env, ['--phase', 'translate'])
      expect(second.code, second.out).toBe(0)
      if (REPEATS_CALLS.has(point)) expect(calls).toBeGreaterThan(0)
      else expect(calls, 'no model call may be repeated').toBe(0)
      expect(readFileSync(src, 'utf8')).toBe(text('新的文字'))
      const r = JSON.parse(readFileSync(rec, 'utf8')) as {
        items: Record<string, { status: string; final: string; apply?: unknown }>
      }
      expect(r.items['src/x.ts:1:0']).toMatchObject({ status: 'changed', final: '新的文字' })
      expect(r.items['src/x.ts:1:0'].apply).toBeUndefined()
    })
  }

  it('a source line changed by someone else is marked stale, not overwritten', async () => {
    const root = join(tmp, 'extra-stale')
    mkdirSync(join(root, 'src'), { recursive: true })
    const src = join(root, 'src/x.ts')
    writeFileSync(src, "const A = ['Hello', '别人改过']\n")
    const rec = join(root, 'record.json')
    writeFileSync(
      rec,
      JSON.stringify({
        items: {
          'src/x.ts:1:0': {
            file: 'src/x.ts',
            line: 1,
            quote: "'",
            en: 'Hello',
            context: '',
            old: '旧的文字',
            status: 'approved',
            apply: { from: '旧的文字', to: '新的文字' },
            attempts: [{ candidate: '新的文字', verdict: 'approved' }]
          }
        }
      })
    )
    calls = 0
    const r = await run(
      'copy-review-extra.mjs',
      {
        COPY_REVIEW_ROOT: root,
        COPY_REVIEW_EXTRA_FILE: rec,
        COPY_REVIEW_FILE: join(root, 'u.json')
      },
      ['--phase', 'translate']
    )
    expect(r.code, r.out).toBe(0)
    expect(calls).toBe(0)
    expect(readFileSync(src, 'utf8')).toContain('别人改过')
    expect((JSON.parse(readFileSync(rec, 'utf8')) as Rec).items['src/x.ts:1:0'].status).toBe(
      'stale'
    )
  })
})

describe('honest audit counts', () => {
  it('a post-review correction never changes audited / selected / notSelected', async () => {
    const dir = join(tmp, 'report')
    mkdirSync(dir, { recursive: true })
    const rec = join(dir, 'record.json')
    writeFileSync(
      rec,
      JSON.stringify({
        audit: { t: { audited: 10, selected: 2 } },
        items: {
          't:a': { ns: 't', key: 'a', origin: 'audit', status: 'changed', attempts: [] },
          't:b': { ns: 't', key: 'b', status: 'unchanged', attempts: [] },
          't:c': {
            ns: 't',
            key: 'c',
            origin: 'post-review-correction',
            status: 'changed',
            attempts: []
          }
        }
      })
    )
    const r = await run(
      'copy-review.mjs',
      { COPY_REVIEW_LOCALES: join(dir, 'l'), COPY_REVIEW_FILE: rec },
      ['--phase', 'report']
    )
    expect(r.code, r.out).toBe(0)
    expect((JSON.parse(readFileSync(rec, 'utf8')) as { summary: object }).summary).toMatchObject({
      audited: 10,
      selected: 2,
      notSelected: 8,
      changed: 1,
      unchangedAfterAudit: 1,
      correctionsOutsideAudit: 1,
      appliedLive: 2
    })
  })
})

describe('copy-recheck.mjs --fix follows the same reconcile rule and writes atomically', () => {
  function fixture(name: string, live: string) {
    const dir = join(tmp, name)
    for (const l of ['en', 'zh-CN']) mkdirSync(join(dir, 'locales', l), { recursive: true })
    writeFileSync(join(dir, 'locales/en/t.json'), JSON.stringify({ a: 'Hello' }))
    const zh = join(dir, 'locales/zh-CN/t.json')
    writeFileSync(zh, JSON.stringify({ a: live }))
    const rec = join(dir, 'record.json')
    const recText = JSON.stringify({
      audit: { t: { audited: 1, selected: 1 } },
      items: {
        't:a': {
          ns: 't',
          key: 'a',
          status: 'changed',
          old: '旧的文字',
          final: '现在文字',
          attempts: [{ candidate: '现在文字', verdict: 'approved' }]
        }
      }
    })
    writeFileSync(rec, recText)
    const rck = join(dir, 'recheck.json')
    writeFileSync(
      rck,
      JSON.stringify({
        items: {
          't:a': {
            id: 't:a',
            en: 'Hello',
            context: 'c',
            current: '现在文字',
            verdict: 'reject',
            feedback: 'bad'
          }
        }
      })
    )
    const env = {
      COPY_REVIEW_LOCALES: join(dir, 'locales'),
      COPY_REVIEW_FILE: rec,
      COPY_RECHECK_FILE: rck,
      COPY_REVIEW_EXTRA_FILE: join(dir, 'unused.json')
    }
    return { dir, zh, rec, recText, env }
  }
  const zhOf = (f: string) => (JSON.parse(readFileSync(f, 'utf8')) as { a: string }).a

  it('live text edited by a human is marked stale, not overwritten, exit non-zero', async () => {
    const f = fixture('recheck-stale', '人工修改')
    const r = await run('copy-recheck.mjs', f.env, ['--fix', 't:a'])
    expect(r.code, r.out).not.toBe(0)
    expect(r.out).toContain('STALE')
    expect(zhOf(f.zh)).toBe('人工修改')
    expect((JSON.parse(readFileSync(f.rec, 'utf8')) as Rec).items['t:a'].status).toBe('stale')
  })

  it('live text already equal to the candidate just finishes the record', async () => {
    const f = fixture('recheck-done', '新的文字')
    const r = await run('copy-recheck.mjs', f.env, ['--fix', 't:a'])
    expect(r.code, r.out).toBe(0)
    expect(zhOf(f.zh)).toBe('新的文字')
    expect(
      (JSON.parse(readFileSync(f.rec, 'utf8')) as { items: Record<string, object> }).items['t:a']
    ).toMatchObject({ status: 'changed', final: '新的文字' })
  })

  it('live text equal to the checked text is replaced', async () => {
    const f = fixture('recheck-apply', '现在文字')
    const r = await run('copy-recheck.mjs', f.env, ['--fix', 't:a'])
    expect(r.code, r.out).toBe(0)
    expect(zhOf(f.zh)).toBe('新的文字')
  })

  it('a kill between the record temp write and the rename leaves the old record intact', async () => {
    const f = fixture('recheck-kill', '现在文字')
    const r = await run('copy-recheck.mjs', f.env, ['--fix', 't:a'], 'mid-record')
    expect(r.code, r.out).toBe(97)
    expect(readFileSync(f.rec, 'utf8')).toBe(f.recText)
    expect(zhOf(f.zh)).toBe('现在文字')
  })
})
