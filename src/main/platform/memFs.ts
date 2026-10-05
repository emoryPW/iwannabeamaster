import { CrashError, FsError, type FsOp, type FsPort, type FsStat } from './fsPort'

interface Inode {
  vol: Uint8Array
  dur: Uint8Array | null
  mtimeMs: number
}

const MUTATING: ReadonlySet<FsOp> = new Set<FsOp>([
  'writeFile',
  'appendFile',
  'fsyncFile',
  'rename',
  'fsyncDir',
  'unlink',
  'copyFile',
  'mkdir'
])

function norm(p: string): string {
  return p.replaceAll('\\', '/').replace(/\/+$/, '')
}

function parentOf(p: string): string {
  const i = p.lastIndexOf('/')
  return i <= 0 ? '' : p.slice(0, i)
}

function nameOf(p: string): string {
  return p.slice(p.lastIndexOf('/') + 1)
}

/**
 * In-memory FsPort with a two-layer durability model. Each inode has a volatile layer (what reads see) and a
 * durable layer; the namespace (path to inode) has the same two layers. `writeFile` changes the volatile data,
 * `fsyncFile` copies it to the durable layer, `rename`/`unlink`/file creation change the volatile namespace and
 * become durable at `fsyncDir` of the parent (immediately on `platform: 'win'`). `crash()` drops every volatile layer.
 */
export class MemFs implements FsPort {
  readonly platform: 'posix' | 'win'
  private volNs = new Map<string, Inode>()
  private durNs = new Map<string, Inode>()
  private readonly dirs = new Set<string>([''])
  private nowMs = 0
  private crashCountdown: number | null = null
  private dead = false
  private tear: number | null = null
  private readonly failures = new Map<FsOp, { code: string; times: number }>()

  constructor(opts: { platform?: 'posix' | 'win' } = {}) {
    this.platform = opts.platform ?? 'posix'
  }

  /** Makes the (n+1)-th following mutating call throw CrashError and then crash. */
  crashAfter(n: number): void {
    this.crashCountdown = n
  }

  /** Persists only the first `bytes` bytes of the next writeFile (silently). */
  tearNext(bytes: number): void {
    this.tear = bytes
  }

  /** The next `times` calls of `op` throw an FsError with `code`. */
  failNext(op: FsOp, code: 'EPERM' | 'ENOSPC' | 'EIO' | 'EBUSY' | 'EACCES', times = 1): void {
    this.failures.set(op, { code, times })
  }

  /** After a simulated kill every operation throws CrashError until this is called (the process restarted). */
  reboot(): void {
    this.dead = false
  }

  /** Drops everything volatile: the namespace returns to its durable state, data to its durable bytes. */
  crash(): void {
    this.crashCountdown = null
    this.volNs = new Map(this.durNs)
    const seen = new Set<Inode>()
    for (const ino of this.volNs.values()) {
      if (seen.has(ino)) continue
      seen.add(ino)
      ino.vol = ino.dur ?? new Uint8Array(0)
    }
  }

  /** All volatile file paths, sorted (test helper). */
  paths(): string[] {
    return [...this.volNs.keys()].sort()
  }

  /** Durable bytes of a file as a crash would leave it, or undefined if the path would not exist. */
  durableBytes(path: string): Uint8Array | undefined {
    const ino = this.durNs.get(norm(path))
    return ino ? (ino.dur ?? new Uint8Array(0)) : undefined
  }

  /** Test helper: puts a file in both layers. */
  seed(path: string, bytes: Uint8Array): void {
    const p = norm(path)
    this.addDirs(parentOf(p))
    const ino: Inode = { vol: bytes.slice(), dur: bytes.slice(), mtimeMs: this.nowMs }
    this.volNs.set(p, ino)
    this.durNs.set(p, ino)
  }

  private addDirs(dir: string): void {
    for (let d = dir; d !== '' && !this.dirs.has(d); d = parentOf(d)) this.dirs.add(d)
  }

  private wrap<T>(fn: () => T): Promise<T> {
    try {
      return Promise.resolve(fn())
    } catch (e) {
      return Promise.reject(e instanceof Error ? e : new Error(String(e)))
    }
  }

  private begin(op: FsOp, path: string): void {
    if (this.dead) throw new CrashError()
    if (MUTATING.has(op) && this.crashCountdown !== null) {
      if (this.crashCountdown === 0) {
        this.crash()
        this.dead = true
        throw new CrashError()
      }
      this.crashCountdown -= 1
    }
    const f = this.failures.get(op)
    if (f && f.times > 0) {
      f.times -= 1
      throw new FsError(f.code, op, path)
    }
  }

  private commitNs(path: string): void {
    const ino = this.volNs.get(path)
    if (ino) this.durNs.set(path, ino)
    else this.durNs.delete(path)
  }

  private touch(ino: Inode): void {
    this.nowMs += 1
    ino.mtimeMs = this.nowMs
  }

  private file(op: FsOp, path: string): Inode {
    const ino = this.volNs.get(path)
    if (!ino) throw new FsError('ENOENT', op, path)
    return ino
  }

  readFile(path: string): Promise<Uint8Array> {
    return this.wrap(() => this.readFileSync(path))
  }

  private readFileSync(path: string): Uint8Array {
    const p = norm(path)
    this.begin('readFile', p)
    return this.file('readFile', p).vol.slice()
  }

  writeFile(path: string, bytes: Uint8Array): Promise<void> {
    return this.wrap(() => this.writeFileSync(path, bytes))
  }

