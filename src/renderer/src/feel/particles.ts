// ParticleSystem (PLAN 8.2): pooled, seeded canvas particles, at most 400 alive at once.
import { createRng, type Rng } from './rng'

export const MAX_PARTICLES = 400

export interface Particle {
  alive: boolean
  x: number
  y: number
  vx: number
  vy: number
  /** Seconds lived and total seconds to live. */
  age: number
  life: number
  size: number
  rot: number
  spin: number
  color: string
}

export interface EmitOptions {
  x: number
  y: number
  /** Angle of the cone centre in radians (default straight up) and its half width. */
  angle?: number
  spread?: number
  speed?: number
  life?: number
  size?: number
  gravity?: number
  colors?: readonly string[]
}

export interface Draw2D {
  save(): void
  restore(): void
  translate(x: number, y: number): void
  rotate(a: number): void
  fillRect(x: number, y: number, w: number, h: number): void
  fillStyle: string | CanvasGradient | CanvasPattern
  globalAlpha: number
  clearRect(x: number, y: number, w: number, h: number): void
}

const DEFAULT_COLORS = ['#C8402B', '#2F7D6B', '#C9A227', '#F6F1E7']

export class ParticleSystem {
  private readonly pool: Particle[]
  private readonly rng: Rng
  private gravity = 240

  constructor(opts: { seed: number; max?: number } = { seed: 1 }) {
    this.rng = createRng(opts.seed)
    const max = Math.min(MAX_PARTICLES, Math.max(1, Math.floor(opts.max ?? MAX_PARTICLES)))
    this.pool = Array.from({ length: max }, () => ({
      alive: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      age: 0,
      life: 0,
      size: 0,
      rot: 0,
      spin: 0,
      color: ''
    }))
  }

  get capacity(): number {
    return this.pool.length
  }
  get count(): number {
    let n = 0
    for (const p of this.pool) if (p.alive) n++
    return n
  }
  get particles(): readonly Particle[] {
    return this.pool
  }

  /** Spawns up to `n` particles into free slots; returns how many fit under the cap. */
  emit(n: number, o: EmitOptions): number {
    const colors = o.colors && o.colors.length > 0 ? o.colors : DEFAULT_COLORS
    const angle = o.angle ?? -Math.PI / 2
    const spread = o.spread ?? Math.PI / 3
    let made = 0
    for (const p of this.pool) {
      if (made >= n) break
      if (p.alive) continue
      const dir = angle + (this.rng() * 2 - 1) * spread
      const speed = (o.speed ?? 320) * (0.5 + this.rng() * 0.5)
      p.alive = true
      p.x = o.x
      p.y = o.y
      p.vx = Math.cos(dir) * speed
      p.vy = Math.sin(dir) * speed
      p.age = 0
      p.life = (o.life ?? 1.6) * (0.6 + this.rng() * 0.4)
      p.size = (o.size ?? 6) * (0.6 + this.rng() * 0.8)
      p.rot = this.rng() * Math.PI * 2
      p.spin = (this.rng() * 2 - 1) * 8
      p.color = colors[Math.floor(this.rng() * colors.length)] ?? DEFAULT_COLORS[0] ?? '#C8402B'
      made++
    }
    if (o.gravity !== undefined) this.gravity = o.gravity
    return made
  }

  /** Advances the simulation by `dt` seconds. */
  step(dt: number): void {
    const d = Math.min(Math.max(dt, 0), 0.1)
    for (const p of this.pool) {
      if (!p.alive) continue
      p.age += d
      if (p.age >= p.life) {
        p.alive = false
        continue
      }
      p.vy += this.gravity * d
      p.vx *= 1 - 0.6 * d
      p.x += p.vx * d
      p.y += p.vy * d
      p.rot += p.spin * d
    }
  }

  draw(g: Draw2D, width: number, height: number): void {
    g.clearRect(0, 0, width, height)
    for (const p of this.pool) {
      if (!p.alive) continue
      g.save()
      g.globalAlpha = Math.max(0, 1 - (p.age / p.life) ** 2)
      g.fillStyle = p.color
      g.translate(p.x, p.y)
      g.rotate(p.rot)
      g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
      g.restore()
    }
  }

  clear(): void {
    for (const p of this.pool) p.alive = false
  }
}
