import { describe, expect, it } from 'vitest'
import { CrashError, FsError } from './fsPort'
import { MemFs } from './memFs'

const b = (s: string): Uint8Array => new TextEncoder().encode(s)

describe('MemFs durability model', () => {
  it('unsynced data and namespace vanish at crash', async () => {
    const fs = new MemFs()
    await fs.mkdir('/d')
    await fs.writeFile('/d/a', b('hello'))
    expect(await fs.readFile('/d/a')).toEqual(b('hello'))
    fs.crash()
    await expect(fs.readFile('/d/a')).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('fsyncFile without fsyncDir leaves an empty file on posix, a full file on win', async () => {
    const posix = new MemFs()
    await posix.mkdir('/d')
    await posix.writeFile('/d/a', b('x'))
    await posix.fsyncFile('/d/a')
    posix.crash()
    expect(posix.paths()).toEqual([])
    const win = new MemFs({ platform: 'win' })
    await win.mkdir('/d')
    await win.writeFile('/d/a', b('x'))
    win.crash()
    expect(await win.readFile('/d/a')).toEqual(new Uint8Array(0))
    await win.writeFile('/d/a', b('x'))
    await win.fsyncFile('/d/a')
    win.crash()
    expect(await win.readFile('/d/a')).toEqual(b('x'))
  })

  it('rename, unlink and copy become durable at fsyncDir', async () => {
    const fs = new MemFs()
    await fs.mkdir('/d')
    await fs.writeFile('/d/a', b('1'))
    await fs.fsyncFile('/d/a')
    await fs.fsyncDir('/d')
    await fs.rename('/d/a', '/d/b')
    await fs.copyFile('/d/b', '/d/c')
    fs.crash()
    expect(fs.paths()).toEqual(['/d/a'])
    await fs.rename('/d/a', '/d/b')
    await fs.unlink('/d/b')
    await fs.fsyncDir('/d')
    fs.crash()
    expect(fs.paths()).toEqual([])
    await fs.writeFile('/d/a', b('1'))
    await fs.fsyncFile('/d/a')
    await fs.fsyncDir('/d')
    await fs.unlink('/d/a')
    fs.crash()
    expect(fs.paths()).toEqual(['/d/a'])
  })

  it('win namespace operations are immediately durable', async () => {
    const fs = new MemFs({ platform: 'win' })
    await fs.mkdir('C:\\d')
    await fs.writeFile('C:\\d\\a', b('1'))
    await fs.fsyncFile('C:\\d\\a')
    await fs.copyFile('C:\\d\\a', 'C:\\d\\c')
    await fs.rename('C:\\d\\a', 'C:\\d\\b')
    await fs.unlink('C:\\d\\c')
    fs.crash()
    expect(fs.paths()).toEqual(['C:/d/b'])
    await fs.fsyncDir('C:\\d')
  })

  it('crashAfter(n) throws on the (n+1)-th mutating call and crashes', async () => {
    const fs = new MemFs()
    await fs.mkdir('/d')
    fs.crashAfter(1)
    await fs.writeFile('/d/a', b('1'))
    await fs.readFile('/d/a') // reads do not count
    await expect(fs.fsyncFile('/d/a')).rejects.toBeInstanceOf(CrashError)
    await expect(fs.readFile('/d/a')).rejects.toBeInstanceOf(CrashError) // dead until reboot
    await expect(fs.unlink('/d/a')).rejects.toBeInstanceOf(CrashError)
    fs.reboot()
    expect(fs.paths()).toEqual([])
    await fs.writeFile('/d/a', b('2')) // disarmed after the crash
  })

  it('appendFile appends, creates, and is durable only after fsync', async () => {
    const fs = new MemFs()
    await fs.mkdir('/d')
    await fs.appendFile('/d/a', b('he'))
    await fs.appendFile('/d/a', b('llo'))
    expect(await fs.readFile('/d/a')).toEqual(b('hello'))
  })

  it('appendFile creating a file is one crash point and only appendFile faults apply', async () => {
    const fs = new MemFs()
    await fs.mkdir('/d')
    fs.failNext('writeFile', 'EIO')
    await fs.appendFile('/d/a', b('x')) // writeFile fault must not leak into appendFile
    await expect(fs.writeFile('/d/b', b('y'))).rejects.toMatchObject({ code: 'EIO' })
    fs.crashAfter(1)
    await fs.appendFile('/d/c', b('1')) // exactly one crash point, not two
    await expect(fs.appendFile('/d/c', b('2'))).rejects.toBeInstanceOf(CrashError)
  })

  it('tearNext keeps a prefix; failNext throws the code N times', async () => {
    const fs = new MemFs()
    await fs.mkdir('/d')
    fs.tearNext(2)
    await fs.writeFile('/d/a', b('hello'))
    expect(await fs.readFile('/d/a')).toEqual(b('he'))
    await fs.writeFile('/d/a', b('hello'))
    expect(await fs.readFile('/d/a')).toEqual(b('hello'))
    fs.failNext('unlink', 'EPERM', 2)
    await expect(fs.unlink('/d/a')).rejects.toMatchObject({ code: 'EPERM' })
    await expect(fs.unlink('/d/a')).rejects.toBeInstanceOf(FsError)
    await fs.unlink('/d/a')
  })

  it('tearNext does not affect an appendFile that creates a file; ENOENT carries the caller op', async () => {
    const fs = new MemFs()
    await fs.mkdir('/d')
    fs.tearNext(2)
    await fs.appendFile('/d/new', b('hello'))
    expect(await fs.readFile('/d/new')).toEqual(b('hello'))
    await fs.writeFile('/d/w', b('hello'))
    expect(await fs.readFile('/d/w')).toEqual(b('he'))
    await expect(fs.appendFile('/nodir/x', b('a'))).rejects.toThrow(/appendFile/)
  })

  it('a writeFile failing with ENOENT keeps the pending tear for the next write', async () => {
    const fs = new MemFs()
    await fs.mkdir('/d')
    fs.tearNext(2)
    await expect(fs.writeFile('/nodir/x', b('hello'))).rejects.toMatchObject({ code: 'ENOENT' })
    await fs.writeFile('/d/a', b('hello'))
    expect(await fs.readFile('/d/a')).toEqual(b('he'))
  })

  it('stat, readdir, mkdir and missing paths', async () => {
    const fs = new MemFs()
    await fs.mkdir('/a/b/')
    await fs.writeFile('/a/b/f', b('abc'))
    expect(await fs.stat('/a/b/f')).toMatchObject({ size: 3, isFile: true })
    expect(await fs.stat('/a/b')).toMatchObject({ isDirectory: true })
    expect(await fs.readdir('/a')).toEqual(['b'])
    expect(await fs.readdir('/a/b')).toEqual(['f'])
    await expect(fs.stat('/zz')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.readdir('/zz')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.writeFile('/zz/f', b(''))).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.rename('/a/b/f', '/zz/f')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.rename('/none', '/a/x')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.copyFile('/a/b/f', '/zz/f')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.fsyncDir('/zz')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.fsyncFile('/none')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.unlink('/none')).rejects.toMatchObject({ code: 'ENOENT' })
    expect(fs.durableBytes('/a/b/f')).toBeUndefined()
  })
})