  private writeFileSync(path: string, bytes: Uint8Array): void {
    const p = norm(path)
    this.begin('writeFile', p)
    if (!this.dirs.has(parentOf(p))) throw new FsError('ENOENT', 'writeFile', p)
    let data = bytes
    if (this.tear !== null) {
      data = bytes.slice(0, this.tear)
      this.tear = null
    }
    this.putFile('writeFile', p, data)
  }

  /** Create-or-replace without a crash point or fault injection (callers have already called begin). */
  private putFile(op: FsOp, p: string, bytes: Uint8Array): void {
    const parent = parentOf(p)
    if (!this.dirs.has(parent)) throw new FsError('ENOENT', op, p)
    const data = bytes.slice()
    let ino = this.volNs.get(p)
    if (ino) {
      ino.vol = data
    } else {
      ino = { vol: data, dur: null, mtimeMs: 0 }
      this.volNs.set(p, ino)
      if (this.platform === 'win') this.commitNs(p)
    }
    this.touch(ino)
  }

  appendFile(path: string, bytes: Uint8Array): Promise<void> {
    return this.wrap(() => this.appendFileSync(path, bytes))
  }

  private appendFileSync(path: string, bytes: Uint8Array): void {
    const p = norm(path)
    this.begin('appendFile', p)
    const ino = this.volNs.get(p)
    if (!ino) {
      this.putFile('appendFile', p, bytes)
      return
    }
    const next = new Uint8Array(ino.vol.length + bytes.length)
    next.set(ino.vol)
    next.set(bytes, ino.vol.length)
    ino.vol = next
    this.touch(ino)
  }

  fsyncFile(path: string): Promise<void> {
    return this.wrap(() => this.fsyncFileSync(path))
  }

  private fsyncFileSync(path: string): void {
    const p = norm(path)
    this.begin('fsyncFile', p)
    const ino = this.file('fsyncFile', p)
    ino.dur = ino.vol.slice()
  }

  rename(from: string, to: string): Promise<void> {
    return this.wrap(() => this.renameSync(from, to))
  }

  private renameSync(from: string, to: string): void {
    const a = norm(from)
    const b = norm(to)
    this.begin('rename', a)
    const ino = this.file('rename', a)
    if (!this.dirs.has(parentOf(b))) throw new FsError('ENOENT', 'rename', b)
    this.volNs.delete(a)
    this.volNs.set(b, ino)
    if (this.platform === 'win') {
      this.commitNs(a)
      this.commitNs(b)
    }
  }

  fsyncDir(dir: string): Promise<void> {
    return this.wrap(() => this.fsyncDirSync(dir))
  }

  private fsyncDirSync(dir: string): void {
    const d = norm(dir)
    this.begin('fsyncDir', d)
    if (!this.dirs.has(d)) throw new FsError('ENOENT', 'fsyncDir', d)
    if (this.platform === 'win') return
    const keys = new Set([...this.volNs.keys(), ...this.durNs.keys()])
    for (const k of keys) if (parentOf(k) === d) this.commitNs(k)
  }

  unlink(path: string): Promise<void> {
    return this.wrap(() => this.unlinkSync(path))
  }

  private unlinkSync(path: string): void {
    const p = norm(path)
    this.begin('unlink', p)
    this.file('unlink', p)
    this.volNs.delete(p)
    if (this.platform === 'win') this.commitNs(p)
  }

  copyFile(from: string, to: string): Promise<void> {
    return this.wrap(() => this.copyFileSync(from, to))
  }

  private copyFileSync(from: string, to: string): void {
    const a = norm(from)
    const b = norm(to)
    this.begin('copyFile', a)
    const src = this.file('copyFile', a)
    if (!this.dirs.has(parentOf(b))) throw new FsError('ENOENT', 'copyFile', b)
    const ino: Inode = { vol: src.vol.slice(), dur: null, mtimeMs: 0 }
    this.touch(ino)
    this.volNs.set(b, ino)
    if (this.platform === 'win') this.commitNs(b)
  }

  stat(path: string): Promise<FsStat> {
    return this.wrap(() => this.statSync(path))
  }

  private statSync(path: string): FsStat {
    const p = norm(path)
    this.begin('stat', p)
    const ino = this.volNs.get(p)
    if (ino) return { size: ino.vol.length, isFile: true, isDirectory: false, mtimeMs: ino.mtimeMs }
    if (this.dirs.has(p)) return { size: 0, isFile: false, isDirectory: true, mtimeMs: 0 }
    throw new FsError('ENOENT', 'stat', p)
  }

  readdir(dir: string): Promise<string[]> {
    return this.wrap(() => this.readdirSync(dir))
  }

  private readdirSync(dir: string): string[] {
    const d = norm(dir)
    this.begin('readdir', d)
    if (!this.dirs.has(d)) throw new FsError('ENOENT', 'readdir', d)
    const names = new Set<string>()
    for (const k of this.volNs.keys()) if (parentOf(k) === d) names.add(nameOf(k))
    for (const k of this.dirs) if (k !== '' && parentOf(k) === d) names.add(nameOf(k))
    return [...names].sort()
  }

  mkdir(dir: string): Promise<void> {
    return this.wrap(() => this.mkdirSync(dir))
  }

  private mkdirSync(dir: string): void {
    const d = norm(dir)
    this.begin('mkdir', d)
    this.addDirs(d)
  }
}
