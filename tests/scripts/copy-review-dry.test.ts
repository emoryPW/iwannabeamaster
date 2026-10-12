// copy-review --dry must not write locale files or the review record. Runs the real scripts against temp fixtures
// and a mocked local gateway, so no network audit and no real token is involved.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const ROOT = resolve(import.meta.dirname, '../..')
const tmp = mkdtempSync(join(tmpdir(), 'copy-review-'))
let server: Server
let base = ''

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      const m = JSON.parse(body) as { model: string; messages: { content: string }[] }
      const user = m.messages.at(-1)?.content ?? ''
      const text = m.model.startsWith('gemini')
        ? '{"zh":"新的文字"}'
        : user.includes('Audit EVERY row')
          ? '{"improve":[{"key":"a","reason":"test"}]}'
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

function fixture(name: string) {
  const dir = join(tmp, name)
  for (const l of ['en', 'zh-CN']) mkdirSync(join(dir, 'locales', l), { recursive: true })
  writeFileSync(join(dir, 'locales/en/t.json'), JSON.stringify({ a: 'Hello' }))
  writeFileSync(join(dir, 'locales/zh-CN/t.json'), JSON.stringify({ a: '旧的文字' }))
  return dir
}
type Rec = { items: Record<string, { attempts: { checkedAt?: string }[] }> }
const readRec = (dir: string) => JSON.parse(readFileSync(join(dir, 'record.json'), 'utf8')) as Rec
const digest = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex')
function run(dir: string, args: string[]) {
  return new Promise<{ code: number | null; out: string }>((done) => {
    const p = spawn(process.execPath, [resolve(ROOT, 'scripts/copy-review.mjs'), ...args], {
      env: {
        PATH: process.env.PATH,
        ANTHROPIC_AUTH_TOKEN: 'test-token-not-real',
        COPY_REVIEW_GATEWAY: base,
        COPY_REVIEW_LOCALES: join(dir, 'locales'),
        COPY_REVIEW_FILE: join(dir, 'record.json')
      }
    })
    let out = ''
    p.stdout.on('data', (c) => (out += c))
    p.stderr.on('data', (c) => (out += c))
    p.on('close', (code) => done({ code, out }))
  })
}

describe('copy-review --dry', () => {
  it('writes neither the locale file nor the record', async () => {
    const dir = fixture('dry')
    const zh = join(dir, 'locales/zh-CN/t.json')
    const before = digest(zh)
    const r = await run(dir, ['--dry'])
    expect(r.code, r.out).toBe(0)
    expect(digest(zh)).toBe(before)
    expect(() => readFileSync(join(dir, 'record.json'))).toThrow()
  })
  it('a real run writes both, with a live, labelled source hash', async () => {
    const dir = fixture('real')
    const r = await run(dir, [])
    expect(r.code, r.out).toBe(0)
    expect(
      (JSON.parse(readFileSync(join(dir, 'locales/zh-CN/t.json'), 'utf8')) as { a: string }).a
    ).toBe('新的文字')
    const rec = readRec(dir)
    expect(rec.items['t:a']).toMatchObject({
      status: 'changed',
      final: '新的文字',
      old: '旧的文字',
      hashProvenance: 'live'
    })
    expect(rec.items['t:a'].attempts[0].checkedAt).toBeTruthy()
  })
  it('resume after a crash between record and locale write re-applies instead of re-translating', async () => {
    const dir = fixture('resume')
    // simulate: locale already holds the approved candidate, record still says pending
    writeFileSync(join(dir, 'locales/zh-CN/t.json'), JSON.stringify({ a: '新的文字' }))
    writeFileSync(
      join(dir, 'record.json'),
      JSON.stringify({
        audit: { t: { audited: 1, selected: 1 } },
        items: {
          't:a': {
            ns: 't',
            key: 'a',
            reason: 'x',
            status: 'pending',
            old: '旧的文字',
            attempts: [{ candidate: '新的文字', verdict: 'approved' }]
          }
        }
      })
    )
    const r = await run(dir, ['--phase', 'translate'])
    expect(r.code, r.out).toBe(0)
    const rec = readRec(dir)
    expect(rec.items['t:a']).toMatchObject({
      status: 'changed',
      final: '新的文字',
      old: '旧的文字'
    })
    expect(rec.items['t:a'].attempts).toHaveLength(1)
  })
})
