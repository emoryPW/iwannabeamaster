import { describe, expect, it } from 'vitest'
import { createLogger } from './logger'
import { FsError } from './fsPort'
import { MemFs } from './memFs'

const dec = (b: Uint8Array): string => new TextDecoder().decode(b)

describe('createLogger', () => {
  it('writes timestamped lines with data, errors and circular objects', async () => {
    const fs = new MemFs()
    const log = createLogger({ fs, dir: '/logs', now: () => 0 })
    log.debug('d')
    log.info('i', { a: 1 })
    log.warn('w', new Error('boom'))
    const c: Record<string, unknown> = {}
    c.self = c
    log.error('e', { c, big: 10n })
    await log.flush()
    const text = dec(await fs.readFile('/logs/app.log'))
    const lines = text.trim().split('\n')
    expect(lines).toHaveLength(4)
    expect(lines[0]).toBe('1970-01-01T00:00:00.000Z DEBUG d')
    expect(lines[1]).toContain('INFO i {"a":1}')
    expect(lines[2]).toContain('"message":"boom"')
    expect(lines[3]).toContain('[Circular]')
    expect(lines[3]).toContain('"big":"10"')
  })

  it('rotates across 3 files and keeps each near 1 MB', async () => {
    const fs = new MemFs()
    const log = createLogger({ fs, dir: '/logs', now: () => 0, maxBytes: 200, files: 3 })
    for (let i = 0; i < 40; i++) log.info(`message number ${i}`)
    await log.flush()
    const names = await fs.readdir('/logs')
    expect(names).toEqual(['app.log', 'app.log.1', 'app.log.2'])
    for (const n of names) expect((await fs.readFile(`/logs/${n}`)).length).toBeLessThanOrEqual(200)
    expect(dec(await fs.readFile('/logs/app.log'))).toContain('message number 39')
  })

  it('continues an existing file and truncates huge messages', async () => {
    const fs = new MemFs()
    await fs.mkdir('/logs')
    fs.seed('/logs/app.log', new TextEncoder().encode('previous\n'))
    const log = createLogger({ fs, dir: '/logs', now: () => 0 })
    log.info('x'.repeat(20000))
    await log.flush()
    const text = dec(await fs.readFile('/logs/app.log'))
    expect(text.startsWith('previous\n')).toBe(true)
    expect(text.length).toBeLessThan(9000)
  })

  it('never throws when the file system fails or data cannot be serialized', async () => {
    const fs = new MemFs()
    fs.failNext('writeFile', 'EIO', 1)
    const log = createLogger({ fs, dir: '/logs', now: () => 0 })
    const bad = {
      toJSON: (): never => {
        throw new Error('no')
      }
    }
    expect(() => {
      log.info('a', bad)
      log.error('b')
    }).not.toThrow()
    await log.flush()
    log.info('after')
    await log.flush()
    expect(dec(await fs.readFile('/logs/app.log'))).toContain('after')
  })

  it('swallows a failing now()', async () => {
    const fs = new MemFs()
    const log = createLogger({
      fs,
      dir: '/logs',
      now: () => {
        throw new Error('clock')
      }
    })
    expect(() => log.info('x')).not.toThrow()
    await log.flush()
  })

  it('appends only new bytes and never rewrites the file', async () => {
    const fs = new MemFs()
    let writes = 0
    const w = fs.writeFile.bind(fs)
    fs.writeFile = (p, b): Promise<void> => (writes++, w(p, b))
    const log = createLogger({ fs, dir: '/logs', now: () => 0 })
    for (let i = 0; i < 50; i++) {
      log.info(`m${i}`)
      await log.flush()
    }
    expect(writes).toBeLessThanOrEqual(1)
    expect(
      dec(await fs.readFile('/logs/app.log'))
        .trim()
        .split('\n')
    ).toHaveLength(50)
  })

  it('caps huge data so every file stays within maxBytes', async () => {
    const fs = new MemFs()
    const log = createLogger({ fs, dir: '/logs', now: () => 0 })
    for (let i = 0; i < 300; i++) log.info('big', { blob: 'a'.repeat(100_000) })
    await log.flush()
    const names = await fs.readdir('/logs')
    expect(names.length).toBeLessThanOrEqual(3)
    for (const n of names) {
      expect((await fs.readFile(`/logs/${n}`)).length).toBeLessThanOrEqual(1024 * 1024)
    }
    expect(dec(await fs.readFile('/logs/app.log'))).toContain('[truncated]')
  })

  it('does not overwrite an unreadable existing log', async () => {
    const fs = new MemFs()
    await fs.mkdir('/logs')
    fs.seed('/logs/app.log', new TextEncoder().encode('precious\n'))
    fs.failNext('stat', 'EACCES', 1)
    const log = createLogger({ fs, dir: '/logs', now: () => 0 })
    log.info('lost')
    await log.flush()
    log.info('kept')
    await log.flush()
    const text = dec(await fs.readFile('/logs/app.log'))
    expect(text.startsWith('precious\n')).toBe(true)
    expect(text).toContain('kept')
    expect(text).not.toContain('lost')
  })

  it('keeps the real size when rotation fails, retries on the next drain, then truncates past 2x', async () => {
    const fs = new MemFs()
    const log = createLogger({ fs, dir: '/logs', now: () => 0, maxBytes: 200, files: 3 })
    for (let i = 0; i < 6; i++) log.info(`message number ${i}`)
    await log.flush()
    fs.failNext('rename', 'EPERM', 1000)
    for (let i = 6; i < 12; i++) log.info(`message number ${i}`)
    await log.flush()
    // rotation failed: nothing was dropped, the file kept growing beyond the limit
    expect((await fs.readFile('/logs/app.log')).length).toBeGreaterThan(200)
    expect(dec(await fs.readFile('/logs/app.log'))).toContain('message number 11')
    // rename recovers: the next drain rotates
    fs.failNext('rename', 'EPERM', 0)
    log.info('after recovery')
    await log.flush()
    expect(await fs.readdir('/logs')).toContain('app.log.1')
    expect((await fs.readFile('/logs/app.log')).length).toBeLessThanOrEqual(200)
  })

  it('truncates the active log with a notice when rotation keeps failing past twice the limit', async () => {
    const fs = new MemFs()
    const log = createLogger({ fs, dir: '/logs', now: () => 0, maxBytes: 100, files: 3 })
    fs.seed('/logs/app.log', new Uint8Array(500).fill(65))
    fs.failNext('rename', 'EBUSY', 1000)
    log.info('hello')
    await log.flush()
    const text = dec(await fs.readFile('/logs/app.log'))
    expect(text.length).toBeLessThan(300)
    expect(text).toContain('log rotation failed')
    expect(text).toContain('INFO hello')
  })

  it('keeps backups when only the active file cannot be renamed', async () => {
    class LockedActive extends MemFs {
      override rename(from: string, to: string): Promise<void> {
        if (from === '/logs/app.log') return Promise.reject(new FsError('EPERM', 'rename', from))
        return super.rename(from, to)
      }
    }
    const fs = new LockedActive()
    fs.seed('/logs/app.log', new Uint8Array(150).fill(65))
    fs.seed('/logs/app.log.1', new Uint8Array(10).fill(66))
    fs.seed('/logs/app.log.2', new Uint8Array(10).fill(67))
    const log = createLogger({ fs, dir: '/logs', now: () => 0, maxBytes: 100, files: 3 })
    for (let i = 0; i < 3; i++) {
      log.info('hello')
      await log.flush()
    }
    expect(dec(await fs.readFile('/logs/app.log.1'))).toBe('B'.repeat(10))
    expect(dec(await fs.readFile('/logs/app.log.2'))).toBe('C'.repeat(10))
  })

  it('a failing final rename keeps the shifted backups across repeated drains', async () => {
    class LockedTmp extends MemFs {
      override rename(from: string, to: string): Promise<void> {
        if (from === '/logs/app.log.rotating')
          return Promise.reject(new FsError('EBUSY', 'rename', from))
        return super.rename(from, to)
      }
    }
    const fs = new LockedTmp()
    fs.seed('/logs/app.log', new Uint8Array(150).fill(65))
    fs.seed('/logs/app.log.1', new Uint8Array(10).fill(66))
    fs.seed('/logs/app.log.2', new Uint8Array(10).fill(67))
    const log = createLogger({ fs, dir: '/logs', now: () => 0, maxBytes: 100, files: 3 })
    for (let i = 0; i < 4; i++) {
      log.info('hello')
      await log.flush()
    }
    expect(dec(await fs.readFile('/logs/app.log.1'))).toBe('B'.repeat(10))
    expect(dec(await fs.readFile('/logs/app.log.2'))).toBe('C'.repeat(10))
    // at most the oldest generation (what a successful rotation deletes) is lost
  })

  it('aborts the rotation before any shift when the oldest backup cannot be parked', async () => {
    class LockedOldest extends MemFs {
      override rename(from: string, to: string): Promise<void> {
        if (from === '/logs/app.log.2' || from === '/logs/app.log.rotating')
          return Promise.reject(new FsError('EBUSY', 'rename', from))
        return super.rename(from, to)
      }
    }
    const fs = new LockedOldest()
    fs.seed('/logs/app.log', new Uint8Array(150).fill(65))
    fs.seed('/logs/app.log.1', new Uint8Array(10).fill(66))
    fs.seed('/logs/app.log.2', new Uint8Array(10).fill(67))
    const log = createLogger({ fs, dir: '/logs', now: () => 0, maxBytes: 100, files: 3 })
    log.info('hello')
    await log.flush()
    expect(dec(await fs.readFile('/logs/app.log.1'))).toBe('B'.repeat(10))
    expect(dec(await fs.readFile('/logs/app.log.2'))).toBe('C'.repeat(10))
  })

  it('a failing mid-chain rename restores shifted slots across repeated drains', async () => {
    class LockedOne extends MemFs {
      override rename(from: string, to: string): Promise<void> {
        if (from === '/logs/app.log.1') return Promise.reject(new FsError('EBUSY', 'rename', from))
        return super.rename(from, to)
      }
    }
    const fs = new LockedOne()
    fs.seed('/logs/app.log', new Uint8Array(150).fill(65))
    fs.seed('/logs/app.log.1', new Uint8Array(10).fill(66))
    fs.seed('/logs/app.log.2', new Uint8Array(10).fill(67))
    const log = createLogger({ fs, dir: '/logs', now: () => 0, maxBytes: 100, files: 4 })
    for (let i = 0; i < 4; i++) {
      log.info('hello')
      await log.flush()
    }
    expect(dec(await fs.readFile('/logs/app.log.1'))).toBe('B'.repeat(10))
    expect(dec(await fs.readFile('/logs/app.log.2'))).toBe('C'.repeat(10))
  })

  it('with files=1 and a failing unlink the log is not reported rotated', async () => {
    const fs = new MemFs()
    const log = createLogger({ fs, dir: '/logs', now: () => 0, maxBytes: 100, files: 1 })
    fs.seed('/logs/app.log', new Uint8Array(500).fill(65))
    fs.failNext('unlink', 'EPERM', 1000)
    log.info('hello')
    await log.flush()
    const text = dec(await fs.readFile('/logs/app.log'))
    expect(text.length).toBeLessThan(300)
    expect(text).toContain('log rotation failed')
  })
})
